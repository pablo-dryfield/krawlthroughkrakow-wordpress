import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';

const fixture = fileURLToPath(new URL('./storefront-product-group-fixture.php', import.meta.url));
const plugin = new URL('../../staging/wp-content/plugins/ktk-storefront/includes/', import.meta.url);
const js = readFileSync(new URL('product-group.js', plugin), 'utf8');
const markup = JSON.parse(execFileSync(process.env.PHP_BINARY || 'php', [fixture], { encoding: 'utf8' }));
const groups = [
  { key: 'recommended', name: 'Good <food>', enabled: true, productIds: [48, 34, 999, 30, 29, 48, 50] },
  { key: 'stag-do', name: 'Stag Do', enabled: false, productIds: [34] },
];
const products = [
  { id: 34, name: 'Shooting Range', slug: 'shooting-range-34', price: { currency: 'PLN', amount: 270 } },
  { id: 29, name: 'Ended', slug: 'ended-29', config: { availability: { fixedDate: '2000-01-01' } } },
  { id: 30, name: 'Disabled', slug: 'go-karting-30', status: false },
  { id: 48, name: 'Food <em>Tour</em>', slug: 'food-tour-krakow-48' },
  { id: 50, name: 'Unsafe', slug: '../cart?utm_source=not-allowed-50' },
].map(product => ({ imageUrl: 'https://media.krawlthroughkrakow.com/products/' + product.id + '/photo.webp', ...product }));

function node(tag) {
  return {
    tag, children: [], hidden: true,
    append(...children) { this.children.push(...children); },
    replaceChildren(...children) { this.children = children; },
    setAttribute(name, value) { this[name] = value; },
    addEventListener() {},
    get childElementCount() { return this.children.length; },
  };
}

async function render(offers = groups, fail = '') {
  const sections = [...markup.html.matchAll(/<section (.*?)>/g)].map(([, attrs]) => ({
    ...node('section'),
    dataset: Object.fromEntries([...attrs.matchAll(/data-([\w-]+)="([^"]+)"/g)]
      .map(([, key, value]) => [key.replace(/-([a-z])/g, (_, c) => c.toUpperCase()), value])),
  }));
  const requests = [];
  runInNewContext(js, {
    document: { querySelectorAll: () => sections, createElement: node },
    location: new URL('https://ktk.example/staging/group-tours/'), URL,
    fetch: async (url, options) => {
      requests.push({ url, options });
      const payload = url.endsWith('/product-groups') ? { groups: offers }
        : url.endsWith('/products') ? { products } : {};
      return { ok: !fail || !url.includes(fail), json: async () => payload };
    },
  });
  await new Promise(resolve => setImmediate(resolve));
  return { sections, requests };
}

test('explicit placements only, one shared deferred asset pair and read-only public requests', async () => {
  assert.deepEqual(Object.keys(markup.scripts), ['ktk-product-group']);
  assert.deepEqual(Object.keys(markup.styles), ['ktk-product-group']);
  assert.deepEqual(markup.scripts['ktk-product-group'][3], { strategy: 'defer', in_footer: true });
  assert.doesNotMatch(markup.html, /untrusted|utm_|checkout/);
  const { requests } = await render();
  assert.equal(requests.length, 3);
  assert(requests.every(({ url, options }) => url.startsWith('https://ktk.example/staging/')
    && options.credentials === 'omit' && options.mode === 'same-origin' && !options.method));
});

test('group order, text-only rendering and clean staging links survive a missing thumbnail manifest', async () => {
  const { sections: [shown, disabled] } = await render(groups, 'catalog-image-sizes');
  assert.equal(shown.hidden, false);
  assert.equal(disabled.hidden, true);
  assert.equal(shown.children[0].textContent, 'Good <food>');
  const cards = shown.children[1].children;
  assert.deepEqual(cards.map(card => card.href), [
    'https://ktk.example/staging/store2/food-tour-krakow-48/',
    'https://ktk.example/staging/store2/shooting-range-34/',
  ]);
  assert.equal(cards[0].children[1].textContent, 'Food <em>Tour</em>');
  assert.match(cards[1].children[2].textContent, /PLN\s*270\.00/);
});

test('deleted, empty and unavailable feeds leave the placement hidden', async () => {
  for (const { sections } of [
    await render([]), await render([{ ...groups[0], productIds: [] }]),
    await render(groups, '/products'), await render(groups, '/product-groups'),
  ]) assert(sections.every(section => section.hidden && !section.children.length));
});
