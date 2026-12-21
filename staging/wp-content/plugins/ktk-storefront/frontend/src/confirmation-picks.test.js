import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createConfirmationPicks } from './confirmation-picks.js';

const checkout = { email: ' Guest@EXAMPLE.invalid ', cart: [{ key: 'activity-34' }] };
const choice = () => ({
  version: 'ktk-confirmation-picks-v1', choiceId: randomUUID(), decidedAt: Date.now(), source: 'custom-email',
});
const order = {
  publicId: randomUUID(), paymentMode: 'payment_element', paymentIntentId: 'pi_test',
  confirmationToken: 'x'.repeat(43), quote: { total: 120 },
};

function setup(initial = choice(), send = async () => {}) {
  const calls = [];
  const host = new EventTarget();
  host.location = { search: '' };
  host.KTKConfirmationPicks = {
    read: () => state.choice,
    consume(id) { if (state.choice?.choiceId === id) state.choice = null; },
  };
  const bridge = createConfirmationPicks((path, options) => {
    calls.push({ path, ...options });
    return send();
  }, () => state.current, host);
  const state = {
    choice: initial, current: order, host, calls, bridge,
    change(value) {
      state.choice = value;
      host.dispatchEvent(Object.assign(new Event('ktk:confirmation-picks-change'), { detail: { enabled: !!value } }));
    },
    stop: bridge.watch(),
  };
  return state;
}

test('only Pay consumes an explicit choice, with no tracking, contact or Stripe fields in the request', () => {
  for (const source of ['all-with-email', 'custom-email']) {
    const pick = { ...choice(), source };
    const s = setup({ ...pick, token: 'unexpected', email: 'unexpected' });
    s.bridge.prepare(checkout);
    assert.equal(s.calls.length, 0);
    s.bridge.contactChanged('guest@example.invalid');
    s.bridge.pay(checkout, order);
    assert.equal(s.choice, null);
    s.bridge.pay(checkout, order);
    s.bridge.prepare(checkout);
    s.bridge.pay(checkout, order);
    assert.deepEqual(s.calls, [{
      path: `/orders/${order.publicId}/confirmation-activities`, method: 'POST', keepalive: true,
      body: { confirmationToken: order.confirmationToken, action: 'request', ...pick },
    }]);
    s.bridge.complete();
    s.change(null);
    assert.equal(s.calls.length, 1);
  }
});

test('choice must be current, complete, explicitly enabled and unexpired both at preparation and payment', () => {
  for (const invalid of [null, {}, { ...choice(), choiceId: 'bad' }, { ...choice(), source: 'marketing' },
    { ...choice(), version: 'old' }, { ...choice(), decidedAt: Date.now() - 1800000 },
    { ...choice(), decidedAt: String(Date.now()) }, { ...choice(), decidedAt: Date.now() + 60000 }]) {
    const s = setup(invalid);
    s.bridge.prepare(checkout);
    s.bridge.pay(checkout, order);
    s.change(choice());
    s.choice = invalid;
    s.bridge.pay(checkout, order);
    assert.equal(s.calls.length, 0);
  }
  const s = setup();
  s.bridge.prepare(checkout);
  s.choice = choice(); // no explicit UI event
  s.bridge.pay(checkout, order);
  s.change(null);
  s.bridge.pay(checkout, order);
  assert.equal(s.calls.length, 0);
});

test('a late explicit opt-in can be used, a changed recipient must opt in afresh', () => {
  const s = setup(null);
  s.bridge.prepare(checkout);
  s.change(choice());
  s.bridge.contactChanged('other@example.invalid');
  assert.equal(s.choice, null);
  const next = { ...checkout, email: 'other@example.invalid' };
  s.bridge.prepare(next);
  s.bridge.pay(next, order);
  assert.equal(s.calls.length, 0);
  s.change(choice());
  s.bridge.pay(next, order);
  assert.equal(s.calls.length, 1);
  s.bridge.contactChanged('');
  assert.equal(s.calls[1].body.action, 'withdraw');
});

