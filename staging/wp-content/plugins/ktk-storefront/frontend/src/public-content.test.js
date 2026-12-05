import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { getProductContent } from './product-content.js';
import { completePublicContentHandoff, followPublicLink, publicStorefrontHref, readInitialCatalog, prepareCatalogHydration, resolveCatalogRefresh } from './public-content.js';

const seedProduct = () => ({ id: 28, slug: 'pub-crawl-28', name: 'Pub Crawl', price: { amount: 120, currency: 'PLN' } });

test('fresh catalogue equality retains state only when every ordered JSON field is unchanged', () => {
  const current = { loading: false, products: [seedProduct(), { ...seedProduct(), id: 32 }], error: '' };
  assert.equal(resolveCatalogRefresh(current, structuredClone(current.products)), current);
  for (const change of [
    products => { products[0].price.amount = 121; },
    products => { products[0].name = 'Updated crawl'; },
    products => { products[0].images = [{ url: '/new-photo.webp' }]; },
    products => { products[0].metadata = { futureField: ['fresh'] }; },
    products => products.reverse(),
    products => products.pop(),
  ]) {
    const products = structuredClone(current.products);
    change(products);
    assert.deepEqual(resolveCatalogRefresh(current, products), { loading: false, products, error: '' });
    assert.notEqual(resolveCatalogRefresh(current, products), current);
  }
});

test('catalogue refresh still completes loading, clears errors and replaces unknown data', () => {
  const products = [seedProduct()];
  for (const current of [
    { loading: true, products, error: '' },
    { loading: false, products, error: 'Network failed' },
    { loading: false, products: null, error: '' },
  ]) assert.deepEqual(resolveCatalogRefresh(current, products), { loading: false, products, error: '' });
  const circular = []; circular.push(circular);
  const current = { loading: false, products: circular, error: '' };
  assert.notEqual(resolveCatalogRefresh(current, circular), current, 'comparison failure takes replacement path');
});
function catalogFixture(overrides = {}) {
  const data = { version: 1, baseUrl: 'https://krawlthroughkrakow.com/staging/store2/', products: [seedProduct()], ...overrides };
  let publicPresent = true;
  const element = { textContent: JSON.stringify(data), getAttribute: () => 'application/json' };
  return {
    data, element, location: { href: data.baseUrl }, config: { baseUrl: data.baseUrl, path: '' },
    doc: { getElementById: id => id === 'ktk-storefront-public-content' ? publicPresent && {} : id === 'ktk-storefront-catalog-bootstrap' ? element : null },
    removePublic: () => { publicPresent = false; },
  };
}
const readFixture = f => readInitialCatalog(f.doc, f.location, f.config);

test('only the initial route-bound public catalogue can seed its existing exact product data', () => {
  const f = catalogFixture();
  assert.deepEqual(readFixture(f), f.data.products);
  assert.equal(f.element.textContent, JSON.stringify(f.data));
  f.removePublic();
  assert.equal(readFixture(f), null, 'SPA return after public handoff never reuses the initial snapshot');
});

test('hydratable catalogue data is available only before the initial handoff', () => {
  const f = catalogFixture(); f.removePublic();
  let marker = '1';
  const root = {getAttribute: () => marker, removeAttribute: () => {marker = null;}};
  const lookup = f.doc.getElementById;
  f.doc.getElementById = id => id === 'ktk-storefront-root' ? root : lookup(id);
  assert.deepEqual(readFixture(f), f.data.products);
  completePublicContentHandoff(f.doc);
  assert.equal(marker, null);
  assert.equal(readFixture(f), null, 'Returning through the SPA fetches current catalogue data');
  marker = '0'; assert.equal(readFixture(f), null);
  marker = '1'; f.location.href += '?utm_source=test';
  assert.equal(readFixture(f), null, 'A cached clean document never seeds a query route');
});

test('only inserted newline formatting is removed; public text and preformatted content survive', () => {
  const make = (data, children = 1, preserved = false) => ({data, parentElement:{children:{length:children},closest:()=>preserved},remove(){this.removed=true;}});
  const nodes = [make('\n'),make(' \r\n '),make(' '),make('Guest\nname'),make('\n',0),make('\n',1,true)];
  let index = 0;
  const images = [0,1].map(() => ({attrs:{src:'https://example.test/unchanged.jpg',fetchpriority:'high'},setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];}}));
  const root={getAttribute:()=> '1',ownerDocument:{createTreeWalker:()=>({nextNode(){return index<nodes.length?!!(this.currentNode=nodes[index++]):false;}})},querySelectorAll:()=>images};
  prepareCatalogHydration(root);
  assert.deepEqual(nodes.map(n=>!!n.removed),[true,true,false,false,false,false]);
  assert.deepEqual(images.map(i=>i.attrs),[{src:'https://example.test/unchanged.jpg',loading:'eager',fetchpriority:'high'},{src:'https://example.test/unchanged.jpg',loading:'lazy'}]);
  assert.doesNotThrow(()=>prepareCatalogHydration({getAttribute:()=>null}));
});

