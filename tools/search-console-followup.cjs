'use strict';

// Read-only collector. Authentication is injected by the operator's private runner.
// No credentials, account changes, indexing requests or form submissions belong here.
const fs = require('node:fs');
const path = require('node:path');
const PROPERTY = 'https://krawlthroughkrakow.com/';
const MAPS = ['sitemap-ktk.xml', 'sitemap-ktk-content.xml', 'sitemap-ktk-storefront.xml'];
const ROUTES = ['/', '/pub-crawl-jobs/', '/store2/pub-crawl-28/', '/store2/nye-pub-crawl-32/', '/home/', '/apply/'];
const ENDPOINT = 'https://www.googleapis.com/webmasters/v3/sites/' + encodeURIComponent(PROPERTY);
const INSPECT = 'https://searchconsole.googleapis.com/v1/urlInspection/index:inspect';

function pacificDate(now) {
  const parts = new Intl.DateTimeFormat('en-CA', {timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit'}).formatToParts(now);
  return ['year', 'month', 'day'].map(k => parts.find(p => p.type === k).value).join('-');
}
function day(value, offset) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || new Date(value + 'T12:00:00Z').toISOString().slice(0, 10) !== value) throw Error('Invalid reporting date');
  const d = new Date(value + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + offset); return d.toISOString().slice(0, 10);
}
function analyticsBody(startDate, endDate, dates = false) {
  day(startDate, 0); day(endDate, 0);
  if (startDate > endDate) throw Error('Reversed reporting dates');
  return {startDate, endDate, type: 'web', dataState: 'final', aggregationType: 'byProperty', rowLimit: dates ? 100 : 1, ...(dates ? {dimensions: ['date']} : {})};
}
function request(operation, data) {
  if (operation === 'sitemaps' && data === undefined) return {method: 'GET', url: ENDPOINT + '/sitemaps'};
  if (operation === 'children' && data === undefined) return {method: 'GET', url: ENDPOINT + '/sitemaps?sitemapIndex=' + encodeURIComponent(PROPERTY + MAPS[0])};
  if (operation === 'inspect' && ROUTES.includes(data)) return {method: 'POST', url: INSPECT, data: {inspectionUrl: new URL(data, PROPERTY).href, siteUrl: PROPERTY, languageCode: 'en-US'}};
  if (operation === 'analytics' && data && JSON.stringify(data) === JSON.stringify(analyticsBody(data.startDate, data.endDate, data.dimensions?.[0] === 'date'))) return {method: 'POST', url: ENDPOINT + '/searchAnalytics/query', data};
  throw Error('Operation outside read-only allowlist');
}
function canonical(value) {
  if (!value) return null;
  try {const u = new URL(value); return ['http:', 'https:'].includes(u.protocol) && !u.username && !u.password ? u.origin + u.pathname : null;} catch {return null;}
}
function inspection(data) {
  const r = data.inspectionResult?.indexStatusResult || {};
  return Object.fromEntries(['verdict', 'coverageState', 'robotsTxtState', 'indexingState', 'lastCrawlTime', 'pageFetchState'].map(k => [k, r[k] ?? null]).concat([['googleCanonical', canonical(r.googleCanonical)], ['userCanonical', canonical(r.userCanonical)]]));
}
function sitemaps(data) {
  return (data.sitemap || []).map(s => ({path: canonical(s.path), lastSubmitted: s.lastSubmitted ?? null, lastDownloaded: s.lastDownloaded ?? null, isPending: s.isPending ?? null, errors: s.errors ?? null, warnings: s.warnings ?? null, contents: (s.contents || []).map(c => ({type: c.type, submitted: c.submitted ?? null}))}));
}
function metrics(data) {
  if (!data.rows?.length) return {available: false, reason: 'Google returned no aggregate row'};
  if (data.rows.length !== 1 || data.rows[0].keys?.length) throw Error('Expected independent ungrouped aggregate');
  return {available: true, ...Object.fromEntries(['clicks', 'impressions', 'ctr', 'position'].map(k => {
    const value = data.rows[0][k]; if (!Number.isFinite(value) || value < 0) throw Error('Invalid aggregate'); return [k, value];
  }))};
}
function publicUrl(route) {
  if (![...MAPS.map(m => '/' + m), '/home/', '/apply/', '/', '/pub-crawl-jobs/'].includes(route)) throw Error('Public route outside allowlist');
  return new URL(route, PROPERTY).href;
}
async function publicHead(route) {
  const r = await fetch(publicUrl(route), {method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(20000), headers: {'User-Agent': 'Mozilla/5.0 KTK read-only Search Console follow-up'}});
  return {status: r.status, contentType: r.headers.get('content-type'), location: canonical(r.headers.get('location'))};
}
async function collect({googleRequest, head = publicHead, now = new Date(), scheduledFor = null}) {
  const call = async (op, data) => (await googleRequest(request(op, data))).data;
  const report = {capturedAt: now.toISOString(), scheduledFor, property: PROPERTY, reportingTimezone: 'America/Los_Angeles', accountWrites: 0, limits: ['API does not expose account-wide Pages totals, Manual Actions, Security issues, Host status or field Core Web Vitals.', 'Search performance is observational; seasonality, recrawling and reporting lag prevent attributing changes to one release.', 'Latest returned final date may omit newer days with zero data.']};
  report.sitemaps = sitemaps(await call('sitemaps'));
  report.children = sitemaps(await call('children'));
  report.inspections = {};
  for (const route of ROUTES) report.inspections[route] = inspection(await call('inspect', route));
  const today = pacificDate(now);
  const probe = await call('analytics', analyticsBody(day(today, -44), today, true));
  const dates = (probe.rows || []).map(r => r.keys?.[0]).filter(v => /^\d{4}-\d{2}-\d{2}$/.test(v) && v >= day(today, -44) && v <= today).sort();
  report.latestReturnedFinalDate = dates.at(-1) || null;
  report.performance = null;
  if (report.latestReturnedFinalDate) {
    const end = report.latestReturnedFinalDate;
    const current = {startDate: day(end, -27), endDate: end};
    const previous = {startDate: day(end, -55), endDate: day(end, -28)};
    current.metrics = metrics(await call('analytics', analyticsBody(current.startDate, current.endDate)));
    previous.metrics = metrics(await call('analytics', analyticsBody(previous.startDate, previous.endDate)));
    report.performance = {current, previous, afterDeliveryDataAvailable: end >= '2026-12-03', interpretation: 'Rolling periods include pre-release data; this is not a controlled before/after experiment.'};
  }
  report.http = {};
  for (const route of [...MAPS.map(m => '/' + m), '/home/', '/apply/', '/', '/pub-crawl-jobs/']) report.http[route] = await head(route);
  report.configurationChecksPass = MAPS.every(m => report.http['/' + m].status === 200 && /(?:application|text)\/xml/i.test(report.http['/' + m].contentType || '')) && ['/home/', '/apply/'].every((r, i) => report.http[r].status === 301 && report.http[r].location === PROPERTY + (i ? 'pub-crawl-jobs/' : '')) && ['/', '/pub-crawl-jobs/'].every(r => report.http[r].status === 200) && [PROPERTY + MAPS[0], PROPERTY + MAPS[1], PROPERTY + MAPS[2]].every(p => [...report.sitemaps, ...report.children].some(s => s.path === p && s.isPending === false && String(s.errors) === '0' && String(s.warnings) === '0'));
  return report;
}
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
function html(report, baseline = null) {
  const p = report.performance;
  const rows = Object.entries(report.inspections).map(([route, r]) => `<tr><td>${escape(route)}</td><td>${escape(r.coverageState ?? 'No data')}</td><td>${escape(r.lastCrawlTime ?? 'No data')}</td><td>${escape(r.googleCanonical ?? 'No data')}</td></tr>`).join('');
  const stat = v => !v?.available ? 'No data' : `${v.clicks} clicks; ${v.impressions} impressions; ${(v.ctr * 100).toFixed(2)}% CTR; position ${v.position.toFixed(2)}`;
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>KTK Search Console follow-up</title><style>body{font:17px/1.6 system-ui;max-width:1100px;margin:32px auto;padding:0 20px;color:#222}table{border-collapse:collapse;width:100%;font-size:14px}td,th{padding:10px;border:1px solid #ccc;text-align:left;overflow-wrap:anywhere}pre{white-space:pre-wrap;overflow-wrap:anywhere}.table{overflow:auto}h1{color:#b00060}</style><h1>KTK Search Console follow-up</h1><p>Actual capture: ${escape(report.capturedAt)}. Scheduled for: ${escape(report.scheduledFor || 'Baseline capture')}.</p><p>Configuration checks: ${report.configurationChecksPass ? 'PASS' : 'REVIEW REQUIRED'}. No account or website writes.</p><h2>Search performance</h2><p>Latest returned final date: ${escape(report.latestReturnedFinalDate || 'No data')} (Pacific reporting dates).</p>${p ? `<p>${escape(p.current.startDate)}–${escape(p.current.endDate)}: ${escape(stat(p.current.metrics))}</p><p>Previous period ${escape(p.previous.startDate)}–${escape(p.previous.endDate)}: ${escape(stat(p.previous.metrics))}</p><p>${escape(p.interpretation)}</p>` : '<p>No final data returned.</p>'}${baseline ? `<p>Baseline captured ${escape(baseline.capturedAt)}: ${escape(stat(baseline.performance?.current.metrics))}. Its reporting period ends ${escape(baseline.latestReturnedFinalDate)}. Compare periods and lag before drawing conclusions.</p>` : ''}<h2>Google URL inspections</h2><div class="table"><table><tr><th>Route</th><th>Google coverage</th><th>Last crawl</th><th>Google canonical</th></tr>${rows}</table></div><h2>Limits</h2><ul>${report.limits.map(l => `<li>${escape(l)}</li>`).join('')}</ul><details><summary>Sanitized technical evidence</summary><pre>${escape(JSON.stringify(report, null, 2))}</pre></details></html>`;
}
function save(report, directory, baseline = null) {
  fs.mkdirSync(directory, {recursive: true});
  const stem = 'gsc-' + report.capturedAt.replace(/[:.]/g, '-');
  const json = path.join(directory, stem + '.json'); const page = path.join(directory, stem + '.html');
  // Neither a repeated run nor a late scheduler run overwrites an earlier capture.
  fs.writeFileSync(json, JSON.stringify(report, null, 2) + '\n', {flag: 'wx'});
  fs.writeFileSync(page, html(report, baseline), {flag: 'wx'});
  return {json, html: page};
}
module.exports = {PROPERTY, MAPS, ROUTES, pacificDate, day, analyticsBody, request, canonical, inspection, metrics, publicUrl, collect, html, save};
