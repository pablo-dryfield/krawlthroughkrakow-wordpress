import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = new URL('../', import.meta.url);
const require = createRequire(new URL('staging/wp-content/plugins/ktk-storefront/frontend/package.json', root));
const { build } = require('esbuild');
const assets = new URL('staging/wp-content/mu-plugins/', root);
const registry = await readFile(new URL('ktk-code-pages-assets/registry.php', assets), 'utf8');
const captured = registry.match(/return json_decode\('(.*)', true\);/);
const data = JSON.parse(captured?.[1] || '{}');
const routes = Object.keys(data.routes || {}).sort();
if (!data.complete || !routes.length || routes.some(path => !/^\/(?:[a-z0-9-]+\/)+$/.test(path))) {
  throw Error('Complete reviewed public route list required');
}
const result = await build({
  stdin: { contents: "import { installNavigationJourney } from './tools/navigation-journey.mjs';\ninstallNavigationJourney(" + JSON.stringify(routes) + ');', resolveDir: fileURLToPath(root) },
  bundle: true, format: 'iife', platform: 'browser', target: 'es2020', minify: true,
  legalComments: 'none', write: false,
});
const bytes = result.outputFiles[0].contents;
const file = new URL('ktk-navigation-assets/navigation.js', assets);
if (process.argv.includes('--check')) {
  if (!(await readFile(file)).equals(bytes)) throw Error('Rebuild navigation collector with node tools/build-navigation-journey.mjs');
} else {
  await mkdir(new URL('.', file), { recursive: true });
  await writeFile(file, bytes);
}
console.log('Public navigation collector', routes.length, 'content pages,', gzipSync(bytes).length, 'gzip bytes');
