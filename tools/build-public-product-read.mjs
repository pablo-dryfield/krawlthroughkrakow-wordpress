/** Local data-only public GET bootstrap; no environment/account/network access. */
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const plugin = resolve(root, 'staging/wp-content/plugins/ktk-storefront');
const { build } = await import(pathToFileURL(resolve(plugin, 'frontend/node_modules/esbuild/lib/main.js')));
const result = await build({
  entryPoints: [resolve(plugin, 'frontend/src/public-product-early-bootstrap.js')],
  bundle: true, minify: true, format: 'iife', write: false, target: 'es2020',
});
const source = result.outputFiles[0].text;
if (source.split('__KTK_PUBLIC_READ_CONFIG__').length !== 2 || /<\/script/i.test(source)
  || Buffer.byteLength(source) > 8192) throw Error('One bounded safe bootstrap/configuration placeholder required');
const target = resolve(plugin, 'assets/public-product-early.js');
if (process.argv.includes('--check')) {
  if (await readFile(target, 'utf8') !== source) throw Error('Public-read bootstrap is stale');
} else await writeFile(target, source);
console.log('Public-read bootstrap: exact bounded local build.');
