import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto, randomUUID, createHash } from 'node:crypto';
import { observeNyeView, reportNyeAddition, reportNyeCheckout, reportNyePurchase } from './nye-meta-pixel.js';

const origin = 'https://krawlthroughkrakow.com';
const id = randomUUID();
const privateText = 'PRIVATE@example.invalid';
const item = { productId: 32, total: 500, customer: privateText, options: { privateText } };
const cart = [{ key: 'activity', ...item }];
const result = {
  publicId: id, paymentMode: 'payment_element', paymentIntentId: 'private-test-intent',
  publishableKey: 'pk_live_fixture', quote: { items: cart }, confirmationToken: privateText,
};
const receipt = {
  publicId: id, status: 'confirmed', paymentStatus: 'paid', currency: 'PLN',
  total: 480, discountTotal: 20, items: cart, customer: privateText,
};

function fixture() {
  const events = [], timers = new Map(), storage = new Map(), listeners = new Set();
  const host = {
    location: new URL(origin + '/store2/nye-pub-crawl-32/?utm_source=ig&utm_medium=paid_social&fbclid=abc#book'),
    crypto: webcrypto, document: {}, navigator: {},
    KTK_CONSENT_CONFIG: { path: '/', policy: 42008139 },
    KTKConsent: {
      hasDecision: () => true,
      getPreferences: () => choice,
      onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    },
    sessionStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: key => storage.delete(key),
    },
    fbq: Object.assign((...args) => events.push(args), { callMethod() {} }),
    setTimeout(fn) { timers.set(fn, fn); return fn; },
    clearTimeout(fn) { timers.delete(fn); },
  };
  let choice;
  function setChoice(changes = {}) {
    choice = { id: randomUUID(), purposes: { 4: false, 5: true },
      uspr: { s: true, sh: true, adv: true }, gpc: false, ...changes };
    host.document.cookie = 'ktk_consent_production_v1=' + encodeURIComponent(JSON.stringify(choice));
    for (const listener of listeners) listener({ reason: 'decision' });
  }
  setChoice();
  return {
    host, events, timers, storage, listeners, setChoice,
    tick() {
      const current = [...timers.values()];
      timers.clear();
      current.forEach(fn => fn());
    },
    add() {
      observeNyeView({ id: 32 }, host);
      reportNyeAddition(item, host);
    },
    start(changes = {}, items = cart, prepared = null, query = '') {
      host.location = new URL(origin + '/store2/cart/' + query);
      reportNyeCheckout({ ...result, ...changes }, items, prepared, host);
    },
    buy(order = {}, confirmation = {}, query = '') {
      host.location = new URL(origin + '/store2/checkout/success/' + query);
      return reportNyePurchase({ ...receipt, ...order }, { ...result, ...confirmation }, host);
    },
  };
}

test('a live NYE payment sends four scoped events, one net purchase and no private fields', async () => {
  const f = fixture();
  f.add();
  f.start();
  f.start();
  await Promise.all([f.buy(), f.buy()]);
  await f.buy();
  const body = { content_ids: ['32'], content_type: 'product' };
  const expectedId = createHash('sha256').update('ktk-nye:' + id).digest('hex');
  assert.deepEqual(f.events, [
    ['trackSingle', '1018986598176189', 'ViewContent', body],
    ['trackSingle', '1018986598176189', 'AddToCart', body],
    ['trackSingle', '1018986598176189', 'InitiateCheckout', body],
    ['trackSingle', '1018986598176189', 'Purchase', { ...body, value: 480, currency: 'PLN' }, { eventID: expectedId }],
  ]);
  assert.equal(f.storage.size, 0);
  assert(!JSON.stringify(f.events).includes(id));
  assert.doesNotMatch(JSON.stringify(f.events), /PRIVATE|private-test|pk_live|token|paymentIntent|customer|utm_/);
});

test('marketing is required independently of analytics, including fresh US privacy and GPC checks', async () => {
  for (const deny of [
    f => f.setChoice({ purposes: { 4: true, 5: false } }),
    f => f.setChoice({ purposes: { 5: 'true' } }),
    f => f.setChoice({ gpc: true }),
    f => { f.host.navigator.globalPrivacyControl = true; },
    ...['s', 'sh', 'adv'].map(key => f => f.setChoice({ uspr: { s: true, sh: true, adv: true, [key]: false } })),
    f => { f.host.document.cookie = ''; },
    f => { f.host.document.cookie += '; ' + f.host.document.cookie; },
    f => { f.host.document.cookie = 'ktk_consent_production_v1=%'; },
    f => { f.host.KTKConsent = undefined; },
    f => { f.host.KTKConsent.getPreferences = () => { throw Error('unavailable'); }; },
    f => { f.host.KTK_CONSENT_CONFIG.path = '/staging/'; },
    f => { f.host.KTK_CONSENT_CONFIG.policy = 1; },
  ]) {
    const f = fixture();
    deny(f);
    f.add();
    f.start();
    await f.buy();
    assert.deepEqual(f.events, []);
    assert.equal(f.timers.size, 0);
    assert.equal(f.storage.size, 0);
  }
});

test('a current view can be observed on first grant, never a past addition or unmounted view', () => {
  for (const unmount of [false, true]) {
    const f = fixture();
    let decided = false;
    f.host.KTKConsent.hasDecision = () => decided;
    const stop = observeNyeView({ id: 32 }, f.host);
    reportNyeAddition(item, f.host);
    if (unmount) stop();
    decided = true;
    f.setChoice();
    f.setChoice();
    assert.deepEqual(f.events.map(e => e[2]), unmount ? [] : ['ViewContent']);
    assert.equal(f.listeners.size, 0);
  }
});

