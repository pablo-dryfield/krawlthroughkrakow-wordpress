import assert from 'node:assert/strict';
import test from 'node:test';
import { legacyProductSlugs } from './legacy-product-map.js';
import { legacyIncomingDestination, resolveLegacyIncoming } from './legacy-incoming.js';

const base = 'https://krawlthroughkrakow.com/staging/store2';
for (const [id, slug] of Object.entries(legacyProductSlugs)) {
  test(`incoming product ${id} preserves attribution and reaches ${slug}`, () => {
    for (const fragment of [`#!/Product-p${id}`, `#!/Product/p/${id}`]) {
      const result = legacyIncomingDestination(`${base}/?utm_source=old&gclid=a%2Bb${fragment}`, base);
      assert.deepEqual(result, { href: `${base}/${slug}/?utm_source=old&gclid=a%2Bb#book`, path: slug });
    }
  });
}
test('unknown legacy product/category leads to catalog without unsafe fragment', () => {
  for (const fragment of ['#!/Product-p999999999', '#!/category/c123', '#!//evil.example/x']) {
    assert.deepEqual(legacyIncomingDestination(`${base}/${fragment}`, base), { href: `${base}/`, path: '' });
  }
});
test('payment/cart/success, production, different origins and ordinary anchors stay untouched', () => {
  for (const href of [
    `${base}/checkout/success?order=fixture#!/p637047413`, `${base}/cart#!/p637047413`,
    `${base}/pub-crawl-28/#!/p637047413`, `${base}/#book`,
    'https://krawlthroughkrakow.com/store2/#!/p637047413',
    'https://evil.example/staging/store2/#!/p637047413',
  ]) assert.equal(legacyIncomingDestination(href, base), null);
  assert.equal(legacyIncomingDestination(`${base}/#!/p637047413`, 'https://evil.example/staging/store2'), null);
});
test('history replacement keeps existing state without adding storage or navigation', () => {
  const state = { retained: true }; const calls = [];
  const win = { location: { href: `${base}/#!/p637047413` }, history: { state, replaceState: (...args) => calls.push(args) } };
  assert.equal(resolveLegacyIncoming({ baseUrl: base }, win), 'pub-crawl-28');
  assert.deepEqual(calls, [[state, '', `${base}/pub-crawl-28/#book`]]);
});
