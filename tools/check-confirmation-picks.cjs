const fs = require('node:fs'),
  path = require('node:path');
const assert = require('node:assert/strict');
// Offline integration check. Route every browser request to an in-memory
// fixture or abort it. No provider, email, WordPress or checkout API calls.
// Run after the storefront and consent builds with Playwright and Chrome.
const { chromium } = require(process.env.KTK_PLAYWRIGHT_PATH || 'playwright');
const origin = 'https://krawlthroughkrakow.com',
  url = origin + '/staging/store2/cart/';
const base = path.resolve(__dirname, '../staging/wp-content');
const asset = (file) => fs.readFileSync(base + '/mu-plugins/ktk-consent-assets/' + file, 'utf8');
const read = (file) => fs.readFileSync(base + '/plugins/ktk-storefront/assets/' + file, 'utf8');
const id = '55555555-5555-4444-8444-555555555555';
const shot = {
  productId: 34,
  productSlug: 'shooting-range-34',
  productName: 'Shooting Range',
  quantity: 1,
  unitPrice: 270,
  baseTotal: 270,
  total: 270,
  addonTotal: 0,
  experienceDate: '2099-01-16',
  experienceTime: '21:00',
  addons: [],
  options: { participants: { men: 1, women: 0 } },
};
const quote = {
  items: [shot],
  itemCount: 1,
  subtotal: 270,
  addonTotal: 0,
  total: 270,
  discountTotal: 0,
  discounts: [],
  currency: 'PLN',
};
const prepared = {
  publicId: id,
  confirmationToken: 'b'.repeat(43),
  paymentMode: 'payment_element',
  paymentIntentId: 'pi_test',
  publishableKey: 'fake',
  clientSecret: 'simulated',
  quote,
};
const settings = {
  policy: 42008139,
  policyUpdated: 1765027191,
  path: '/staging/',
  noticeHash: JSON.parse(asset('manifest.json'))['notice.html'].sha256,
};
const documentHtml =
  '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><meta charset="utf-8"><style>' +
  asset('consent.css') +
  '\n' +
  read('storefront.css') +
  '</style><script>window.KTK_CONSENT_CONFIG=' +
  JSON.stringify(settings) +
  ';' +
  asset('consent.min.js') +
  '</script><body class="ktk-storefront-page">' +
  asset('notice.html') +
  '<script>' +
  asset('consent-ui.min.js') +
  '</script><div id="ktk-storefront-root"></div><script src="/bundle.js"></script></body>';
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    for (const mode of ['accept', 'dialog', 'custom', 'ads', 'reject', 'failed', 'withdraw', 'pending']) {
      const ctx = await browser.newContext({
        serviceWorkers: 'block',
        viewport: { width: mode === 'accept' ? 390 : 1366, height: 840 },
      });
      const p = await ctx.newPage();
      p.setDefaultTimeout(4800);
      let errs = [],
        requests = [],
        checkout = null,
        reply;
      p.on('pageerror', (err) => {
        errs.push(err.message);
        console.log(err.message);
      });
      await p.addInitScript(
        ({ shot, mode }) => {
          const w = window;
          w.KTK_STOREFRONT = {
            baseUrl: '/staging/store2',
            path: null,
            restUrl: '/mock',
            siteUrl: '/staging/',
          };
          w.pays = 0;
          w.Stripe = () => ({
            elements: () => ({
              create: () => ({
                on(name, cb) {
                  this[name] = cb;
                },
                mount() {
                  setTimeout(() => this.ready(), 0);
                },
                destroy() {},
              }),
            }),
            confirmPayment: async () => {
              w.pays++;
              return new Promise(() => {});
            },
          });
          localStorage.setItem(
            'ktk-storefront-cart-v1',
            JSON.stringify([
              {
                ...shot,
                key: 'test',
                product: {
                  slug: shot.productSlug,
                  id: 34,
                  name: shot.productName,
                  addons: [],
                  config: {},
                  price: { amount: 270, currency: 'PLN' },
                },
              },
            ]),
          );
          localStorage.setItem(
            'ktk-storefront-contact-v1',
            JSON.stringify({
              fullName: 'Alex Morgan',
              email: 'guest@example.invalid',
              phoneCountry: 'GB',
              phone: '+447700900123',
            }),
          );
        },
        { shot, mode },
      );
      await ctx.route('**/*', async (r) => {
        const req = r.request(),
          u = new URL(req.url()),
          path = u.pathname;
        if (u.origin !== origin) return r.abort();
        if (req.method() === 'GET' && req.url() === url)
          return r.fulfill({ contentType: 'text/html', body: documentHtml });
        if (req.method() === 'GET' && path === '/bundle.js')
          return r.fulfill({ contentType: 'text/javascript', body: read('storefront.js') });
        if (req.method() === 'POST' && path === '/mock/cart/quote') return r.fulfill({ json: quote });
        if (req.method() === 'POST' && path === '/mock/checkout') {
          checkout = req.postDataJSON();
          return r.fulfill({ json: prepared });
        }
        if (req.method() === 'POST' && path === '/mock/orders/' + id + '/confirmation-activities') {
          requests.push(req.postDataJSON());
          if (mode === 'pending')
            return new Promise((resolve) => {
              reply = () => resolve(r.fulfill({ json: { ok: true } }));
            });
          if (mode === 'failed') return r.abort();
          return r.fulfill({ json: { ok: true } });
        }
        return r.abort();
      });
      await p.goto(url);
      if (mode === 'accept' || mode === 'dialog') {
        if (mode === 'dialog') await p.locator('.ktk-consent-banner [data-action=preferences]').click();
        const surface = p.locator(mode === 'dialog' ? '#ktk-consent dialog' : '.ktk-consent-banner');
        const accept = surface.getByRole('button', { name: 'ACCEPT ALL', exact: true });
        assert.equal(await accept.innerText(), 'ACCEPT ALL');
        const description = await accept.getAttribute('aria-describedby');
        assert.match(await surface.locator('#' + description).innerText(), /activity offers in .*booking/i);
        await accept.click();
      } else if (mode === 'custom' || mode === 'ads') {
        await p.locator('.ktk-consent-banner [data-action=preferences]').click();
        await p.locator(mode === 'ads' ? 'input[name=purpose5]' : 'input[name=confirmationPicks]').check();
        await p.locator('[data-action=save]').click();
      } else
        await p
          .locator('.ktk-consent-banner [data-action=' + (mode === 'reject' ? 'reject' : 'accept') + ']')
          .click();
      const pay = p.getByRole('button', { name: /^Pay PLN/i });
      try {
        await pay.waitFor();
      } catch (e) {
        console.log((await p.locator('body').innerText()).slice(-400));
        throw e;
      }
      assert.equal(requests.length, 0);
      assert(checkout);
      assert(!JSON.stringify(checkout).includes('choiceId'));
      await pay.click();
      await p.waitForFunction(() => window.pays === 1);
      if (mode !== 'reject' && mode !== 'ads') {
        for (let i = 0; !requests.length && i < 50; i++) await p.waitForTimeout(40);
      } else {
        await p.waitForTimeout(150);
      }
      if (mode === 'pending') {
        assert(reply);
        await reply();
      }
      if (mode === 'reject' || mode === 'ads') assert.equal(requests.length, 0);
      else {
        assert.equal(requests.length, 1);
        assert.equal(requests[0].action, 'request');
        assert.equal(requests[0].source, mode === 'custom' ? 'custom-email' : 'all-with-email');
        assert.deepEqual(Object.keys(requests[0]).sort(), [
          'action',
          'choiceId',
          'confirmationToken',
          'decidedAt',
          'source',
          'version',
        ]);
        assert.equal(requests[0].confirmationToken, prepared.confirmationToken);
        assert.equal(await p.evaluate(() => KTKConfirmationPicks.read()), null);
      }
      if (mode === 'withdraw') {
        await p.locator('.ktk-consent-reopen').click();
        await p.locator('dialog [data-action=reject]').click();
        for (let i = 0; requests.length < 2 && i < 50; i++) await p.waitForTimeout(40);
        assert.equal(requests.length, 2);
        assert.equal(requests[1].action, 'withdraw');
        assert.equal(requests[1].choiceId, requests[0].choiceId);
      }
      assert.deepEqual(errs, []);
      console.log(
        mode,
        'passed with one simulated payment',
        requests.map((r) => r.action),
      );
      await ctx.close();
    }
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err.stack?.slice(0, 540));
  process.exit(1);
});
