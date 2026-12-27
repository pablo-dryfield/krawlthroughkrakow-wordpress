// NYE only. Use the existing marketing-gated WordPress Pixel. Never install a
// provider script, replay journey history, or push an event to a dormant SDK.
const PIXEL = '1018986598176189';
const NYE = 32;
const CONTENT = { content_type: 'product', content_ids: ['32'] };
const CHECKOUT = 'ktk-storefront-nye-checkout-v1';
const UUID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

function decision(host) {
  const { location, KTKConsent, KTK_CONSENT_CONFIG } = host;
  if (location.origin !== 'https://krawlthroughkrakow.com' || KTK_CONSENT_CONFIG?.path !== '/'
    || KTK_CONSENT_CONFIG.policy !== 42008139 || host.navigator?.globalPrivacyControl === true
    || KTKConsent?.hasDecision() !== true) return null;
  const p = KTKConsent.getPreferences();
  if (p?.purposes?.[5] !== true || p.gpc !== false || p.uspr?.s !== true
    || p.uspr.sh !== true || p.uspr.adv !== true || !p.id) return null;
  // A different tab can withdraw consent while this one is still loading.
  const key = 'ktk_consent_production_v1=';
  const matches = host.document.cookie.split(';').map(x => x.trim()).filter(x => x.startsWith(key));
  if (matches.length !== 1) return null;
  const saved = JSON.parse(decodeURIComponent(matches[0].slice(key.length)));
  return saved.id === p.id && saved.purposes?.[5] === true && saved.gpc === false
    && saved.uspr?.s === true && saved.uspr.sh === true && saved.uspr.adv === true ? p.id : null;
}

// The Pixel also sees the page URL. Do not send from a shared cart, recovery
// link, checkout with payment credentials, or a different page after navigation.
function route(host, expected) {
  const { pathname, search, hash } = host.location;
  return expected.test(pathname) && (!hash || hash === '#book')
    && [...new URLSearchParams(search).keys()].every(key =>
      /^(?:utm_(?:source|medium|campaign|id|content|term)|ad_id|fbclid|gclid|gbraid|wbraid)$/.test(key));
}

function emit(host, expected, choice, name, data = CONTENT, eventID) {
  // The consent helper may still be loading fbevents.js. Wait briefly for its
  // real dispatch method and recheck the *same* grant before every attempt.
  let timer;
  const attempt = (delay) => {
    try {
      if (!choice || !route(host, expected) || decision(host) !== choice) return;
      if (typeof host.fbq === 'function' && typeof host.fbq.callMethod === 'function') {
        const args = ['trackSingle', PIXEL, name, data];
        if (eventID) args.push({ eventID });
        host.fbq(...args);
      } else if (delay <= 2500) {
        timer = host.setTimeout(() => attempt(delay * 2), delay);
      }
    } catch { /* Optional reporting must not interrupt a booking or retry an uncertain call. */ }
  };
  attempt(150);
  return () => host.clearTimeout(timer);
}

const PRODUCT = /^\/store2\/nye-pub-crawl-32\/?$/;
const CART = /^\/store2\/(?:cart|checkout)\/?$/;
const SUCCESS = /^\/store2\/checkout\/success\/?$/;

export function observeNyeView(product, host = window) {
  try {
    if (product?.id !== NYE || !route(host, PRODUCT)) return;
    const show = () => emit(host, PRODUCT, decision(host), 'ViewContent');
    if (host.KTKConsent?.hasDecision()) return show();
    // A first visit can still be displaying this product when the visitor
    // chooses Marketing. Only the currently mounted view can be observed.
    let stop;
    const off = host.KTKConsent?.onChange(() => {
      try {
        if (!host.KTKConsent.hasDecision()) return;
        off();
        stop = show();
      } catch { /* No reporting on an unavailable decision. */ }
    });
    return () => { off?.(); stop?.(); };
  } catch { /* The product page works without the Pixel. */ }
}

export function reportNyeAddition(item, host = window) {
  try {
    if (item?.productId === NYE && route(host, PRODUCT)) {
      emit(host, PRODUCT, decision(host), 'AddToCart');
    }
  } catch { /* Keep cart navigation independent. */ }
}

export function reportNyeCheckout(result, cart, preparedCart, host = window) {
  try {
    if (preparedCart || result?.paymentMode !== 'payment_element' || result.paymentComplete
      || !result.paymentIntentId || !result.publishableKey?.startsWith('pk_live_')
      || !UUID.test(result.publicId) || !route(host, CART)
      || cart.some(item => /^(?:prepared|recovered)-/.test(item.key))
      || !result.quote?.items?.some(item => item.productId === NYE)) return;
    const choice = decision(host);
    if (!choice) return;
    const marker = choice + ':' + result.publicId;
    if (host.sessionStorage.getItem(CHECKOUT) === marker) return;
    // One session-bound live checkout, including a possible Stripe redirect.
    // No contact, confirmation credentials, payment keys or UTMs are retained.
    host.sessionStorage.setItem(CHECKOUT, marker);
    emit(host, CART, choice, 'InitiateCheckout');
  } catch { /* A missing storage grant or unavailable SDK cannot block payment. */ }
}

function cents(value) {
  const amount = Math.round(value * 100);
  if (!Number.isFinite(value) || value < 0 || !Number.isSafeInteger(amount)
    || Math.abs(value * 100 - amount) > 0.00001) return NaN;
  return amount;
}

function nyeRevenue(order) {
  const net = cents(order.total);
  if (!(net > 0) || order.currency !== 'PLN' || !order.items?.length) return 0;
  let gross = 0, nye = 0;
  for (const item of order.items) {
    if (!Number.isSafeInteger(item.productId) || item.productId < 1) return 0;
    const line = cents(item.total);
    gross += line;
    if (item.productId === NYE) nye += line;
  }
  if (!Number.isSafeInteger(gross) || gross - cents(order.discountTotal) !== net) return 0;
  // Discounts are order-wide in the receipt. A mixed order with a discount
  // cannot be apportioned reliably. Never send another product's revenue.
  if (order.items.every(item => item.productId === NYE)) return net / 100;
  return gross === net ? nye / 100 : 0;
}

export async function reportNyePurchase(order, confirmation, host = window) {
  try {
    if (!route(host, SUCCESS) || order?.status !== 'confirmed' || order.paymentStatus !== 'paid'
      || order.bookingUpgrade || order.bookingUpgradeNeedsReview || !UUID.test(order.publicId)
      || order.publicId !== confirmation?.publicId || !confirmation.paymentIntentId
      || confirmation.purchaseCleared) return;
    const choice = decision(host);
    if (!choice || host.sessionStorage.getItem(CHECKOUT) !== choice + ':' + order.publicId) return;
    host.sessionStorage.removeItem(CHECKOUT);
    const value = nyeRevenue(order);
    if (!(value > 0)) return;
    const input = new TextEncoder().encode('ktk-nye:' + order.publicId);
    const digest = await host.crypto.subtle.digest('SHA-256', input);
    const eventID = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
    emit(host, SUCCESS, choice, 'Purchase', { ...CONTENT, currency: order.currency, value }, eventID);
  } catch { /* Never retry, interfere with receipt display or affect other providers. */ }
}
