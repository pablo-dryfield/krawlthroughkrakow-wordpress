import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, writeFile, mkdtemp, mkdir, copyFile, rm, symlink} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {dirname, resolve, join, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {productClientSource, inverseProductClient} from '../product-client-source.mjs';
import {inverseNyeTrackingSource} from '../prepared-upgrade-source-inverse.mjs';
import {inverseProductModuleRoot} from '../product-module-root-inverse.mjs';
import {runInNewContext} from 'node:vm';
import {publicProductContextAllowed} from '../../staging/wp-content/plugins/ktk-storefront/frontend/src/returning-browser-context.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const prefix = 'staging/wp-content/plugins/ktk-storefront/';
const plugin = join(root, prefix);
const sha = value => createHash('sha256').update(value).digest('hex');
const manifest = JSON.parse(await readFile(join(plugin, 'assets/product-client.json')));
const baseURL = 'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/assets/';
function execute(input = {}, directory = root) {
  return JSON.parse(execFileSync(process.env.PHP_BINARY || 'php',
    [join(directory, 'tools/tests/storefront-product-module-fixture.php')],
    {input: JSON.stringify(input), encoding: 'utf8'}));
}
function safe(result) {
  assert(result.inputsExact); assert.deepEqual(result.requests, []); assert.deepEqual(result.transients, []);
}
function classic(result) {
  safe(result); assert.equal(result.scripts[0][1], baseURL + 'storefront.js');
  assert.equal(result.scripts[0][3], manifest.classicSHA256.slice(0, 12));
  assert.equal(result.tag, result.originalTag); assert(!result.tag.includes('type="module"'));
}

test('campaign entry keeps the exact clean module/configuration and all original attribution inputs', () => {
  const clean=execute({core:true,combined:true}); safe(clean);
  for(const raw of ['utm_source=google&utm_medium=cpc&gclid=synthetic-fixture',
    'utm_term=pub+crawl&ad_id=123&utm_content=fixture', 'fbclid=synthetic-fixture']) {
    const get=Object.fromEntries(new URLSearchParams(raw));
    for(const method of ['GET','HEAD']) {
      const tracked=execute({core:true,combined:true,get,server:{REQUEST_METHOD:method,QUERY_STRING:raw,REQUEST_URI:'/staging/store2/pub-crawl-28/?'+raw}});
      safe(tracked);
      assert.deepEqual(tracked.scripts,clean.scripts);assert.deepEqual(tracked.styles,clean.styles);
      assert.deepEqual(tracked.inline,clean.inline);assert.equal(tracked.tag,clean.tag);
    }
  }
});

test('both complete source inverses retain the classic main, business callbacks and earlier PHP renderer', async () => {
  const source = await productClientSource(root);
  assert.equal(inverseProductClient(source.code, source.recipe), source.original);
  assert.equal(sha(source.original), '9ba7b4e8cb99c92463a940a4726b7ab6d2ce36d146265c65ce9612b266361747');
  // Five new call-site lines are the only changes to either complete storefront main.
  for (const [current, previous] of [
    [source.original, '2acb18b582012277a4008a1ac7a69f90ca312c362e3ecac962ce0db1b7815a62'],
    [source.code, '111f051299f7252260f6075ab3e2c877f26307c45eae451c3d37dfbce21f4e71'],
  ]) {
    const prior = inverseNyeTrackingSource(current);
    assert.equal(sha(prior), previous);
  }
  assert.equal(sha(await readFile(join(plugin, 'assets/storefront.js'))), manifest.classicSHA256);
  assert.equal(manifest.classicSHA256, 'ac8db9f1b397202c4be1318d5ab722575e25d1353dc45d6a955da09d6b9555da');
  const helper = sha(await readFile(join(plugin, 'includes/class-ktk-storefront-product-view.php')));
  const restored = await inverseProductModuleRoot(root,
    await readFile(join(plugin, 'includes/class-ktk-storefront.php'), 'utf8'), helper);
  assert(!restored.includes('product_module_asset'));
  assert(!restored.includes('product_module_script_tag'));
});

test('only recognized public contexts can defer an empty booking engine; every stored booking key and direct booking link stays eager', async () => {
  const {code}=await productClientSource(root),start=code.indexOf('function needsStoredBookingEngine()'),end=code.indexOf('\nfunction retainBookingFallback()',start);
  assert(start>0&&end>start);
  const keys=['CONTACT_STORAGE_KEY','CART_STORAGE_KEY','ONGOING_CART_STORAGE_KEY','CHECKOUT_CONFIRMATION_STORAGE_KEY','DISCOUNT_STORAGE_KEY'];
  function check({cookie='',query='',hash='',stored=null,sessionStored=null,route='pub-crawl-28'}={}) {
    const location={href:'https://krawlthroughkrakow.com/staging/store2/pub-crawl-28/'+query+hash,search:query,hash},document={cookie};
    const values=Object.fromEntries(keys.map(key=>[key,key]));
    const environment={...values,window:{location,localStorage:{getItem:key=>key===stored?'owned-fixture':null},sessionStorage:{getItem:key=>key===sessionStored?'owned-fixture':null}},document,getRoutePath:()=>route,publicProductContextAllowed};
    const before=JSON.stringify({location,document});
    const result=runInNewContext('('+code.slice(start,end)+')()',environment);
    assert.equal(JSON.stringify({location,document}),before);return result;
  }
  for(const context of[{cookie:'_ga=owned'},{query:'?utm_source=google&ad_id=9876543210123456789'},{cookie:'ktk_consent_staging_v1=owned',query:'?gclid=owned'}]) {
    assert.equal(check(context),false);
    for(const stored of keys)assert.equal(check({...context,stored}),true,stored);
    assert.equal(check({...context,sessionStored:'CHECKOUT_CONFIRMATION_STORAGE_KEY'}),true,'Actual checkout confirmation uses session storage');
  }
  for(const context of[{hash:'#book'},{cookie:'wordpress_logged_in_owned=1'},{query:'?unknown=1'},{route:'cart'},{route:'checkout'},{route:'checkout/success'}])assert.equal(check(context),true);
});

test('the thumbnail binding inverse rejects an unknown binding or any other method change', async () => {
  const helper = sha(await readFile(join(plugin,'includes/class-ktk-storefront-product-view.php')));
  const code = await readFile(join(plugin,'includes/class-ktk-storefront.php'),'utf8');
  const binding = 'f8b541ea92750488c8e44fd903d3cdeed0d17071b27036d8c11a2c0f8e07a771';
  assert.equal(code.split(binding).length,2);
  await assert.rejects(inverseProductModuleRoot(root,code.replace(binding,'0'.repeat(64)),helper));
  const start = code.indexOf('public static function product_thumbnail_images()');
  const end = code.indexOf('public static function staging_ga4_purchase_config()',start);
  const method = code.slice(start,end);
  assert.equal(method.split('filesize( $file ) > 16384').length,2);
  const changed = code.slice(0,start)+method.replace('filesize( $file ) > 16384','filesize( $file ) > 16385')+code.slice(end);
  await assert.rejects(inverseProductModuleRoot(root,changed,helper));
});

test('the compiled graph has one versioned entry identity and the complete original on-demand engine', async () => {
  const files = Object.keys(manifest.files);
  assert.equal(files.length, 2);
  const engine = files.find(name => name !== manifest.entry);
  assert.match(manifest.entry, /^storefront-product-[a-f0-9]{16}\.js$/);
  assert.match(engine, /^storefront-booking-[a-f0-9]{16}\.js$/);
  for (const [name, descriptor] of Object.entries(manifest.files)) {
    const raw = await readFile(join(plugin, 'assets', name));
    assert.equal(raw.length, descriptor.bytes); assert.equal(sha(raw), descriptor.sha256);
  }
  const entry = await readFile(join(plugin, 'assets', manifest.entry), 'utf8');
  const chunk = await readFile(join(plugin, 'assets', engine), 'utf8');
  assert(entry.includes('import("./' + engine + '")'));
  assert(chunk.includes('from"./' + manifest.entry + '"'));
  assert(!chunk.includes('from"./storefront.js"'));
  assert(!entry.includes('?ver=' + manifest.classicSHA256.slice(0, 12)));
  const license = await readFile(join(plugin, 'frontend/node_modules/preact/LICENSE'), 'utf8');
  assert(entry.startsWith('/*! Preact 11.3.0\n' + license + '\n*/'));
  assert.equal(sha(await readFile(join(plugin, 'assets/storefront.css'))), manifest.cssSHA256);
});

test('the actual anonymous staging caller emits a query-free native module and preserves tag attributes/config', () => {
  for (const method of ['GET', 'HEAD']) {
    const result = execute({core: true, server: {REQUEST_METHOD: method}}); safe(result);
    assert.equal(result.scripts[0][1], baseURL + manifest.entry);
    assert.equal(result.scripts[0][3], null);
    assert(result.tag.includes('type="module"'));
    assert(result.tag.includes('src="' + baseURL + manifest.entry + '"'));
    assert(result.tag.includes('nonce="owned-nonce"'));
    assert(result.tag.includes('data-owned="retained"'));
    assert(!result.tag.includes('?ver='));
    assert.equal(result.inline[0][0], 'ktk-storefront'); assert.equal(result.inline[0][2], 'before');
    const configuration = JSON.parse(result.inline[0][1].slice('window.KTK_STOREFRONT = '.length, -1));
    assert.equal(configuration.path, 'pub-crawl-28');
    assert.equal(configuration.siteUrl, 'https://krawlthroughkrakow.com/staging/');
  }
  const another = execute({core: true, handle: 'other-plugin'}); safe(another);
  assert.equal(another.tag, another.originalTag);
});

test('the full WordPress fragment retains translations/config/after scripts and types only its owned external loader', () => {
  const result = execute({core: true, combined: true}); safe(result);
  const tag = (html, id) => html.match(new RegExp('<script\\b(?=[^>]*\\bid="' + id + '")[^>]*>[\\s\\S]*?<\\/script>'))?.[0];
  for (const id of ['owned-translations', 'ktk-storefront-js-before', 'ktk-storefront-js-after']) {
    assert.equal(tag(result.tag, id), tag(result.originalTag, id), 'Exact neighbouring script remains: ' + id);
  }
  assert.equal((result.tag.match(/window[.]KTK_STOREFRONT/g) || []).length, 1);
  const external = tag(result.tag, 'ktk-storefront-js');
  assert(external.includes('type="module"'));
  assert(external.includes('src="' + baseURL + manifest.entry + '"'));
  assert(external.includes('nonce="owned-nonce"') && external.includes('data-owned="retained"'));
  assert.equal((result.tag.match(/type="module"/g) || []).length, 1);
});

test('ambiguous or missing external targets retain the entire input fragment before any mutation', () => {
  const external = '<script id="ktk-storefront-js" src="' + baseURL + manifest.entry + '"></script>';
  for (const tag of [
    '<script id="unrelated" src="/unchanged.js"></script>',
    '<script id="ktk-storefront-js">window.inlineOnly = true;</script>',
    '<script id="ktk-storefront-js" src=""></script>',
    external + external,
  ]) {
    const result = execute({core: true, combined: true, tag}); safe(result);
    assert.equal(result.tag, result.originalTag);
  }
  const unrelated = '<script type="module" id="other-module" src="/other.js" nonce="keep"></script>';
  const result = execute({core: true, combined: true, suffix: unrelated}); safe(result);
  assert(result.tag.includes(unrelated));
});

test('private, foreign, unsupported and other product contexts keep the classic client exactly', () => {
  const cases = [
    {}, {core: false}, {core: true, server: {REQUEST_METHOD: 'POST'}},
    {core: true, server: {HTTP_HOST: 'www.krawlthroughkrakow.com'}},
    {core: true, server: {REQUEST_URI: '/staging/store2/nye-pub-crawl-32/'}},
    {core: true, query: {ktk_storefront_path: 'nye-pub-crawl-32'}},
    {core: true, server: {QUERY_STRING: 'book=1'}}, {core: true, get: {book: '1'}},
    {core: true, cookies: {saved: '1'}}, {core: true, admin: true}, {core: true, logged: true},
    ...['HTTP_COOKIE', 'HTTP_AUTHORIZATION', 'REDIRECT_HTTP_AUTHORIZATION', 'HTTP_X_WP_NONCE',
      'PHP_AUTH_USER', 'PHP_AUTH_PW', 'REMOTE_USER', 'HTTP_ORIGIN'].map(name => ({core: true, server: {[name]: '0'}})),
  ];
  for (const context of cases) classic(execute(context));
  for (const key of ['home', 'site']) {
    const result = execute({core: true, [key]: 'https://krawlthroughkrakow.com/'}); safe(result);
    assert(result.scripts[0][1].endsWith('/assets/storefront.js'));
    assert.equal(result.tag, result.originalTag);
  }
});

test('missing, corrupt or linked modules cannot select the optional client', async t => {
  const owned = await mkdtemp(join(tmpdir(), 'ktk-product-module-negative-'));
  try {
    const php = join(plugin, 'includes/product-view-manifest.php').replaceAll('\\', '/').replaceAll("'", "\\'");
    const bindings = JSON.parse(execFileSync(process.env.PHP_BINARY || 'php',
      ['-r', "define('ABSPATH','.');echo json_encode(require '" + php + "');"], {encoding: 'utf8'}));
    const names = new Set([
      'tools/tests/storefront-product-module-fixture.php', 'tools/tests/storefront-module-processor-stub.php',
      'tools/tests/storefront-public-stubs.php', prefix + 'includes/class-ktk-storefront.php',
      prefix + 'includes/class-ktk-storefront-product-view.php', prefix + 'includes/product-view-manifest.php',
      prefix + 'includes/product-view-template.php', ...Object.keys(bindings.assets).map(name => prefix + name),
      ...Object.keys(bindings.inputs).map(name => prefix + name),
    ]);
    for (const helper of ['class-ktk-storefront-product-avif.php', 'class-ktk-storefront-product-thumbnails.php']) {
      const code = await readFile(join(plugin, 'includes', helper), 'utf8');
      for (const match of code.matchAll(/'((?:assets|includes|product-images)\/[a-zA-Z0-9/._-]+)'\s*=>\s*'[a-f0-9]{64}'/g)) {
        names.add(prefix + (match[1].startsWith('product-images/') ? 'assets/' : '') + match[1]);
      }
    }
    for (const name of names) {
      const target = resolve(owned, name); assert(target.startsWith(owned + sep));
      await mkdir(dirname(target), {recursive: true}); await copyFile(join(root, name), target);
    }
    const positive = execute({core: true}, owned); safe(positive);
    assert.equal(positive.scripts[0][1], baseURL + manifest.entry);
    const engine = Object.keys(manifest.files).find(name => name !== manifest.entry);
    for (const [label, name, replacement] of [
      ['missing entry', 'assets/' + manifest.entry, null], ['changed entry', 'assets/' + manifest.entry, 'changed'],
      ['missing engine', 'assets/' + engine, null], ['changed engine', 'assets/' + engine, 'changed'],
      ['missing client manifest', 'assets/product-client.json', null], ['changed client manifest', 'assets/product-client.json', '{}'],
      ['missing source-bound helper', 'includes/class-ktk-storefront-product-view.php', null],
      ['untrusted helper never executes', 'includes/class-ktk-storefront-product-view.php', '<?php echo "UNEXPECTED_HELPER_EXECUTION";'],
    ]) await t.test(label, async () => {
      const target = resolve(owned, prefix, name); assert(target.startsWith(owned + sep));
      const before = await readFile(target);
      try { if (replacement === null) await rm(target); else await writeFile(target, replacement); classic(execute({core: true}, owned)); }
      finally { await writeFile(target, before); }
    });
    const target = join(owned, prefix, 'assets', engine), witness = join(owned, 'owned-engine-witness.js');
    const before = await readFile(target); await writeFile(witness, before);
    try {
      await rm(target);
      try { await symlink(witness, target); }
      catch (error) { if (process.platform !== 'win32' || !['EPERM', 'EACCES'].includes(error.code)) throw error; t.diagnostic('Native Windows symlink unavailable; Linux CI covers this case.'); return; }
      classic(execute({core: true}, owned));
    } finally { await rm(target, {force: true}); await writeFile(target, before); }
  } finally {
    assert.equal(dirname(resolve(owned)), resolve(tmpdir())); assert(owned.includes('ktk-product-module-negative-'));
    await rm(owned, {recursive: true, force: true});
  }
});
