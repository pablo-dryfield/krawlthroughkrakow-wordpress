import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import {
  SUCCESS_CAMPAIGN, isSuccessCampaign, isPostBookingCampaign, attributionToKeep,
  checkoutReferral, observeRecommendation, clearReferral, withdrawReferral,
} from './success-referral.js';

const confirmation = { publicId: 'test-receipt', confirmationToken: 'demo' };
const attribution = { ...SUCCESS_CAMPAIGN, utm_content: 'activity-34' };
const email = { ...attribution, utm_source: 'email_confirmation', utm_medium: 'email' };
const keys = [...Object.keys(email), 'utm_id', 'utm_term', 'gclid', 'gbraid', 'wbraid', 'ad_id'];

function simulate(t) {
  const original = globalThis.window;
  const calls = [];
  const data = new Map();
  globalThis.window = {
    crypto: webcrypto, KTK_ANALYTICS_CONSENT: true,
    sessionStorage: {
      getItem: key => data.get(key) ?? null,
      removeItem: key => data.delete(key),
      setItem: (key, value) => data.set(key, value),
    },
  };
  t.after(() => { if (original) globalThis.window = original; else delete globalThis.window; });
  const request = async (path, { method, body }) => { calls.push({ path, method, body }); };
  const click = () => observeRecommendation(request, confirmation, 'recommended', attribution.utm_content);
  return { request, data, calls, click };
}

test('linking requires a click, an exact internal campaign, and a per-tab proof separate from the receipt secret', t => {
  const { request, data, calls, click } = simulate(t);
  observeRecommendation(request, confirmation, 'recommended');
  assert.equal(calls[0].body.action, 'view');
  assert.deepEqual(checkoutReferral(attribution), {});
  click();
  const { token } = calls[1].body;
  assert.equal(calls[1].path, '/success-referrals');
  assert.equal(calls[1].method, 'POST');
  assert.match(token, /^[a-f0-9]{64}$/);
  assert.equal([...data.values()].some(entry => entry.includes('test-receipt') || entry.includes('demo')), false);
  assert.deepEqual(checkoutReferral(attribution), { successReferralToken: token });
  assert.deepEqual(checkoutReferral({ ...attribution, utm_content: 'other-29' }), {});
  assert.equal(data.size, 0);
  for (const key of ['ad_id', 'gclid', 'wbraid', 'gbraid']) assert.equal(isSuccessCampaign({ ...attribution, [key]: 'ad' }), false);
  click();
  clearReferral();
  assert.deepEqual(checkoutReferral(attribution), {});
});

test('confirmation links require measurement and always discard a prior receipt proof', t => {
  const { click, data } = simulate(t);
  assert.equal(isPostBookingCampaign(email), true);
  assert.equal(isSuccessCampaign(email), false);
  for (const consent of [true, false, undefined]) {
    window.KTK_ANALYTICS_CONSENT = true;
    click();
    window.KTK_ANALYTICS_CONSENT = consent;
    assert.deepEqual(attributionToKeep(email, attribution, keys), consent ? null : {});
    assert.equal(data.size, 0);
    assert.deepEqual(attributionToKeep({}, email, keys), consent ? email : {});
    assert.deepEqual(checkoutReferral(email), {});
  }
  window.KTK_ANALYTICS_CONSENT = true;
  click();
  assert.deepEqual(checkoutReferral(email), {});
  assert.equal(attributionToKeep(attribution, email, keys), null);
});

test('neither post-booking link supersedes a new external campaign or mixes it with a receipt', t => {
  const { click, data } = simulate(t);
  const ads = { utm_source: 'google', utm_medium: 'cpc', gclid: 'click' };
  for (const marker of [email, attribution]) {
    assert.equal(attributionToKeep(marker, ads, keys), ads);
    assert.equal(attributionToKeep(ads, marker, keys), null);
  }
  click();
  assert.equal(attributionToKeep(email, ads, keys), ads);
  assert.equal(data.size, 0);
  for (const key of keys) {
    const mixed = { ...email, [key]: 'other' };
    assert.equal(isPostBookingCampaign(mixed), false);
    assert.equal(attributionToKeep(email, mixed, keys), mixed);
  }
  for (const content of [undefined, 'all_activities', 'a/b-34', 'activity-0', 'activity--34']) {
    assert.equal(isPostBookingCampaign({ ...email, utm_content: content }), false);
  }
  assert.equal(isPostBookingCampaign({ ...email, utm_content: 'food-tour-krakow-48' }), true);
});

test('no events without measurement, expired, restricted and revoked contexts have no checkout link', t => {
  const { calls, data, click } = simulate(t);
  for (const value of [undefined, false]) { window.KTK_ANALYTICS_CONSENT = value; click(); }
  assert.equal(calls.length, 0);
  window.KTK_ANALYTICS_CONSENT = true;
  click();
  const key = [...data.keys()][0];
  data.set(key, JSON.stringify({ ...JSON.parse(data.get(key)), expiresAt: 1 }));
  assert.deepEqual(checkoutReferral(attribution), {});
  click();
  window.KTK_ANALYTICS_CONSENT = false;
  assert.deepEqual(checkoutReferral(attribution), {});
  assert.equal(data.size, 0);
  window.KTK_ANALYTICS_CONSENT = true;
  window.sessionStorage = null;
  assert.doesNotThrow(click);
  assert.deepEqual(checkoutReferral(attribution), {});
});

test('withdrawing after checkout invalidates the previously issued token and rechecks an in-flight click', async t => {
  const { calls, data, click, request } = simulate(t);
  click();
  const issued = checkoutReferral(attribution).successReferralToken;
  window.KTK_ANALYTICS_CONSENT = false;
  withdrawReferral(request);
  assert.equal(data.size, 0);
  await Promise.resolve();
  assert.equal(calls.length, 3);
  for (const call of calls.slice(1)) assert.deepEqual(call.body, { action: 'withdraw', token: issued });
});
