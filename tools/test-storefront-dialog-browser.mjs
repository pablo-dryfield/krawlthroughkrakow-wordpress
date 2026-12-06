/** Actual compiled-client dialog regression, using captured public fixtures only. */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createSiteLabPolicy } from './site-lab-policy.mjs';

const [fixtures, output, packageRoot, chromePath] = process.argv.slice(2);
if (!fixtures || !output || !packageRoot || !chromePath) {
  throw Error('Usage: fixture-folder fresh-output-folder puppeteer-package-root chrome-executable');
}
const fixture = JSON.parse(await readFile(join(fixtures, 'INPUT.json')));
const pageUrl = 'https://krawlthroughkrakow.com/staging/store2/pub-crawl-28/';
if (fixture.url !== pageUrl || fixture.productId !== 28) throw Error('Only captured public staging Pub Crawl fixtures are supported');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const html = await readFile(join(fixtures, 'document.html'));
const api = await readFile(join(fixtures, 'product.json'));
const before = await readFile(join(fixtures, 'before.js'));
const after = await readFile('staging/wp-content/plugins/ktk-storefront/assets/storefront.js');
for (const [key, data] of Object.entries({ html, api, before })) {
  if (sha(data) !== fixture.sha256[key]) throw Error('Captured fixture hash differs: ' + key);
}
if (JSON.parse(api).product?.id !== 28 || !html.includes(Buffer.from('id="ktk-storefront-js"'))) throw Error('Complete document/product fixture required');
await mkdir(output); // Refuse to overwrite any earlier evidence.
const progress = JSON.parse(await readFile('docs/seo/site-speed-seo-2026-12-04/progress.json'));
const policy = createSiteLabPolicy(progress, 'staging', '/store2/pub-crawl-28/');
const { default: puppeteer } = await import(pathToFileURL(resolve(packageRoot, 'node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js')));
const report = { checkedUTC: new Date().toISOString(), scope: 'Compiled-client functional regression only. Captured public HTML/API, normal staging static GETs, no provider SDK or collections. Native keyboard opens and normal close paths; a separately labelled synthetic Escape probes the exact DOM-commit boundary. No valid booking, order, message, receipt, production or account request is permitted.', source: { before: sha(before), after: sha(after), html: sha(html), api: sha(api) }, rows: [], checks: [], errors: [] };
function check(name, pass, detail) {
  report.checks.push({ name, pass: !!pass, detail });
  if (!pass) throw Error(name);
}
const browser = await puppeteer.launch({ executablePath: chromePath, headless: true, args: ['--disable-extensions', '--disable-background-networking'] });
try {
  for (const width of [390, 1440]) for (const mode of ['before', 'after']) {
    const key = `${width}-${mode}`, context = await browser.createBrowserContext();
    const row = { key, immediate: [], native: [], blocked: [], errors: [] };
    try {
      const page = await context.newPage();
      await page.setViewport({ width, height: 1000 });
      page.on('pageerror', error => row.errors.push(String(error)));
      await page.evaluateOnNewDocument(() => {
        window.__dialogCommits = [];
        window.__probeImmediateEscape = false;
        const seen = new WeakSet();
        new MutationObserver(() => {
          const dialog = document.querySelector('.ktk-addon-info-modal');
          if (!dialog || seen.has(dialog)) return;
          seen.add(dialog);
          const fact = { closeFocused: document.activeElement?.getAttribute('aria-label') === 'Close add-on information', scrollLocked: document.body.style.overflow === 'hidden', syntheticEscape: window.__probeImmediateEscape };
          window.__dialogCommits.push(fact);
          if (window.__probeImmediateEscape) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        }).observe(document, { subtree: true, childList: true });
      });
      await page.setRequestInterception(true);
      page.on('request', async request => {
        if (request.isInterceptResolutionHandled()) return;
        try {
          const url = new URL(request.url()), method = request.method();
          if (method === 'GET' && request.isNavigationRequest() && request.url() === pageUrl) return await request.respond({ status: 200, contentType: 'text/html; charset=utf-8', body: html });
          if (method === 'GET' && url.origin === 'https://krawlthroughkrakow.com' && url.pathname === '/staging/wp-content/plugins/ktk-storefront/assets/storefront.js') return await request.respond({ status: 200, contentType: 'application/javascript', body: mode === 'before' ? before : after });
          if (method === 'GET' && [pageUrl + 'data.json', 'https://krawlthroughkrakow.com/staging/wp-json/ktk-storefront/v1/products/pub-crawl-28'].includes(request.url())) return await request.respond({ status: 200, contentType: 'application/json', body: api });
          const classification = policy.classify(request.url(), method, request.resourceType(), pageUrl);
          if (method === 'GET' && request.resourceType() === 'image' && classification.startsWith('allowed')) return await request.continue();
          if (['GET', 'HEAD'].includes(method) && classification.startsWith('allowed') && url.origin === 'https://krawlthroughkrakow.com' && url.pathname.startsWith('/staging/wp-content/') && ['stylesheet', 'font', 'image', 'script'].includes(request.resourceType())) return await request.continue();
          row.blocked.push({ path: url.origin + url.pathname, method });
          return await request.abort('blockedbyclient');
        } catch (error) {
          row.errors.push(String(error));
          if (!request.isInterceptResolutionHandled()) await request.abort('blockedbyclient');
        }
      });
      await page.goto(pageUrl, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await page.waitForFunction(() => !!document.querySelector('#ktk-storefront-root .ktk-detail') && !document.getElementById('ktk-storefront-root').hidden, { timeout: 15000 });
      await page.evaluate(() => window.KTKConsent.rejectAll());
      const trigger = '[aria-label="More information about Cocktails"]';
      const close = '[aria-label="Close add-on information"]';
      for (let attempt = 0; attempt < (mode === 'before' ? 1 : 5); attempt++) {
        const overflow = await page.evaluate(() => document.body.style.overflow);
        await page.evaluate(() => { window.__probeImmediateEscape = true; });
        await page.focus(trigger);
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => window.__dialogCommits.some(r => r.syntheticEscape), { timeout: 3000 });
        const fact = await page.evaluate(() => window.__dialogCommits.at(-1));
        if (mode === 'before') {
          check(key + ' original focus/scroll setup is absent at DOM commit', !fact.closeFocused && !fact.scrollLocked, fact);
          await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Close add-on information', { timeout: 3000 });
          check(key + ' immediate synthetic Escape was missed by original listener', !!await page.$('.ktk-addon-info-modal'));
          await page.keyboard.press('Escape');
        } else check(key + ' immediate focus/scroll setup ' + attempt, fact.closeFocused && fact.scrollLocked, fact);
        await page.waitForSelector('.ktk-addon-info-modal', { hidden: true, timeout: 3000 });
        await page.waitForFunction(expected => document.activeElement?.getAttribute('aria-label') === 'More information about Cocktails' && document.body.style.overflow === expected, { timeout: 3000 }, overflow);
        row.immediate.push(fact);
        await page.evaluate(() => { window.__dialogCommits = []; });
      }
      await page.evaluate(() => { window.__probeImmediateEscape = false; });
      for (const how of ['escape', 'button', 'backdrop']) {
        const overflow = await page.evaluate(() => document.body.style.overflow);
        await page.focus(trigger);
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Close add-on information' && document.body.style.overflow === 'hidden', { timeout: 3000 });
        check(key + ' dialog ready for native keyboard ' + how, !!await page.$('.ktk-addon-info-modal'));
        if (mode === 'after' && how === 'button') {
          await page.$$eval('.ktk-addon-info-modal img', nodes => Promise.all(nodes.map(node => node.decode())));
          check(key + ' original dialog image decoded', await page.$$eval('.ktk-addon-info-modal img', nodes => nodes.length === 1 && nodes.every(node => node.complete && node.naturalWidth > 0)));
          await page.screenshot({ path: join(output, key + '-dialog.png'), fullPage: false });
        }
        if (how === 'escape') await page.keyboard.press('Escape');
        if (how === 'button') { await page.focus(close); await page.keyboard.press('Enter'); }
        if (how === 'backdrop') await page.mouse.click(1, 1);
        await page.waitForSelector('.ktk-addon-info-modal', { hidden: true, timeout: 3000 });
        await page.waitForFunction(expected => document.activeElement?.getAttribute('aria-label') === 'More information about Cocktails' && document.body.style.overflow === expected, { timeout: 3000 }, overflow);
        row.native.push(how);
      }
      check(key + ' no application error', row.errors.length === 0, row.errors);
      report.rows.push(row);
    } catch (error) {
      report.errors.push({ key, error: String(error), row });
    } finally { await context.close(); }
  }
} finally {
  await browser.close();
  report.passed = report.rows.length === 4 && report.errors.length === 0;
  await writeFile(join(output, 'REPORT.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ passed: report.passed, views: report.rows.length, checks: report.checks.length, errors: report.errors.map(({ key, error }) => ({ key, error })) }));
  if (!report.passed) process.exitCode = 1;
}
