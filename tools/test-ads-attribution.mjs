import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { chromium } = require(path.join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const output = process.argv[2];
if (!output) throw new Error('Provide a private evidence output path.');
const scripts = ['ktk-site-integrations-assets/site.js', 'ktk-code-pages-assets/runtime.js', 'ktk-homepage-assets/parity.js', 'ktk-homepage-assets/site.js'];
const server = createServer((_req, res) => { res.setHeader('Content-Type', 'text/html'); res.end('<!doctype html><html><body><div class="hero"></div><footer id="footer"></footer><a id="book" href="/store2/pub-crawl-28/">Book now</a></body></html>'); });
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const report = { checks: [], errors: [], realMutations: 0 };
try {
  for (const script of scripts) {
    const source = await readFile(path.join('staging/wp-content/mu-plugins', script), 'utf8');
    const context = await browser.newContext();
    const page = await context.newPage();
    page.on('pageerror', error => report.errors.push(`${script}: ${error.message}`));
    await context.route('**/*', route => route.request().url().startsWith(base) && route.request().method() === 'GET' ? route.continue() : route.abort());
    await page.addInitScript(() => { window.KTK_ANALYTICS_CONSENT = false; });
    const values = { utm_source: 'Google Ads', utm_medium: 'Paid Search', utm_campaign: 'New campaign', utm_term: 'pub crawl krakow', utm_content: 'book', ad_id: '9876543210123456789' };
    const duplicate = new URLSearchParams({ utm_source: 'OldSource', utm_campaign: 'OldCampaign', utm_medium: 'Original' });
    for (const [key, value] of Object.entries(values)) duplicate.append(key, value);
    duplicate.append('utm_campaign', ''); duplicate.append('utm_term', '{keyword}');
    await page.goto(`${base}/new-years-eve/?${duplicate}`);
    await page.evaluate(() => {
      localStorage.setItem('trk_utm_term', 'old keyword');
      localStorage.setItem('trk_ad_id', '123');
      localStorage.setItem('ktk-storefront-attribution-v1', JSON.stringify({ utm_term: 'stale structured keyword' }));
    });
    await page.addScriptTag({ content: source });
    const landing = new URL(await page.locator('#book').getAttribute('href'));
    for (const [key, value] of Object.entries(values)) assert.equal(landing.searchParams.get(key), value, `${script} forwards ${key}`);
    report.checks.push(`${script}: landing values and string ad ID reach booking links`);
    await page.goto(`${base}/next`);
    await page.addScriptTag({ content: source });
    const next = new URL(await page.locator('#book').getAttribute('href'));
    for (const [key, value] of Object.entries(values)) assert.equal(next.searchParams.get(key), value);
    report.checks.push(`${script}: navigation preserves attribution`);
    await page.goto(`${base}/new-years-eve/?utm_source=NewSource&utm_campaign=Second`);
    await page.addScriptTag({ content: source });
    const second = new URL(await page.locator('#book').getAttribute('href'));
    assert.equal(second.searchParams.get('utm_source'), 'NewSource');
    assert.equal(second.searchParams.get('utm_campaign'), 'Second');
    for (const key of ['utm_term', 'utm_content', 'ad_id']) assert.equal(second.searchParams.has(key), false, `${script} must not inherit ${key}`);
    assert.equal(await page.evaluate(() => localStorage.getItem('ktk-storefront-attribution-v1')), null);
    report.checks.push(`${script}: a new campaign clears stale keyword, content and ad ID`);
    await page.evaluate(() => document.addEventListener('click', event => event.preventDefault()));
    await page.locator('#book').click();
    assert.equal(await page.evaluate(() => (window.dataLayer || []).filter(event => event.event?.includes('booking')).length), 0);
    report.checks.push(`${script}: analytics consent remains required`);
    await context.close();
  }
  assert.deepEqual(report.errors, []);
} catch (error) { report.failure = error.message; throw error; }
finally { await mkdir(path.dirname(output), { recursive: true }); await writeFile(output, JSON.stringify(report, null, 2)); await browser.close(); await new Promise(resolve => server.close(resolve)); }
console.log(JSON.stringify(report));
