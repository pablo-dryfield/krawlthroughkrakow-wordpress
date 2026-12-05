import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, writeFile, mkdtemp, rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {loadActivityBookingEditorial, reviseActivityBookingEditorial, reviseActivityBookingFeatures, buildActivityBookingStyles} from '../activity-booking-editorial.mjs';

test('two activity drafts bind original source,19 topics and11 photo slots', async () => {
  const rows = await loadActivityBookingEditorial(); assert.equal(rows.length, 2);
  for (const [i, r] of rows.entries()) {
    assert.equal(createHash('sha256').update(r.sourceHtml).digest('hex'), r.sourceSha256); assert.equal(r.version, '2026-11-15.activity-booking-1');
    assert.equal((r.markup.match(/<h[23] /g) || []).length, [12, 7][i]); assert.equal((r.markup.match(/data-ktk-activity-photo=/g) || []).length, [6, 5][i]);
    assert.equal((r.markup.match(/data-ktk-activity-contents/g) || []).length, 1); assert.doesNotMatch(r.markup, /[{}]|<(?:img|script|style|iframe|form)\b/);
  }
});

test('escape choices distinguish horror, variable formats and separately booked KTK tickets', async () => {
  const [r] = await loadActivityBookingEditorial();
  for (const text of ['horror attraction', 'different', 'current', 'separate arrangement', 'https://gamescape.pl/', 'https://en.exitroom.pl/', 'store2/pub-crawl-28/#book']) assert.ok(r.markup.includes(text) || text === 'different' && r.markup.includes('differing'));
  assert.doesNotMatch(r.markup, /gclid|utm_|gbraid|wbraid|\$20|\$30|Nazi|guaranteed|top-rated/);
  assert.match(r.markup, /We have not confirmed the old Exit Games Bunker description/);
});