test('production, legacy/query/hash, product and foreign routes keep the existing fetch path', () => {
  for (const href of ['https://krawlthroughkrakow.com/store2/', 'https://other.test/staging/store2/', 'https://krawlthroughkrakow.com/staging/store2/pub-crawl-28/', 'https://krawlthroughkrakow.com/staging/store2/?shared=test', 'https://krawlthroughkrakow.com/staging/store2/?utm_source=test', 'https://krawlthroughkrakow.com/staging/store2/#/cart']) {
    const f = catalogFixture(); f.location.href = href; assert.equal(readFixture(f), null, href);
  }
  const product = catalogFixture(); product.config.path = 'pub-crawl-28'; assert.equal(readFixture(product), null);
});

test('missing, corrupt, unversioned, excessive or changed catalogue identity fails to the native fetch', () => {
  for (const data of [{version: 2}, {products: []}, {products: Array(201).fill(seedProduct())}, {baseUrl: 'https://other.test/staging/store2/'}]) {
    const f = catalogFixture(data); f.location.href = 'https://krawlthroughkrakow.com/staging/store2/'; f.config.baseUrl = f.location.href; assert.equal(readFixture(f), null);
  }
  for (const text of ['<script>', 'null', '{}', 'x'.repeat(1048577)]) { const f = catalogFixture(); f.element.textContent = text; assert.equal(readFixture(f), null); }
  for (const change of [{id: 0}, {id: '28'}, {slug: 'checkout/success'}, {name: ''}, {price: {amount: -1, currency: 'PLN'}}, {price: {amount: '120', currency: 'PLN'}}, {price: {amount: 120, currency: 'invalid'}}]) {
    const f = catalogFixture({products: [{...seedProduct(), ...change}]}); assert.equal(readFixture(f), null);
  }
  for (const other of [{...seedProduct(), slug: 'second-29'}, {...seedProduct(), id: 29}]) { const f = catalogFixture({products: [seedProduct(), other]}); assert.equal(readFixture(f), null); }
  assert.equal(readInitialCatalog({getElementById: () => null}, {}, {}), null);
});

test('native product hrefs are clean, environment-aware and contain no test attribution', () => {
  assert.equal(publicStorefrontHref('/staging/store2/', 'pub-crawl-28'), '/staging/store2/pub-crawl-28/');
  assert.equal(publicStorefrontHref('https://krawlthroughkrakow.com/store2', ''), 'https://krawlthroughkrakow.com/store2/');
  assert.equal(publicStorefrontHref('/', 'pub-crawl-28'), '/pub-crawl-28/');
});

test('only ordinary primary activation uses SPA navigation', () => {
  for (const override of [{}, {ctrlKey:true}, {metaKey:true}, {shiftKey:true}, {altKey:true}, {button:1}, {defaultPrevented:true}]) {
    let prevented=0, navigated=0;
    followPublicLink({button:0,preventDefault(){prevented++;},...override},()=>navigated++,'pub-crawl-28');
    assert.equal(navigated,Object.keys(override).length ? 0 : 1);
    assert.equal(prevented,navigated);
  }
});

test('handoff reveals the ready app and removes the public copy exactly once', () => {
  const root={hidden:true}; let removed=0;
  const doc={getElementById(id){return id==='ktk-storefront-root'?root:removed?null:{remove(){removed++;}};}};
  completePublicContentHandoff(doc); completePublicContentHandoff(doc);
  assert.equal(root.hidden,false); assert.equal(removed,1);
  assert.doesNotThrow(()=>completePublicContentHandoff({getElementById(){return null;}}));
});

test('PHP and client resolve the same public fields, including mapped fallback and precedence', () => {
  const products=[
    {slug:'empty',config:[]},
    {slug:'bubble-football-43',config:[]},
    {slug:'bubble-football-43',summary:'Root summary',images:[{url:'https://example.com/a.jpg'},'https://example.com/b.jpg'],imageUrl:'https://example.com/a.jpg',config:{content:{summary:'Configured summary',description:'Actual description',highlights:['First','Second'],importantInformation:['ID','ID',''],meetingPoint:{name:' TBA ',instructions:' Await confirmation '}}}},
    {slug:'custom',productType:{name:'Activities'},summary:'Root summary',description:'Root description',highlights:['Root inclusion'],config:{content:{summary:'',description:'',highlights:[]}}},
  ];
  const fixture=fileURLToPath(new URL('../../../../../../tools/tests/storefront-public-fixture.php',import.meta.url));
  const php=JSON.parse(execFileSync('php',[fixture],{input:JSON.stringify({action:'resolve',products}),encoding:'utf8'}));
  assert.deepEqual(php,products.map(getProductContent));
});
