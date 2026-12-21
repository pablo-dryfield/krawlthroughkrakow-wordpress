import test from 'node:test';
import assert from 'node:assert/strict';
import { groupProducts, receiptGuests, successGroupKey, visibleActivityOffer } from './product-groups.js';

const config = {
  groups: [
    { key: 'recommended', enabled: true, productIds: [48, 34, 29, 30] },
    { key: 'after-purchase', enabled: true, productIds: [30, 34] },
    { key: 'disabled', enabled: false, productIds: [30] },
  ],
  defaultGroupKey: 'recommended',
  successRules: [{ minGuests: 8, maxGuests: 12, groupKey: 'after-purchase' }],
};
const products = [29, 30, 34, 48].map(id => ({
  id, name: 'Activity ' + id, slug: 'activity-' + id, imageUrl: '/image-' + id,
}));

const discount = {
  code: 'CREW10', headline: '10 zł off per person', conditions: 'Add-ons excluded.',
  validTo: null, productIds: [48, 34],
};

test('only visible qualifying recommendations receive the paid confirmation offer', () => {
  const visible = groupProducts(config, 'recommended', products, [{ productId: 48 }]);
  const offer = visibleActivityOffer(discount, visible);
  assert.equal(offer.partial, true);
  assert.equal(offer.headline, '10 zł off per person');
  assert.deepEqual(visible.filter(product => offer.eligible.has(product.id)).map(p => p.id), [34]);
  assert.equal(visibleActivityOffer(discount, products.slice(2)).partial, false);
  assert.equal(visibleActivityOffer({ ...discount, storewide: true }, products).partial, false);
  assert.equal(visibleActivityOffer(discount, products.slice(0, 2)), null);
  assert.equal(visibleActivityOffer(discount, []), null);
});

test('missing, expired or malformed offers do not replace ordinary recommendations', () => {
  const end = '2027-01-21T23:59:00Z';
  const now = Date.parse(end);
  for (const bad of [undefined, null, {}, { ...discount, code: ' ' }, { ...discount, code: 'x'.repeat(65) },
    { ...discount, headline: null }, { ...discount, conditions: {} }, { ...discount, productIds: '34' },
    { ...discount, validTo: 'invalid' }, { ...discount, validTo: end }]) {
    assert.equal(visibleActivityOffer(bad, products, now), null);
  }
  assert.equal(visibleActivityOffer({ ...discount, validTo: end }, products, now - 1).code, 'CREW10');
});

test('guest ranges are inclusive and multiple activities never multiply a shared party', () => {
  assert.equal(receiptGuests([{ quantity: 6 }, { quantity: '5' }]), 6);
  for (const [quantity, key] of [[7, 'recommended'], [8, 'after-purchase'], [12, 'after-purchase'], [13, 'recommended']]) {
    assert.equal(successGroupKey(config, [{ quantity }, { quantity: 2 }]), key);
  }
  assert.equal(successGroupKey({ ...config, defaultGroupKey: null }, [{ quantity: 1 }]), null);
  const open = { ...config, successRules: [{ minGuests: 8, maxGuests: null, groupKey: 'after-purchase' }] };
  assert.equal(successGroupKey(open, [{ quantity: 200 }]), 'after-purchase');
});

test('same product can be reused and reordered without including purchased items, even after slug changes', () => {
  assert.deepEqual(groupProducts(config, 'recommended', products).map(p => p.id), [48, 34, 29, 30]);
  assert.deepEqual(groupProducts(config, 'after-purchase', products).map(p => p.id), [30, 34]);
  const items = [{ productId: '34', productSlug: 'old-slug' }, { productSlug: 'activity-30' }];
  assert.deepEqual(groupProducts(config, 'recommended', products, items).map(p => p.id), [48, 29]);
  for (const key of ['disabled', 'deleted', null]) assert.deepEqual(groupProducts(config, key, products), []);
});

test('expired, missing and imageless offers disappear without introducing unrelated activities', () => {
  const expired = { ...products[0], config: { availability: { fixedDate: '2000-01-01' } } };
  const blank = { ...products[1], imageUrl: '' };
  assert.deepEqual(groupProducts(config, 'recommended', [expired, blank, products[3]]), [products[3]]);
});
