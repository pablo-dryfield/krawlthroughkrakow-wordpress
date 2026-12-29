import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {europeKey, guideCss, guideStyle} from '../europe-city-guide.mjs';

const base = new URL('../../staging/wp-content/mu-plugins/ktk-code-pages-assets/', import.meta.url);
const html = await readFile(new URL('content/' + europeKey + '.html', base), 'utf8');

test('Europe guide retains article identity, related destinations and deep links', () => {
  const title = html.match(/<h1[^>]*>(.*?)<\/h1>/g);
  assert.equal(title?.length, 1);
  assert.equal(title[0].replace(/<[^>]+>/g,''), 'Best Pub Crawls in Europe');
  assert.match(html, /datetime="2019-04-24"/);
  for (const route of ['author/dpbowman/', 'category/party-tips/', 'otherbarcrawls/', 'contact/', 'store2/pub-crawl-28/#book', 'about-us/how-to-join/']) {
    assert.ok(html.includes('href="__KTK_HOME_URL__' + route + '"'), route);
  }
  for (const id of ['comparison-contents', 'europe-choosing', 'europe-other-events', 'europe-more', 'europe-checklist']) {
    assert.ok(html.includes('id="' + id + '"'), id);
  }
});

test('each jump has one real destination, with a direct link to its own operator', () => {
  for (const [stop,url] of [
    ['krakow','__KTK_HOME_URL__store2/pub-crawl-28/#book'],
    ['barcelona','https://www.lospatosbarcelona.com/'],
    ['malta','https://pubcrawlmalta.com/']
  ]) {
    const id = 'europe-' + stop;
    assert.equal(html.split('href="#' + id + '"').length, 2);
    const parts = html.split('id="' + id + '"');
    assert.equal(parts.length, 2);
    const section = parts[1].split('</section>')[0];
    assert.ok(section.includes('href="' + url + '"'));
    if (stop === 'barcelona') assert.match(section,/Los Patos Pub Crawl[\s\S]*Social Night Out[\s\S]*Plaça Reial/);
  }
  assert.doesNotMatch(html, /NEXTROUND|Paceville Piazza|<script\b|<iframe\b/i);
});

test('page-specific styles and city art work without third-party requests', async () => {
  assert.ok(html.includes('href="__KTK_PAGE_ASSETS__' + guideStyle + '"'));
  assert.equal(await readFile(new URL(guideStyle, base), 'utf8'), guideCss);
  assert.doesNotMatch(guideCss, /@import|url\(/);
  const pictures = [...html.matchAll(/src="__KTK_PAGE_ASSETS__(media\/europe-[a-z]+\.svg)"/g)];
  assert.equal(pictures.length, 3);
  for (const [,file] of pictures) {
    const svg = await readFile(new URL(file,base),'utf8');
    assert.doesNotMatch(svg, /<script|<foreignObject|href="(?!#)/i);
  }
});

test('Los Patos has an in-page entry and a direct no-JS fallback, with no automatic embed', async () => {
  assert.equal(html.split('id="the-next-round"').length, 2);
  assert.ok(html.includes('href="#the-next-round"'));
  const section = html.split('id="the-next-round"')[1].split('</section>')[0];
  assert.ok(section.includes('href="__KTK_HOME_URL__city-partners/"'));
  assert.match(section, /<button [^>]+aria-haspopup="dialog"[^>]+hidden/);
  assert.match(section, /<dialog aria-labelledby="eu-directory-name">/);
  const script = await readFile(new URL('next-round.js', base), 'utf8');
  assert.match(script, /id="nr2" data-city="Krakow"/);
  assert.match(script, /data-service="next-round"/);
  assert.match(script, /setAttribute\('sandbox', 'allow-scripts allow-popups allow-popups-to-escape-sandbox'\)/);
  assert.doesNotMatch(script, /allow-same-origin|allow-top-navigation/);
});

test('City Partners opens the shared directory first with a compact non-embedded fallback', async () => {
  const page = await readFile(new URL('content/city-partners.html', base), 'utf8');
  assert.doesNotMatch(page, /cp-postcard|<iframe|europe-barcelona/);
  assert.match(page, /id="cp-map" hidden/);
  assert.match(page, /<h1>City <span>Partners<\/span><\/h1>/);
  assert.match(page, /NEXTROUND/);
  assert.ok(page.includes('href="https://www.lospatosbarcelona.com/city-partners/"'));
});

test('both directory views omit Paris and Portugal before passing city data to Los Patos', async () => {
  const script = await readFile(new URL('next-round.js', base), 'utf8');
  const csv = ['country,city,description', 'France," Paris ","A, B"', 'Portugal,Porto,paused',
    'Spain,Barcelona,"One\n""two"", three"', ' PORTUGAL ,Lisbon,live', 'Portugal,Faro,live',
    'France,Lyon,live', 'Paris,_text,setting', 'Poland,Krakow,pending'];
  let loaded, frame, resolve;
  const result = new Promise(done => { resolve = done; });
  const inline = {querySelector: () => frame, append: f => { frame = f; }};
  const section = {querySelector: selector => selector === '#cp-map' ? inline : selector === 'dialog' ? null : {addEventListener(){}}};
  const consent = {getPreferences: () => ({purposes:{3:true}}),onChange() {}};
  const doc = {currentScript:{hasAttribute:()=>false},getElementById:()=>section,
    createElement:()=>({setAttribute(){},addEventListener:(_,cb)=>{loaded=cb;},
      contentWindow:{postMessage:({cities})=>resolve(cities)}})};
  runInNewContext(script, {document:doc,window:{KTKConsent:consent,addEventListener(){}},
    AbortController,fetch:async()=>new Response(csv.join('\r\n'),{headers:{'Content-Type':'text/csv'}})});
  await loaded();
  assert.equal(await result, [csv[0],csv[3],csv[6],csv[7],csv[8]].join('\n'));
});
