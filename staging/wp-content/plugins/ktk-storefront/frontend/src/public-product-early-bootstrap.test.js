import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const config = {path:'pub-crawl-28',baseUrl:'https://krawlthroughkrakow.com/staging/store2',
  siteUrl:'https://krawlthroughkrakow.com/staging/',restUrl:'https://krawlthroughkrakow.com/staging/wp-json/ktk-storefront/v1',
  publicProductReadUrl:'https://krawlthroughkrakow.com/staging/store2/pub-crawl-28/data.json'};
const source = (await readFile(new URL('../../assets/public-product-early.js', import.meta.url), 'utf8'))
  .replace('__KTK_PUBLIC_READ_CONFIG__', JSON.stringify(config));

for (const kind of ['public','missing-fetch','missing-controller','missing-timer','missing-clock','unavailable-cookie','foreign-origin']) {
  test('Actual generated bootstrap: ' + kind, async () => {
    const calls = [];
    const location = {origin:'https://krawlthroughkrakow.com',pathname:'/staging/store2/pub-crawl-28/'};
    const document = {cookie:''};
    const window = {AbortController,fetch:async (url, options) => {
      calls.push({url,options});
      return new Response(JSON.stringify({product:{id:28,slug:'pub-crawl-28'}}), {headers:{
        'Content-Type':'application/json','X-KTK-Public-Read-Generated':'1796475600',
        'X-KTK-Public-Read-Expires':'1796475780',Age:'0'}});
    },setTimeout(){assert.equal(this, window);return 1},clearTimeout(){assert.equal(this, window)}};
    const performance = {now:()=>0};
    if (kind === 'missing-fetch') delete window.fetch;
    if (kind === 'missing-controller') delete window.AbortController;
    if (kind === 'missing-timer') delete window.setTimeout;
    if (kind === 'missing-clock') delete performance.now;
    if (kind === 'foreign-origin') location.origin = 'https://foreign.test';
    if (kind === 'unavailable-cookie') Object.defineProperty(document, 'cookie', {get(){throw Error('Cookie jar unavailable')}});
    assert.doesNotThrow(() => vm.runInNewContext(source, {window,location,document,performance,TextDecoder}));
    const entry = window.__KTK_INITIAL_PUBLIC_PRODUCT_READ_V1__;
    if (kind === 'public') {
      assert.equal(calls.length, 1); assert.equal(calls[0].url, config.publicProductReadUrl);
      assert.equal((await entry.promise).usable, true);
    } else { assert.equal(calls.length, 0); assert.equal(entry, undefined); }
  });
}