test('a stale preference cannot transfer to another recipient if removal failed', () => {
  const s = setup();
  const next = { ...checkout, email: 'next@example.invalid' };
  s.bridge.prepare(checkout);
  const consume = s.host.KTKConfirmationPicks.consume;
  s.host.KTKConfirmationPicks.consume = () => { throw new Error('test'); };
  s.bridge.contactChanged(next.email);
  s.host.KTKConfirmationPicks.consume = consume;
  s.bridge.prepare(next);
  s.bridge.pay(next, order);
  assert.equal(s.calls.length, 0);
});

test('withdrawal cannot forward a replacement order credential to the earlier endpoint', () => {
  const s = setup();
  s.bridge.prepare(checkout);
  s.bridge.pay(checkout, order);
  s.current = { ...order, publicId: randomUUID(), confirmationToken: 'y'.repeat(43) };
  s.change(null);
  assert.equal(s.calls.length, 1);
});

test('shared, recovered and prepared checkouts are excluded even after the referral query disappears', () => {
  for (const [search, input] of [['?shared=one', checkout], ['?recover=two', checkout], ['?rt=token', checkout],
    ['', { ...checkout, preparedCart: {} }], ['', { ...checkout, cart: [{ key: 'recovered-3' }] }],
    ['', { ...checkout, cart: [{ key: 'prepared-4' }] }], ['', { ...checkout, cart: [] }]]) {
    const s = setup();
    s.host.location.search = search;
    s.bridge.prepare(input);
    s.bridge.pay(input, order);
    s.host.location.search = '';
    s.bridge.pay(checkout, order);
    assert.equal(s.calls.length, 0);
  }
});

test('only a current positive payment-element order can request activities', () => {
  const s = setup();
  s.bridge.prepare(checkout);
  for (const patch of [{ quote: { total: 0 } }, { quote: { total: '120' } }, { paymentMode: 'free' },
    { paymentComplete: true }, { paymentIntentId: '' }, { publicId: '../other' }, { confirmationToken: {} }]) {
    s.current = { ...order, ...patch };
    s.bridge.pay(checkout, s.current);
  }
  for (const current of [null, { ...order, publicId: randomUUID() }, { ...order, purchaseCleared: true },
    { ...order, paymentIntentId: 'pi_other' }, { ...order, confirmationToken: 'z'.repeat(43) }]) {
    s.current = current;
    s.bridge.pay(checkout, order);
  }
  assert.equal(s.calls.length, 0);
});

test('rejection during a pending request withdraws that choice once without waiting for the response', async () => {
  const pick = choice();
  let resolve;
  const pending = new Promise(done => { resolve = done; });
  const s = setup(pick, () => pending);
  s.bridge.prepare(checkout);
  assert.equal(s.bridge.pay(checkout, order), undefined);
  s.change(null);
  s.change(null);
  assert.equal(s.calls.length, 2);
  assert.deepEqual(s.calls[1].body, {
    confirmationToken: order.confirmationToken, action: 'withdraw', choiceId: pick.choiceId,
  });
  resolve();
  await pending;
  s.change(choice());
  s.bridge.pay(checkout, order);
  assert.equal(s.calls[2].body.action, 'request');
  s.stop();
  s.change(null);
  assert.equal(s.calls.length, 3);
});

test('no repeat after an uncertain result and no payment failure on inaccessible preferences', async () => {
  for (const send of [() => { throw new Error('test'); }, async () => { throw new Error('test'); }]) {
    const s = setup(choice(), send);
    s.bridge.prepare(checkout);
    s.bridge.pay(checkout, order);
    await Promise.resolve();
    s.bridge.pay(checkout, order);
    assert.equal(s.calls.length, 1);
  }
  const s = setup();
  s.bridge.prepare(checkout);
  s.host.KTKConfirmationPicks.consume = () => { throw new Error('test'); };
  s.bridge.pay(checkout, order);
  delete s.host.KTKConfirmationPicks;
  s.bridge.prepare(checkout);
  s.bridge.pay(checkout, order);
  assert.equal(s.calls.length, 0);
});
