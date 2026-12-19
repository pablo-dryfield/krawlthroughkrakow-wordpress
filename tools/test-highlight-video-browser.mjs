// Offline only. Args: captured Home/NYE and product HTML folder, local MP4 folder.
// Exercise PHP output with actual site CSS, simulated React mounts/events, and local media ranges.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { closeSync, existsSync, openSync, readFileSync, readSync, statSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import path from 'node:path';

const [captures, media] = process.argv.slice(2);
if (!captures || !media) throw Error('Provide local HTML and MP4 fixture folders');
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.KTK_PLAYWRIGHT || path.join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const origin = 'https://krawlthroughkrakow.com';
const assets = path.resolve('staging/wp-content');
const key = 'ktk-highlights-v1';
const uploaded = 'e9cebb69-6cb2-4c7e-917f-6bbc90a4b7f4';
const productDetail = (id, assetId = key) => {
  const sources = Object.fromEntries(['original', '720', '540'].map(q => [q, 'https://media.krawlthroughkrakow.com/videos/' + assetId + '/' + q + '.mp4']));
  return { productId: id, highlightVideo: { url: sources.original, sources, durationMs: 57408, gallery: { label: 'Watch the highlights' }, booking: { label: 'WATCH OUR PUB CRAWL!' } } };
};
const render = (route, file) => {
  const src = readFileSync(path.join(captures, file));
  const html = execFileSync('php', ['tools/test-highlight-video.php', '--render', route], { input: src, encoding: 'utf8' });
  assert.equal(html.split('id="ktk-highlight-video"').length, 2);
  // Only test the new component, without loading the site's other scripts or submitting analytics.
  const isolated = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, s => /id="ktk-highlight-video"|ktk-highlight-video-assets\/player\.js/.test(s) ? s : '');
  if (route !== 'store') return isolated.replace(/data-ktk-style-href="/g, 'href="');
  const app = '<body class="ktk-storefront-page"><div id="ktk-storefront-root"><div class="ktk-app"><main class="ktk-detail">'
    + '<div class="ktk-detail__layout"><div class="ktk-detail__main"><section class="ktk-gallery">'
    + '<div class="ktk-gallery__stage"><img alt="Existing photo"><span>01 / 09</span></div>'
    + '<div class="ktk-gallery__thumbs"><button>Photo 1</button></div></section></div>'
    + '<aside id="build-your-booking" class="ktk-booking"><div class="ktk-configurator"><div class="ktk-configurator__heading">'
    + '<div><h2>Pub Crawl</h2></div></div><input value="2026-12-31"></div></aside></div></main></div></div>';
  return isolated.slice(0, isolated.indexOf('<body')) + app + isolated.slice(isolated.indexOf('<script id="ktk-highlight-video"'));
};
const pages = { home: render('home', 'captured-home.html'), nye: render('nye', 'captured-nye.html'), store: render('store', 'journey-public-product-read.html') };
const variants = { original: 'original-1080', '540': '540', '720': '720' };
function serveVideo(route, name) {
  const file = path.join(media, 'ktk-highlights-' + variants[name] + '.mp4');
  const size = statSync(file).size;
  const start = Number(route.request().headers().range?.match(/^bytes=(\d+)-/)?.[1] || 0);
  const bytes = Buffer.alloc(Math.min(size - start, 1024 * 1024));
  const fd = openSync(file, 'r');
  try { readSync(fd, bytes, 0, bytes.length, start); } finally { closeSync(fd); }
  return route.fulfill({ status: 206, contentType: 'video/mp4', body: bytes,
    headers: { 'Accept-Ranges': 'bytes', 'Content-Range': 'bytes ' + start + '-' + (start + bytes.length - 1) + '/' + size } });
}
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const passed = [];
// Real compiled classic/deferred products and collector. Only the API reply
// and the consent signal are provided by this test, with all traffic local.
async function compiledProduct(productId, deferred) {
  const context = await browser.newContext({ viewport: { width: deferred ? 390 : 1366, height: 844 }, serviceWorkers: 'block' });
  const page = await context.newPage();
  page.setDefaultTimeout(7500);
  const errors = [], writes = [], videos = [], products = [];
  page.on('pageerror', e => errors.push(e.message));
  const slug = productId === 28 ? 'pub-crawl-28' : 'nye-pub-crawl-32';
  const manifest = JSON.parse(readFileSync(path.join(assets, 'plugins/ktk-storefront/assets/product-client.json')));
  const script = deferred ? manifest.entry : 'storefront.js';
  const root = '/staging/wp-content/plugins/ktk-storefront/assets/';
  const doc = '<!doctype html><html><head><meta charset="UTF-8"><script id="ktk-consent-bootstrap"></script>'
    + '<meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="' + root + 'storefront.css"></head>'
    + '<body class="ktk-storefront-page"><div id="ktk-storefront-root"></div><script type="module" src="' + root + script + '"></script></body></html>';
  const body = execFileSync('php', ['tools/test-highlight-video.php', '--render', 'store', 'staging'], { input: doc, encoding: 'utf8' });
  const product = { id: productId, slug, name: productId === 28 ? 'Pub Crawl' : 'NYE Pub Crawl', price: { amount: 120, currency: 'PLN' },
    images: ['/wp-content/mu-plugins/ktk-highlight-video-assets/cover-square.avif', '/wp-content/mu-plugins/ktk-highlight-video-assets/cover-confetti.avif'],
    addons: [], config: {}, highlightVideo: productDetail(productId).highlightVideo };
  await context.route('**/*', route => {
    const request = route.request(), u = new URL(request.url());
    if (request.method() !== 'GET') { writes.push(request.method()); return route.abort(); }
    if (u.origin === 'https://media.krawlthroughkrakow.com' && u.pathname.startsWith('/videos/')) {
      videos.push(u.pathname);
      return serveVideo(route, u.pathname.split('/').pop().split('.')[0]);
    }
    if (u.origin !== origin) return route.abort();
    if (request.isNavigationRequest() && u.pathname === '/staging/store2/' + slug + '/') return route.fulfill({ contentType: 'text/html; charset=utf-8', body });
    if (u.pathname === '/staging/wp-json/ktk-storefront/v1/products/' + slug || u.pathname === '/staging/store2/' + slug + '/data.json') {
      products.push(u.pathname);
      return route.fulfill({ json: { product, storefrontConfig: {} } });
    }
    if (u.pathname === '/staging/wp-json/ktk-storefront/v1/products' || u.pathname === '/staging/store2/data.json') return route.fulfill({ json: { products: [product] } });
    const f = path.resolve('staging' + u.pathname.replace(/^\/staging\//, '/'));
    if (!f.startsWith(assets + path.sep) || !/\.(css|js|avif|woff2|webp|svg|png)$/.test(f) || !existsSync(f)) return route.abort();
    return route.fulfill({ path: f });
  });
  await page.addInitScript(({ origin, root, slug }) => {
    window.KTK_ANALYTICS_CONSENT = false;
    window.KTK_STOREFRONT = {
      siteUrl: origin + '/staging/', baseUrl: origin + '/staging/store2', path: slug, assetBaseUrl: origin + root,
      publicProductReadUrl: origin + '/staging/store2/' + slug + '/data.json', restUrl: origin + '/staging/wp-json/ktk-storefront/v1',
    };
  }, { origin, root, slug });
  const signal = value => page.evaluate(value => {
    window.KTK_ANALYTICS_CONSENT = value;
    window.dispatchEvent(new CustomEvent('ktk:analytics-consent', { detail: { analytics: value } }));
  }, value);
  const events = () => page.evaluate(() => JSON.parse(localStorage.getItem('ktk-storefront-journey-events-v1') || '[]'));
  const videoEvents = async () => (await events()).filter(event => event.type.startsWith('video_'));
  try {
    await page.goto(origin + '/staging/store2/' + slug + '/');
    const gallery = page.locator('.ktkreel-product'), booking = page.locator('h2 + .ktkreel-booking');
    await gallery.waitFor();
    assert.equal(products.length, 1);
    assert.deepEqual(videos, []);
    assert.equal(await page.evaluate(() => window.KTK_PRODUCT_VIDEO.productId), productId);
    await gallery.click();
    await page.waitForFunction(() => document.querySelector('dialog video')?.currentTime > 0.1);
    await page.locator('dialog button').click();
    assert.deepEqual(await videoEvents(), []);
    await page.locator('#build-your-booking').scrollIntoViewIfNeeded();
    await booking.waitFor();
    assert.equal(await booking.textContent(), 'WATCH OUR PUB CRAWL!');
    await signal(true);
    await booking.click();
    await page.waitForFunction(() => document.querySelector('dialog video')?.currentTime > 0.1);
    await page.keyboard.press('Escape');
    await page.locator('dialog').waitFor({ state: 'detached' });
    const tracked = await videoEvents();
    for (const type of ['video_click', 'video_start', 'video_exit']) {
      assert.ok(tracked.some(event => event.type === type && event.details.productId === productId
        && event.details.environment === 'staging' && event.details.placement === (productId === 28 ? 'pub_booking' : 'nye_booking')));
    }
    await signal(false);
    assert.deepEqual(await videoEvents(), []);
    assert.ok((await events()).some(event => event.type === 'product_viewed'));
    await page.locator('.ktk-gallery__thumbs button').nth(1).click();
    assert.equal(await page.locator('.ktk-gallery__thumbs button').nth(1).getAttribute('aria-pressed'), 'true');
    assert.equal(await gallery.count(), 1);
    assert.equal(products.length, 1);
    await page.evaluate(() => {
      history.pushState({}, '', '/staging/store2/');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await page.waitForFunction(() => !window.KTK_PRODUCT_VIDEO && !document.querySelector('.ktkreel'));
    assert.deepEqual(errors, []);
    assert.deepEqual(writes, []);
    passed.push([productId, script]);
  } catch (error) {
    throw new Error(JSON.stringify({ productId, script, errors, writes, products, videos: videos.length }) + ': ' + error.stack);
  } finally { await context.close(); }
}
try {
  for (const productId of [28, 32]) for (const deferred of [false, true]) await compiledProduct(productId, deferred);
  for (const width of [390, 1366]) for (const [pageKey, url, productId] of [
    ['home', '/', 0], ['nye', '/new-years-eve/', 0], ['store', '/store2/pub-crawl-28/', 28], ['store', '/store2/nye-pub-crawl-32/', 32],
  ]) {
    const context = await browser.newContext({ viewport: { width, height: 844 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
    const page = await context.newPage();
    page.setDefaultTimeout(7500);
    const errors = [], requests = [], writes = [], files = [];
    page.on('pageerror', e => errors.push(e.message));
    await context.route('**/*', route => {
      const request = route.request(), u = new URL(request.url());
      if (request.method() !== 'GET') { writes.push(request.method()); return route.abort(); }
      if (request.isNavigationRequest() && u.href === origin + url) return route.fulfill({ contentType: 'text/html; charset=utf-8', body: pages[pageKey] });
      if (u.origin === 'https://media.krawlthroughkrakow.com') {
        requests.push(u.pathname);
        return serveVideo(route, u.pathname.split('/').pop().split('.')[0]);
      }
      if (u.origin !== origin || !u.pathname.startsWith('/wp-content/')) return route.abort();
      const f = path.resolve('staging' + u.pathname);
      if (f.endsWith('video-journey.js')) return route.fulfill({ contentType: 'application/javascript', body: '/* recorder stub installed by fixture */' });
      if (f.includes('ktk-highlight-video-assets')) files.push(path.basename(f));
      if (!f.startsWith(assets + path.sep) || !/\.(css|js|avif|woff2|webp|svg|png)$/.test(f) || !existsSync(f)) return route.abort();
      return route.fulfill({ path: f });
    });
    const slow = width === 390 && productId === 32;
    await page.addInitScript(({ slow, detail }) => {
      window.KTK_ANALYTICS_CONSENT = false;
      window.logEvents = [];
      window.KTKVideoJourney = Object.fromEntries(['impression','open','switchQuality','close'].map(method => [method, (...args) => window.logEvents.push([method, args.at(-1)])]));
      Object.defineProperty(navigator, 'connection', { value: { saveData: slow, effectiveType: '4g' } });
      if (detail) window.KTK_PRODUCT_VIDEO = detail;
    }, { slow, detail: productId === 32 ? productDetail(32) : null });
    await page.goto(origin + url);
    const emit = detail => page.evaluate(detail => {
      window.KTK_PRODUCT_VIDEO = detail;
      window.dispatchEvent(new CustomEvent('ktk:product-video', { detail }));
    }, detail);
    if (productId === 28) {
      await emit({ productId, highlightVideo: null });
      assert.deepEqual(files, []);
      await emit(productDetail(productId));
    }
    const target = page.locator('button[data-ktk-video]');
    await target.first().waitFor();
    assert.equal(await target.count(), productId ? 2 : 1);
    if (productId) {
      await page.waitForFunction(() => getComputedStyle(document.querySelector('.ktkreel-product')).position === 'absolute');
      await emit(productDetail(productId));
      assert.equal(await page.locator('.ktk-gallery__thumbs button').count(), 1);
      assert.equal(await page.locator('h2 + .ktkreel-booking').textContent(), 'WATCH OUR PUB CRAWL!');
    } else {
      await target.scrollIntoViewIfNeeded();
      await target.locator('img').evaluate(img => img.decode());
      assert.equal(await page.locator('.et_pb_gallery_0, [data-ktk-embed-src*="uyoNnHguaOc"]').count(), 0);
    }
    assert.equal(await page.locator('video').count(), 0);
    assert.deepEqual(requests, []);
    for (const button of await target.all()) {
      await button.scrollIntoViewIfNeeded();
      const placement = await button.getAttribute('data-ktk-video');
      const box = await button.boundingBox();
      assert.ok(box.height >= 44 && box.x >= 0 && box.x + box.width <= width, JSON.stringify({ width, placement, box }));
      const start = requests.length;
      await button.click();
      await page.waitForFunction(() => document.querySelector('dialog video')?.currentTime > 0.1);
      assert.equal(requests[start], '/videos/' + key + '/' + (slow ? '540' : 'original') + '.mp4');
      const opened = await page.evaluate(() => window.logEvents.filter(([method]) => method === 'open').at(-1)?.[1]);
      assert.equal(opened.placement, placement);
      assert.equal(opened.quality, slow ? '540p' : '1080p');
      if (productId) { assert.equal(opened.productId, productId); assert.equal(opened.durationMs, 57408); }
      const video = page.locator('dialog video');
      const at = await video.evaluate(el => { el.pause(); return el.currentTime; });
      await page.locator('dialog select').selectOption('720');
      await page.waitForFunction(at => {
        const video = document.querySelector('dialog video');
        return video.src.endsWith('/720.mp4') && video.currentTime >= at - 0.02 && video.paused && video.readyState >= 1;
      }, at);
      await page.keyboard.press('Escape');
      await video.waitFor({ state: 'detached' });
      assert.equal(await button.evaluate(el => document.activeElement === el), true);
      passed.push([width, placement]);
    }
    if (productId) {
      for (const w of [320, 360, 540, 768, 1024, 1440]) {
        await page.setViewportSize({ width: w, height: 820 });
        assert.ok(await page.evaluate(() => {
          const gallery = document.querySelector('.ktkreel-product').getBoundingClientRect();
          const counter = document.querySelector('.ktk-gallery__stage > span').getBoundingClientRect();
          const booking = document.querySelector('.ktkreel-booking').getBoundingClientRect();
          return gallery.right < counter.left && booking.left >= 0 && booking.right <= innerWidth && booking.height >= 44;
        }), 'Button overlap at ' + w);
      }
      await emit(null);
      assert.equal(await target.count(), 0);
      await page.evaluate(() => history.pushState({}, '', '/store2/custom-experience-55/'));
      const custom = productDetail(55, uploaded);
      delete custom.highlightVideo.gallery;
      custom.highlightVideo.booking.label = '<b>Text only</b>';
      await emit(custom);
      assert.equal(await target.count(), 1);
      assert.equal(await target.textContent(), '<b>Text only</b>');
      assert.equal(await target.locator('b').count(), 0);
      assert.equal(await target.getAttribute('data-ktk-video'), 'product_booking');
      custom.highlightVideo.sources['540'] = 'https://example.org/540.mp4';
      await emit(custom);
      assert.equal(await target.count(), 0);
      assert.equal(await page.locator('#build-your-booking input').inputValue(), '2026-12-31');
    }
    assert.equal(await page.evaluate(() => window.KTK_ANALYTICS_CONSENT), false);
    assert.deepEqual(errors, []);
    assert.deepEqual(writes, []);
    await context.close();
  }
} finally { await browser.close(); }
console.log('Verified local playback, quality changes, focus and placement', JSON.stringify(passed));
