import test from 'node:test';
import assert from 'node:assert/strict';
import { isCartRecoveryLink, restoreCartRecoveryAttribution, cartRecoveryRequestQuery } from './cart-recovery-attribution.js';

const query = '?recover=25ae7a5a-1dc8-4ef0-a404-5b0e1bf6af8d&rt=f2ce385d-b2d7-40d4-8156-ec9681753af1';
const keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'ad_id'];

test('both recovery links keep their acquisition path without classifying unrelated campaign links as recovery', () => {
  assert.equal(isCartRecoveryLink(query + '&utm_source=omnilodge&utm_content=first_recovery_email'), true);
  assert.equal(isCartRecoveryLink(query + '.' + 'a'.repeat(64) + '&utm_content=personal_discount_followup'), true);
  for (const search of ['?utm_medium=email', '?recover=wrong&rt=wrong', query.replace('&rt=', '&other=')]) {
    assert.equal(isCartRecoveryLink(search), false);
  }
});

test('the recovery API receives the email tags and token needed to verify contribution, without unrelated URL data', () => {
  const params = new URLSearchParams(cartRecoveryRequestQuery(query + '&utm_source=omnilodge&utm_medium=email&utm_campaign=cart_recovery&utm_content=first_recovery_email&gclid=unrelated&email=private'));
  assert.equal(params.get('rt'), 'f2ce385d-b2d7-40d4-8156-ec9681753af1');
  assert.deepEqual([...params.keys()], ['rt', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content']);
  assert.equal(params.get('utm_content'), 'first_recovery_email');
  assert.equal(cartRecoveryRequestQuery('?utm_source=omnilodge'), '');
});

test('a recovered cart restores original Ads data across devices without mixing a previous browser campaign', () => {
  const values = new Map([['trk_utm_source', 'old-browser-source'], ['trk_utm_content', 'stale-creative']]);
  const storage = { setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
  const attribution = { utm_source: 'Google Ads', utm_medium: 'cpc', utm_campaign: 'NYE', utm_term: 'nye pub crawl', gclid: 'original-click', ad_id: '123' };
  assert.equal(restoreCartRecoveryAttribution({ attribution }, storage, keys), false);
  assert.equal(values.get('trk_utm_source'), 'old-browser-source');
  assert.equal(restoreCartRecoveryAttribution({ attribution, recoveryEmailAttribution: { utm_medium: 'email' } }, storage, keys), true);
  assert.deepEqual(JSON.parse(values.get('ktk-storefront-attribution-v1')), attribution);
  assert.equal(values.get('trk_gclid'), 'original-click');
  assert.equal(values.get('trk_utm_content'), undefined);
  assert.equal(restoreCartRecoveryAttribution({ attribution: null, recoveryEmailAttribution: {} }, storage, keys), true);
  assert.deepEqual(JSON.parse(values.get('ktk-storefront-attribution-v1')), {});
  assert.equal(values.has('trk_gclid'), false);
});

test('unavailable browser storage does not prevent cart hydration', () => {
  const storage = { setItem() { throw Error('Storage disabled'); } };
  assert.equal(restoreCartRecoveryAttribution({ recoveryEmailAttribution: {}, attribution: {} }, storage, keys), true);
  assert.equal(restoreCartRecoveryAttribution({ recoveryEmailAttribution: {} }, null, keys), true);
});

test('a verified recovery link cannot restore optional post-booking attribution after rejection', () => {
  for (const [utm_source, utm_medium] of [['success_page', 'internal'], ['email_confirmation', 'email']]) {
    const attribution = { utm_source, utm_medium, utm_campaign: 'post_booking', utm_content: 'food-tour-krakow-48' };
    const recovery = { attribution, recoveryEmailAttribution: { stage: 'first' } };
    const values = new Map();
    const storage = { setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
    restoreCartRecoveryAttribution(recovery, storage, keys, true);
    assert.equal(values.get('trk_utm_source'), utm_source);
    restoreCartRecoveryAttribution(recovery, storage, keys, false);
    assert.equal(values.has('trk_utm_source'), false);
    assert.deepEqual(JSON.parse(values.get('ktk-storefront-attribution-v1')), {});
  }
});
