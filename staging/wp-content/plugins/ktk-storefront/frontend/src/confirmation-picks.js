const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const validToken = value => typeof value === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value);
const MAX_AGE = 30 * 60 * 1000;
const CHANGE = 'ktk:confirmation-picks-change';
const normalize = email => typeof email === 'string' ? email.trim().toLowerCase() : '';

function readChoice(host) {
  try {
    const { version, choiceId, decidedAt, source } = host.KTKConfirmationPicks?.read() ?? {};
    const age = Date.now() - decidedAt;
    if (version === 'ktk-confirmation-picks-v1' && typeof choiceId === 'string' && UUID.test(choiceId)
      && Number.isSafeInteger(decidedAt) && age >= 0 && age < MAX_AGE
      && (source === 'all-with-email' || source === 'custom-email')) {
      return { version, choiceId, decidedAt, source };
    }
  } catch { /* Optional preferences can be unavailable. */ }
  return null;
}

function ordinaryCart({ cart, preparedCart }, host) {
  const query = new URLSearchParams(host.location?.search);
  return !preparedCart && !['shared', 'recover', 'rt'].some(key => query.has(key))
    && Array.isArray(cart) && cart.length > 0
    && !cart.some(item => /^(?:prepared|recovered)-/.test(item?.key));
}

// Keep the recipient binding in memory only. Use the existing confirmation
// credential for this order, never a URL parameter, tracking field or new store.
export function createConfirmationPicks(requestJson, loadConfirmation, host = window) {
  let recipient = '';
  let selected = null;
  let active = null;
  const spent = new Set();

  function consume(choiceId) {
    // Fail closed on retries even if the panel cannot clear a stale selection.
    if (spent.has(choiceId)) return false;
    spent.add(choiceId);
    try {
      host.KTKConfirmationPicks.consume(choiceId);
      return !host.KTKConfirmationPicks.read();
    } catch { return false; }
  }

  function post(publicId, confirmationToken, body) {
    try {
      void requestJson(`/orders/${publicId}/confirmation-activities`, {
        method: 'POST', keepalive: true, body: { confirmationToken, ...body },
      }).catch(() => {});
    } catch { /* Never block Stripe or retry an uncertain request. */ }
  }

  function withdraw() {
    if (!active) return;
    const { publicId, choiceId } = active;
    active = null;
    try {
      const current = loadConfirmation();
      if (current?.publicId === publicId && !current.purchaseCleared && validToken(current.confirmationToken)) {
        post(publicId, current.confirmationToken, { action: 'withdraw', choiceId });
      }
    } catch { /* Confirmation storage is optional for withdrawal. */ }
  }

  function onChoice(event) {
    if (event.detail?.enabled === false) {
      if (selected) spent.add(selected.choiceId);
      selected = null;
      withdraw();
    } else if (event.detail?.enabled === true && recipient) {
      selected = readChoice(host);
    }
  }

  function contactChanged(email) {
    if (!recipient || recipient === normalize(email)) return;
    if (selected) consume(selected.choiceId);
    selected = null;
    recipient = '';
    withdraw();
  }

  return {
    watch() {
      host.addEventListener(CHANGE, onChoice);
      return () => host.removeEventListener(CHANGE, onChoice);
    },
    contactChanged,
    prepare(input) {
      contactChanged(input.email);
      recipient = ordinaryCart(input, host) ? normalize(input.email) : '';
      selected = recipient ? readChoice(host) : null;
    },
    pay(input, order) {
      try {
        contactChanged(input.email);
        if (!recipient || !selected || !ordinaryCart(input, host)) return;
        const choice = readChoice(host);
        if (!choice || choice.choiceId !== selected.choiceId || choice.decidedAt !== selected.decidedAt
          || choice.source !== selected.source) return;
        const current = loadConfirmation();
        if (order?.paymentMode !== 'payment_element' || order.paymentComplete
          || !Number.isFinite(order.quote?.total) || order.quote.total <= 0
          || typeof order.publicId !== 'string' || !UUID.test(order.publicId)
          || !validToken(order.confirmationToken)
          || !order.paymentIntentId || current?.purchaseCleared || current?.publicId !== order.publicId
          || current.paymentIntentId !== order.paymentIntentId || current.confirmationToken !== order.confirmationToken) return;
        selected = null;
        if (!consume(choice.choiceId)) return;
        active = { publicId: order.publicId, choiceId: choice.choiceId };
        post(order.publicId, order.confirmationToken, { action: 'request', ...choice });
      } catch { /* Email recommendations are independent of checkout success. */ }
    },
    complete() {
      if (selected) consume(selected.choiceId);
      selected = null;
      recipient = '';
      active = null;
    },
  };
}
