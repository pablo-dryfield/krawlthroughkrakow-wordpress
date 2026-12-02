// Every request is fulfilled/blocked locally; no checkout, replay or event leaves
// the isolated browser. --output preserves one independently reviewable result.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require(path.join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const output = process.argv[process.argv.indexOf('--output') + 1];
if (!process.argv.includes('--output') || !output) throw Error('Explicit new output required');
try { await readFile(output); throw Error('Preserve prior result'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
const plugin = 'staging/wp-content/plugins/ktk-storefront/';
const js = await readFile(plugin + 'assets/storefront.js');
const origin = 'https://krawlthroughkrakow.com';
const base = origin + '/staging/store2';
const product = { id: 28, slug: 'pub-crawl-28', name: 'Pub Crawl', price: { amount: 120, currency: 'PLN' }, addons: [] };
const id = '11111111-1111-4111-8111-111111111111';
const cart = [{ key: 'fixture', productId: 28, productSlug: product.slug, productName: product.name, quantity: 2, experienceDate: '2027-02-01', experienceTime: '21:00', unitPrice: 120, addons: [], options: {} }];
const checks = []; const errors = []; let blocked = 0;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
async function fixture(routePath, mode, width = 390) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await context.newPage(); const calls = [];
  page.on('pageerror', e => errors.push(e.message));
  await context.route('**/*', async route => {
    const req = route.request(); const u = new URL(req.url());
    if (req.isNavigationRequest() && u.origin === origin && u.pathname.startsWith('/staging/store2')) {
      const currentPath = u.pathname.replace('/staging/store2', '').replace(/^\/+|\/+$/g, '');
      return route.fulfill({ contentType: 'text/html', body: `<!doctype html><meta charset="utf-8"><div id="ktk-storefront-root"></div><script>window.KTK_STOREFRONT=${JSON.stringify({ baseUrl: base, path: currentPath, restUrl: origin + '/fixture-api', siteUrl: origin + '/staging/' })}</script><script src="/fixture.js"></script>` });
    }
    if (u.origin === origin && u.pathname === '/fixture.js') return route.fulfill({ contentType: 'text/javascript', body: js });
    if (u.origin === origin && u.pathname.startsWith('/fixture-api/')) {
      const endpoint = u.pathname.slice('/fixture-api'.length); calls.push({ endpoint, method: req.method(), body: req.postDataJSON() });
      if (mode === 'network') return route.abort('failed');
      if (mode === 'html') return route.fulfill({ status: 200, contentType: 'text/html', body: '<h1>Gateway challenge</h1>' });
      if (mode === 'payment' && endpoint === '/cart/quote') return route.fulfill({ json: { subtotal: 240, addonTotal: 0, discountTotal: 0, total: 240, currency: 'PLN', items: [] } });
      if (mode === 'payment' && endpoint === '/config') return route.fulfill({ json: {} });
      if (mode === 'confirmation' && endpoint.includes('/confirm') && calls.filter(c => c.endpoint.includes('/confirm')).length > 1) return route.fulfill({ json: { publicId: id, paymentStatus: 'paid', total: 240, currency: 'PLN', items: [], customer: { email: 'fixture@example.invalid' } } });
      if (mode === 'migration' && endpoint === '/products/pub-crawl-28') return route.fulfill({ json: { product, storefrontConfig: {} } });
      return route.fulfill({ status: mode === 'imunify' ? 403 : 503, json: { message: mode === 'imunify' ? 'Access denied by Imunify360 bot-protection' : 'Fixture service unavailable' } });
    }
    blocked++; return route.abort();
  });
  await page.addInitScript(({ cart, id, mode }) => {
    // Synthetic isolated storage only. Delivery/tracking collection stays blocked.
    if (['cart', 'payment'].includes(mode)) {
      localStorage.setItem('ktk-storefront-cart-v1', JSON.stringify(cart));
      localStorage.setItem('ktk-storefront-contact-v1', JSON.stringify({ fullName: 'Fixture Person', email: 'fixture@example.invalid', phone: '+48500100200', phoneCountry: 'PL' }));
    }
    if (mode === 'confirmation') sessionStorage.setItem('ktk-storefront-checkout-confirmation-v1', JSON.stringify({ publicId: id, confirmationToken: 'isolated-fixture', createdAt: Date.now() }));
  }, { cart, id, mode });
  await page.goto(base + routePath, { waitUntil: 'load' });
  return { context, page, calls };
}
try {
  for (const width of [390, 1440]) {
    for (const mode of ['network', 'html', 'imunify']) for (const routePath of ['/', '/pub-crawl-28/']) {
      const f = await fixture(routePath, mode, width);
      await f.page.getByRole('button', { name: /try again|retry/i }).waitFor();
      assert.equal(new URL(f.page.url()).pathname, new URL(base + routePath).pathname);
      assert.equal(f.calls.length, 1);
      await f.page.getByRole('button', { name: /try again|retry/i }).click();
      await f.page.waitForTimeout(100);
      assert.equal(f.calls.length, 2);
      checks.push(`${width} ${routePath} ${mode}: in-place error; GET retry only on click; no Ecwid redirect`);
      await f.context.close();
    }
    const c = await fixture('/cart/', 'cart', width);
    await c.page.getByText('Fixture service unavailable', { exact: true }).waitFor();
    assert.equal(new URL(c.page.url()).pathname, '/staging/store2/cart/');
    assert.equal(JSON.parse(await c.page.evaluate(() => localStorage.getItem('ktk-storefront-cart-v1')))[0].quantity, 2);
    checks.push(`${width} cart quote outage retains selections and shows error`); await c.context.close();
    const f = await fixture('/checkout/', 'payment', width);
    await f.page.getByText('Fixture service unavailable', { exact: true }).waitFor();
    await f.page.waitForTimeout(1200);
    assert.equal(f.calls.filter(c => c.endpoint === '/checkout').length, 1);
    assert.equal(new URL(f.page.url()).pathname, '/staging/store2/checkout/');
    checks.push(`${width} uncertain payment initialization: one POST, no automatic retry or redirect`); await f.context.close();
    const m = await fixture('/?utm_source=legacy&gclid=a%2Bb#!/Product/p/637047413', 'migration', width);
    await m.page.getByRole('heading', { name: 'Pub Crawl', exact: true }).first().waitFor();
    assert.equal(m.page.url(), base + '/pub-crawl-28/?utm_source=legacy&gclid=a%2Bb#book');
    checks.push(`${width} inherited legacy fragment resolves product with exact campaign query`); await m.context.close();
  }
  const f = await fixture('/checkout/success?order=' + id, 'confirmation');
  await f.page.getByRole('heading', { name: 'Booking confirmed', exact: true }).waitFor({ timeout: 10000 });
  assert.equal(f.calls.filter(c => c.endpoint.includes('/confirm')).length, 2);
  assert.equal(f.calls.filter(c => c.endpoint === '/checkout').length, 0);
  assert.equal(await f.page.evaluate(() => dataLayer.filter(e => e?.event === 'orderComplete').length), 1);
  checks.push('existing confirmation retry retains same identity and emits one unchanged orderComplete without a new checkout');
  await f.context.close(); assert.deepEqual(errors, []);
} catch (e) { errors.push(e.stack); process.exitCode = 1; }
finally { await browser.close(); await writeFile(output, JSON.stringify({ passed: !errors.length, checks, errors, requestsForwarded: 0, realOrders: 0, blocked }, null, 2)); }
