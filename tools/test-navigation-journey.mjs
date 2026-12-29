// Isolated Chromium. Every document and script is fulfilled locally.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.KTK_PLAYWRIGHT_PATH || (process.env.USERPROFILE
  ? path.join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
  : 'playwright'));
const origin = 'https://krawlthroughkrakow.com';
const script = await readFile(new URL('../staging/wp-content/mu-plugins/ktk-navigation-assets/navigation.js', import.meta.url));
const key = 'ktk-storefront-journey-events-v1';

test('Public navigation and Measurement in an isolated browser', async t => {
  const browser = await chromium.launch({channel: process.env.KTK_BROWSER || 'chrome', headless: true});
  t.after(() => browser.close());
  const page = await browser.newPage({serviceWorkers: 'block'});
  const errors = [], sent = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(5000);
  await page.route('**/*', r => {
    const req = r.request();
    const u = new URL(req.url());
    if (u.origin !== origin || req.method() !== 'GET') {
      sent.push(req.method());
      return r.abort();
    }
    if (u.pathname === '/navigation.js') return r.fulfill({body: script, contentType: 'text/javascript'});
    const prefix = u.pathname.startsWith('/staging/') ? '/staging' : '';
    return r.fulfill({contentType:'text/html', body: `<!doctype html><meta charset="utf-8">
    <script>
    // On first interaction the storefront's loader installs held listeners and
    // replays the click. A synthetic event alone must never create a record.
    if (location.pathname.includes('/store2/')) {
      window.KTK_ANALYTICS_CONSENT = true;
      const add = document.addEventListener.bind(document);
      const held = [];
      document.addEventListener = (name, fn, options) => {
        if (name === 'click' && !options?.isRocket) held.push([name, fn, options]);
        else add(name, fn, options);
      };
      window.addEventListener('click', event => {
        document.addEventListener = add;
        held.forEach(args => add(...args));
        event.target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      }, {once: true});
    }
    </script><script defer src="/navigation.js"></script><script defer src="/navigation.js"></script>
    <div id="page-container">
    <header id="main-header"><div id="top-menu">
    <a id="link" href="${prefix}/about-us/how-to-join/?campaign=private#hidden">How to Join!</a>
    <a id="partners" href="${prefix}/city-partners/?ref=private#hidden">City Partners</a>
    <a id="trigger" aria-haspopup="true" href="${prefix}/about-us/">About Us</a>
    <a id="toggle" aria-haspopup="true" role="button" tabindex="0">Group Tours</a></div>
    <span class="mobile_menu_bar" tabindex="0" role="button" aria-expanded="false">Menu</span>
    <div id="mobile_menu"><a id="mobile" href="${prefix}/about-us/">About Us</a>
    <a id="partners-mobile" href="${prefix}/city-partners/">City Partners</a></div></header>
    <div id="ktk-storefront-root"><a id="back" class="ktk-back" href="${prefix}/store2/">Back</a></div>
    <a id="ktk-cta" href="${prefix}/store2/pub-crawl-28/?code=private#book">Book</a>
    <a id="private" href="/checkout/">private</a>
    <a id="content" href="${prefix}/about-us/">private</a>
    <form><a id="form" href="${prefix}/about-us/">private</a></form>
    <footer><a id="footer" href="${prefix}/">Home</a></footer>
    </div>
    <footer id="main-footer"><a id="partners-footer" href="${prefix}/city-partners/">City Partners</a></footer>
    <script>
    const bar = document.querySelector('.mobile_menu_bar');
    bar.onclick = () => bar.setAttribute('aria-expanded', String(bar.getAttribute('aria-expanded') !== 'true'));
    bar.onkeydown = e => { if (e.key === 'Enter') bar.click() };
    document.querySelector('#back').onclick = e => { e.preventDefault(); history.pushState({}, '', e.currentTarget.href) };
    document.querySelector('#trigger').onclick = e => e.preventDefault();
    for (const id of ['content','form','private','footer','ktk-cta']) {
      const element = document.getElementById(id);
      element.onclick = element.onauxclick = e => e.preventDefault();
    }
    </script>`});
  });
  const read = () => page.evaluate(k => JSON.parse(localStorage.getItem(k) || '[]'), key);
  const allow = flag => page.evaluate(value => {
    window.KTK_ANALYTICS_CONSENT = value;
    window.dispatchEvent(new Event('ktk:analytics-consent'));
  }, flag);
  const go = path => page.goto(origin + path);
  const click = id => page.locator('#' + id).click();
  for (const prefix of ['', '/staging']) {
    await go(prefix + '/new-years-eve/?utm_campaign=private');
    await click('content');
    await allow(false);
    await click('footer');
    assert.deepEqual(await read(), []);
    await allow(true);
    await page.evaluate(() => document.getElementById('content').click());
    await click('form');
    for (const href of ['/checkout/', 'https://outside.invalid/', '/wp-admin/', '/store2/checkout/',
      prefix ? '/about-us/' : '/staging/about-us/', 'mailto:test@example.org', '/unknown/', '#other']) {
      await page.locator('#private').evaluate((a, value) => a.href = value, href);
      await click('private');
    }
    assert.deepEqual(await read(), []);
    await click('trigger');
    await page.locator('#toggle').press('Enter');
    await page.locator('.mobile_menu_bar').click();
    await page.locator('.mobile_menu_bar').press('Enter');
    await click('ktk-cta');
    await page.locator('#footer').click({button:'middle'});
    await click('content');
    await page.locator('#link').press('Enter');
    await page.waitForURL(origin + prefix + '/about-us/how-to-join/?campaign=private#hidden');
    const events = await read();
    assert.deepEqual(events.map(e => e.details.action), ['toggle_submenu','toggle_submenu','open_menu','close_menu','link','link','link','link']);
    assert.equal(new Set(events.map(e => e.eventId)).size, 8);
    assert.equal(new Set(events.map(e => e.pageId)).size, 1);
    assert.equal(new Set(events.map(e => e.visitId)).size, 1);
    assert.ok(events.every(e => e.type === 'navigation_clicked' && e.details.pagePath === prefix + '/new-years-eve/'));
    assert.equal(events[4].details.destination, prefix + '/store2/pub-crawl-28/#book');
    assert.equal(events[5].details.placement, 'Footer');
    assert.equal(events[6].details.buttonLabel, 'Page content link');
    assert.deepEqual(events[7].details, {pagePath:prefix + '/new-years-eve/',environment:prefix ? 'staging' : 'production',
      placement:'Header',action:'link',buttonLabel:'How to Join!',destination:prefix + '/about-us/how-to-join/'});
    assert.doesNotMatch(JSON.stringify(events), /private|hidden|utm_campaign/);
    await allow(true);
    await click('mobile');
    await page.waitForURL(origin + prefix + '/about-us/');
    const mobile = (await read()).at(-1);
    assert.equal(mobile.details.placement, 'Mobile menu');
    assert.equal(mobile.details.pagePath, prefix + '/about-us/how-to-join/');
    assert.notEqual(mobile.pageId, events[0].pageId);
    assert.equal(mobile.visitId, events[0].visitId);
    await go(prefix + '/store2/pub-crawl-28/');
    await allow(true);
    await click('back');
    assert.equal(new URL(page.url()).pathname, prefix + '/store2/');
    await click('content');
    const store = (await read()).slice(-2);
    assert.equal(store[0].details.pagePath, prefix + '/store2/pub-crawl-28/');
    assert.equal(store[0].details.placement, 'Storefront');
    assert.equal(store[1].details.pagePath, prefix + '/store2/');
    assert.notEqual(store[0].pageId,store[1].pageId);
    await go(prefix + '/');
    await allow(true);
    await click('content');
    assert.equal((await read()).length, 11);
    await page.evaluate(k => {
      const events = JSON.parse(localStorage.getItem(k));
      localStorage.setItem(k, JSON.stringify([...events, {...events[0], type:'product_viewed'}]));
    }, key);
    await allow(false);
    assert.deepEqual((await read()).map(e => e.type), ['product_viewed']);
    await page.evaluate(() => localStorage.clear());

    const partners = prefix + '/city-partners/';
    await go(prefix + '/about-us/');
    await allow(false);
    await click('partners');
    await page.waitForURL(origin + partners + '?ref=private#hidden');
    assert.deepEqual(await read(), []);
    await allow(true);
    await click('mobile');
    await page.waitForURL(origin + prefix + '/about-us/');
    assert.equal((await read())[0].details.pagePath, partners);
    for (const [id, source, placement] of [
      ['partners', '/about-us/', 'Header'],
      ['partners-mobile', '/blog/', 'Mobile menu'],
      ['partners-footer', '/store2/pub-crawl-28/', 'Footer'],
    ]) {
      await go(prefix + source);
      await allow(true);
      const count = (await read()).length;
      await click(id);
      await page.waitForURL(url => url.pathname === partners);
      const recorded = (await read()).slice(count);
      assert.equal(recorded.length, 1);
      assert.deepEqual(recorded[0].details, {pagePath:prefix + source, environment:prefix ? 'staging' : 'production',
        placement, action:'link', buttonLabel:'City Partners', destination:partners});
    }
    assert.doesNotMatch(JSON.stringify(await read()), /private|hidden/);
    await allow(false);
    assert.deepEqual(await read(), []);
    await page.evaluate(() => localStorage.clear());
  }
  assert.deepEqual(sent, []);
  assert.deepEqual(errors, []);
});
