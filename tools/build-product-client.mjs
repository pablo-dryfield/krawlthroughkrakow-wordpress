/** Compile optional hashed modules without altering the classic client or static assets. */
import {readFile, writeFile, mkdir, mkdtemp, rm, rename} from 'node:fs/promises';
import {createHash, randomBytes} from 'node:crypto';
import {dirname, resolve, join, basename} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath, pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {productClientSource} from './product-client-source.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const plugin = join(root, 'staging/wp-content/plugins/ktk-storefront');
const frontend = join(plugin, 'frontend');
let assets = join(plugin, 'assets'), check = false, nye = false;
const args = process.argv.slice(2);
for (let index = 0; index < args.length; index++) {
  if (args[index] === '--check') check = true;
  else if (args[index] === '--nye') nye = true;
  else if (args[index] === '--assets-dir' && args[index + 1]) assets = resolve(args[++index]);
  else throw Error('Only --check and an explicit --assets-dir are supported');
}
const sha = value => createHash('sha256').update(value).digest('hex');
const source = await productClientSource(root);
let clientCode = source.code;
if (nye) {
  const before = "from './returning-product'";
  assert.equal(clientCode.split(before).length, 2);
  clientCode = clientCode.replace(before, "from './initial-nye-product'");
}
const classic = await readFile(join(assets, 'storefront.js'));
const css = await readFile(join(assets, 'storefront.css'));
const fonts = ['montserrat-latin', 'montserrat-latin-ext', 'oswald-latin', 'oswald-latin-ext'];
const fontHashes = new Map(await Promise.all(fonts.map(async name => {
  const file = 'storefront-' + name + '.woff2';
  return [file, sha(await readFile(join(assets, file)))];
})));
const license = await readFile(join(frontend, 'node_modules/preact/LICENSE'), 'utf8');
assert.equal(sha(license), '1fe6958409c8c257a70c587a18b6f7f412b179b456630790d30b2ec9a8e4b7d4');
assert.equal(JSON.parse(await readFile(join(frontend, 'node_modules/preact/package.json'))).version, '11.3.0');
const banner = '/*! Preact 11.3.0\n' + license + '\n*/';
const temporary = await mkdtemp(join(tmpdir(), 'ktk-product-client-build-'));
const cwd = process.cwd();
const graph = [];
let mainChanges = 0, formatterChanges = 0;
try {
  const {build, loadConfigFromFile} = await import(pathToFileURL(join(frontend, 'node_modules/vite/dist/node/index.js')));
  process.chdir(frontend);
  const loaded = await loadConfigFromFile({command: 'build', mode: 'production'}, join(frontend, 'vite.config.js'), frontend);
  assert.equal(loaded.config.plugins.filter(plugin => plugin?.name === 'ktk-preact-license').length, 1);
  const plugins = loaded.config.plugins.filter(plugin => plugin?.name !== 'ktk-preact-license');
  await build({...loaded.config, configFile: false, root: frontend, plugins: [{
    name: 'ktk-optional-product-client', enforce: 'pre',
    transform(code, id) {
      const file = resolve(id.split('?')[0]);
      if (file === resolve(frontend, 'src/main.jsx')) {
        assert(code === source.original, 'Exact original main build input');
        mainChanges++; return clientCode;
      }
      if (file === resolve(frontend, 'src/ProductConfigurator.jsx')) {
        const before = "from './booking-formatters'";
        assert.equal(code.split(before).length, 2);
        formatterChanges++; return code.replace(before, "from './product-booking-locales'");
      }
    },
    generateBundle(_options, bundle) {
      for (const entry of Object.values(bundle)) if (entry.type === 'chunk') {
        graph.push({name: entry.fileName, isEntry: entry.isEntry, imports: entry.imports,
          dynamicImports: entry.dynamicImports, modules: Object.keys(entry.modules)});
      }
    },
  }, ...plugins, {
    name: 'ktk-product-preact-license', enforce: 'post',
    augmentChunkHash(chunk) { return chunk.isEntry ? banner : null; },
    generateBundle(_options, bundle) {
      const entries = Object.values(bundle).filter(row => row.type === 'chunk' && row.isEntry);
      assert.equal(entries.length, 1);
      assert(!entries[0].code.includes(banner));
      entries[0].code = banner + '\n' + entries[0].code;
    },
  }], build: {...loaded.config.build, modulePreload: false, outDir: temporary, emptyOutDir: false,
    rollupOptions: {...loaded.config.build.rollupOptions, output: {
      ...loaded.config.build.rollupOptions.output, hashCharacters: 'hex',
      entryFileNames: 'storefront-product-[hash:16].js',
      chunkFileNames: 'storefront-booking-[hash:16].js',
    }},
  }});
  assert.equal(mainChanges, 1); assert.equal(formatterChanges, 1);
  assert.equal(graph.length, 2, 'Reviewed two-module graph');
  const entry = graph.find(row => row.isEntry), engine = graph.find(row => !row.isEntry);
  assert.match(entry.name, /^storefront-product-[a-f0-9]{16}\.js$/);
  assert.match(engine.name, /^storefront-booking-[a-f0-9]{16}\.js$/);
  assert.deepEqual(entry.imports, []); assert.deepEqual(entry.dynamicImports, [engine.name]);
  assert.deepEqual(engine.imports, [entry.name]); assert.deepEqual(engine.dynamicImports, []);
  assert(!entry.modules.some(id => id.includes('libphonenumber-js') || id.endsWith('/ProductConfigurator.jsx')));
  assert(engine.modules.some(id => id.includes('libphonenumber-js')));
  assert(engine.modules.some(id => id.endsWith('/ProductConfigurator.jsx')));
  assert.equal(sha(await readFile(join(temporary, 'storefront.css'))), sha(css));
  for (const [file, hash] of fontHashes) assert.equal(sha(await readFile(join(temporary, file))), hash);
  const outputs = new Map();
  const files = {};
  for (const row of [...graph].sort((a, b) => a.name.localeCompare(b.name))) {
    const raw = await readFile(join(temporary, row.name));
    files[row.name] = {sha256: sha(raw), bytes: raw.length}; outputs.set(row.name, raw);
    if (row.isEntry) assert(raw.toString('utf8').startsWith(banner));
  }
  const manifest = {version: 1, entry: entry.name, files,
    sourceMainSHA256: sha(source.original), compiledMainSHA256: sha(clientCode),
    classicSHA256: sha(classic), cssSHA256: sha(css),
    initialJSBytes: files[entry.name].bytes,
    allJSBytes: Object.values(files).reduce((sum, file) => sum + file.bytes, 0),
    initialPhoneOrConfiguratorModules: false};
  outputs.set(nye ? 'nye-product-client.json' : 'product-client.json', Buffer.from(JSON.stringify(manifest, null, 2) + '\n'));
  for (const [name, raw] of outputs) {
    const target = join(assets, name);
    if (check) assert.equal(sha(await readFile(target)), sha(raw), 'Regenerate product module: ' + name);
    else {
      await mkdir(assets, {recursive: true});
      const own = target + '.build-' + randomBytes(8).toString('hex') + '.tmp';
      let created = false;
      try { await writeFile(own, raw, {flag: 'wx'}); created = true; await rename(own, target); }
      finally { if (created) await rm(own, {force: true}); }
    }
  }
  assert.equal(sha(await readFile(join(assets, 'storefront.js'))), sha(classic));
  assert.equal(sha(await readFile(join(assets, 'storefront.css'))), sha(css));
  console.log(JSON.stringify({passed: true, check, entry: entry.name, files,
    classicUnchanged: true, cssAndFontsUnchanged: true, initialPhoneOrConfiguratorModules: false}));
} finally {
  process.chdir(cwd);
  assert.equal(dirname(resolve(temporary)), resolve(tmpdir()));
  assert(basename(temporary).startsWith('ktk-product-client-build-'));
  await rm(temporary, {recursive: true, force: true});
}