test('shooting guide uses only owned links without identifying fulfilment or inventing inclusions', async () => {
  const [, r] = await loadActivityBookingEditorial();
  assert.equal((r.markup.match(/store2\/shooting-range-34\/#book/g) || []).length, 2);
  assert.match(r.markup, /not a firearms lesson/); assert.match(r.markup, /confirmed individually in each quote/); assert.match(r.markup, /do not infer eligibility for a minor/);
  assert.doesNotMatch(r.markup, /https?:|Shooting Academy|Strzelnica|Strelnica|70 different|two to three|hotel pickup and drop-off services|point a firearm|John Wick/);
});

test('two group follow-ups point directly to product34 without naming a shooting operator', async () => {
  for (const file of ['group-organiser-choices', 'group-stag-choices']) {
    const s = await readFile(new URL('../content/' + file + '.html', import.meta.url), 'utf8');
    assert.equal((s.match(/store2\/shooting-range-34\/#book/g) || []).length, 1); assert.doesNotMatch(s, /shootingcracow|Cracow Shooting Academy/);
  }
});

test('catalog expansion preserves every prior42 identity and160 summary binding', async () => {
  const full = JSON.parse(await readFile(new URL('../reviewed-article-presentation.json', import.meta.url), 'utf8')), later = ['post-welcome-to-alcohol','post-krawl-through-krakow-winter-newsletter','post-life-professional-drunk','post-hen-do-ideas-abroad','post-best-pub-crawls-in-europe','post-budapest-or-krakow-nightlife','post-krakow-hen-party-reviews','post-the-ultimate-guide-to-the-best-bars-and-clubs-in-krakow','post-best-hotels-in-krakow-2019-2020','post-spa-hotels-krakow'], d = {...full, articles: full.articles.filter(a => !later.includes(a.key)), containers: full.containers.map(c => ({...c, cardKeys: c.cardKeys.filter(k => !later.includes(k))}))}, keys = ['post-escape-rooms-for-a-stag-do-in-krakow', 'post-krakow-shooting-range'];
  const old = {...d, articles: d.articles.filter(a => !keys.includes(a.key)), containers: d.containers.map(c => ({...c, cardKeys: c.cardKeys.filter(k => !keys.includes(k))}))};
  assert.equal(old.articles.length, 42); assert.equal(old.containers.reduce((n, c) => n + c.cardKeys.length, 0), 160); assert.equal(createHash('sha256').update(JSON.stringify(old)).digest('hex'), 'a77f172b79dc3da799e6ab031888d16aa170e82572e5e7a9142601754424f90e');
  assert.equal(d.articles.length, 44); assert.equal(d.containers.reduce((n, c) => n + c.cardKeys.length, 0), 166); assert.equal(d.containers.filter(c => c.cardKeys.some(k => keys.includes(k))).length, 5);
});

test('unrelated, inherited, held and active-competition keys return before DOM access', () => {
  for (const key of ['unknown', 'constructor', '__proto__', 'toString', 'post-hostel-hangover-cure', 'post-welcome-to-alcohol']) {
    assert.deepEqual(reviseActivityBookingEditorial({key}), []); assert.deepEqual(reviseActivityBookingFeatures({key}), []);
  }
});

test('missing or stale activity identity rejects before DOM access', async () => {
  for (const r of await loadActivityBookingEditorial()) for (const revision of [null, {...r, key: 'unknown'}, {...r, version: 'other'}, {...r, sourceSha256: '0'.repeat(64)}, {...r, reviewedOn: '2027-01-01'}]) {
    assert.throws(() => reviseActivityBookingEditorial({key: r.key, revision}), /identity/); assert.throws(() => reviseActivityBookingFeatures({key: r.key, revision}), /identity/);
  }
});

test('activity lookup and runtime outside the reviewed enquiry and ad-attribution additions remain exact', async () => {
  let current = await readFile('staging/wp-content/mu-plugins/ktk-code-pages-assets/runtime.js', 'utf8');
  const suffixReader = `  // Google appends the suffix after the original URL: last usable value wins.
  const incomingValue = (params, key) => params.getAll(key).map(value => value.trim()).filter(value => value && !/[{}]/.test(value)).at(-1) || '';
`;
  assert.equal(current.split(suffixReader).length, 2, 'Only the exact reviewed suffix reader is normalized');
  assert.equal(current.split('incomingValue(query, key)').length, 4, 'All three existing capture reads use the reviewed reader');
  current = current.replace(suffixReader, '').replaceAll('incomingValue(query, key)', 'query.get(key)');
  assert.equal(current.split("'shooting-range-34': 34").length, 2);
  const start="  document.querySelectorAll('form[data-ktk-form]')", end='/* BEGIN shared event promotion runtime */';
  assert.equal(current.split(start).length,2); assert.equal(current.split(end).length,2);
  const attributionAddition = `  const newAttribution = keys.some(key => query.get(key)?.trim());
  if (newAttribution) {
    try {
      localStorage.removeItem('ktk-storefront-attribution-v1');
      keys.forEach(key => { if (!query.get(key)?.trim()) localStorage.removeItem(\`trk_\${key}\`); });
    } catch (_) { /* Current landing values remain usable without storage. */ }
  }
`;
  assert.equal(current.split(attributionAddition).length, 2, 'Only the exact reviewed attribution addition is normalized');
  assert.equal(current.split("'utm_content', 'ad_id', 'gclid'").length, 2, 'The dedicated ad-ID key remains present');
  const priorPrefix = current.split(start)[0]
    .replace(attributionAddition, '')
    .replace("'utm_content', 'ad_id', 'gclid'", "'utm_content', 'gclid'")
    .replace(", 'shooting-range-34': 34", '');
  assert.equal(createHash('sha256').update(priorPrefix).digest('hex'), 'd2472796a919457d010cd6782a371ab4abe083f2482eec07be065696852d776a');
  assert.equal(createHash('sha256').update(end+current.split(end)[1]).digest('hex'), '74ecc4b642a84d4f601c3f8c56555d368f93aebacf7ea4f39c411eb11fdc90fd');
});

test('activity CSS is bounded, additive, idempotent and rejects drift', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'ktk-activity-booking-css-'));
  try {
    const f = path.join(dir, 'runtime.css'), old = 'unchanged\n/* BEGIN Group choice guides */\nrest\n'; await writeFile(f, old); await buildActivityBookingStyles(f); const css = await readFile(f, 'utf8');
    assert.equal(css.replace(/\/\* BEGIN Activity booking guides \*\/[\s\S]*?\/\* END Activity booking guides \*\/\n\n/, ''), old); assert.match(css, /font-size: 16px; line-height: 1\.65/); assert.match(css, /outline: 2px solid currentColor/); assert.equal((css.match(/padding-right: 24px/g) || []).length, 1);
    await buildActivityBookingStyles(f); assert.equal(await readFile(f, 'utf8'), css);
    for (const corrupt of [css.replace('16px', '99px'), css + css, old.replace('Group choice guides', 'Other')]) {await writeFile(f, corrupt); await assert.rejects(() => buildActivityBookingStyles(f)); assert.equal(await readFile(f, 'utf8'), corrupt);}
  } finally {assert.ok(path.resolve(dir).startsWith(path.resolve(tmpdir()) + path.sep + 'ktk-activity-booking-css-')); await rm(dir, {recursive: true, force: true});}
});