test('never queue into a dormant Pixel, and cancel a delayed dispatch on withdrawal, re-grant or navigation', () => {
  for (const mode of ['ready', 'absent', 'no-consent', 'regrant', 'new-page', 'gpc', 'other-tab']) {
    const f = fixture();
    f.host.fbq.callMethod = null;
    f.add();
    assert.equal(f.events.length, 0);
    assert.equal(f.timers.size, 2);
    if (mode === 'absent') f.host.fbq = null;
    else f.host.fbq.callMethod = () => {};
    if (mode === 'no-consent') f.setChoice({ purposes: { 5: false } });
    if (mode === 'regrant') { f.setChoice({ purposes: { 5: false } }); f.setChoice(); }
    if (mode === 'new-page') f.host.location.pathname = '/store2/cart/';
    if (mode === 'gpc') f.host.navigator.globalPrivacyControl = true;
    if (mode === 'other-tab') f.host.document.cookie = fixture().host.document.cookie;
    for (let i = 0; i < 10; i++) f.tick();
    assert.equal(f.timers.size, 0);
    assert.equal(f.events.length, mode === 'ready' ? 2 : 0);
  }
});

test('no product events outside the production NYE product', () => {
  for (const url of ['https://example.invalid/store2/nye-pub-crawl-32/',
    origin + '/staging/store2/nye-pub-crawl-32/', origin + '/store2/pub-crawl-28/',
    origin + '/store2/nye-pub-crawl-32/?preview=1', origin + '/store2/nye-pub-crawl-32/?shared=hidden']) {
    const f = fixture();
    f.host.location = new URL(url);
    f.add();
    assert.deepEqual(f.events, []);
  }
  const f = fixture();
  observeNyeView({ id: 28 }, f.host);
  reportNyeAddition({ productId: 28 }, f.host);
  assert.deepEqual(f.events, []);
});

test('checkout requires a direct live payment for NYE and ignores test, shared and recovery paths', async () => {
  for (const args of [
    [{ publishableKey: 'pk_test_fixture' }], [{ paymentComplete: true }],
    [{ paymentMode: 'other' }], [{ publicId: 'oops' }],
    [{ paymentIntentId: null }], [{ quote: { items: [{ productId: 28 }] } }],
    [{}, cart, {}], [{}, [{ key: 'prepared-order' }]], [{}, [{ key: 'recovered-order' }]],
    [{}, cart, null, '?recover=private&rt=hidden'], [{}, cart, null, '?shared=private'],
  ]) {
    const f = fixture();
    f.start(...args);
    await f.buy();
    assert.deepEqual(f.events, []);
    assert.equal(f.storage.size, 0);
  }
});

test('no historical, mismatched, pending, reviewed, free, refunded, or unsupported purchases', async () => {
  for (const args of [
    [{ publicId: randomUUID() }], [{ status: 'cancelled' }], [{ status: 'requires_review' }],
    [{ paymentStatus: 'pending' }], [{ paymentStatus: 'refunded' }], [{ bookingUpgrade: {} }],
    [{ bookingUpgradeNeedsReview: true }], [{ total: 0, discountTotal: 500 }],
    [{ total: -1 }], [{ total: 480.995 }], [{ currency: 'USD' }], [{ items: [] }],
    [{ items: [{ productId: 28, total: 500 }] }], [{ items: [{ ...item, total: 600 }] }],
    [{}, { publicId: randomUUID() }], [{}, { paymentIntentId: null }], [{}, { purchaseCleared: true }],
    [{}, {}, '?payment_intent_client_secret=private'], [{}, {}, '?session_id=private'],
  ]) {
    const f = fixture();
    f.start();
    await f.buy(...args);
    assert.deepEqual(f.events.map(e => e[2]), ['InitiateCheckout']);
  }
  const f = fixture();
  await f.buy();
  assert.deepEqual(f.events, []);
});

test('mixed orders report just NYE revenue or skip when discounts cannot be apportioned', async () => {
  for (const discountTotal of [0, 10]) {
    const f = fixture();
    f.start();
    await f.buy({ items: [item, { productId: 28, total: 120 }], total: 620 - discountTotal, discountTotal });
    if (discountTotal) assert.equal(f.events.length, 1);
    else assert.deepEqual(f.events[1][3], { content_type: 'product', content_ids: ['32'], value: 500, currency: 'PLN' });
  }
});

test('withdrawal during event ID calculation and unavailable SDK/storage cannot resend a purchase', async () => {
  const f = fixture();
  f.start();
  const pending = f.buy();
  f.setChoice({ purposes: { 5: false } });
  await pending;
  f.setChoice();
  await f.buy();
  assert.deepEqual(f.events.map(e => e[2]), ['InitiateCheckout']);
  const changed = fixture();
  changed.start();
  changed.setChoice({ purposes: { 5: false } });
  changed.setChoice();
  await changed.buy();
  assert.deepEqual(changed.events.map(e => e[2]), ['InitiateCheckout']);
  const denied = fixture();
  denied.host.sessionStorage = null;
  denied.start();
  await denied.buy();
  assert.deepEqual(denied.events, []);
  const broken = fixture();
  broken.start();
  let attempts = 0;
  broken.host.fbq = Object.assign(() => { attempts++; throw Error('blocked'); }, { callMethod() {} });
  await broken.buy();
  await broken.buy();
  assert.equal(attempts, 1);
});
