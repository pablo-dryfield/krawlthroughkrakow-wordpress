import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(path.join(root, 'staging/wp-content/plugins/ktk-storefront/frontend/package.json'));
const { build } = require('esbuild');
await build({
  entryPoints: [path.join(root, 'tools/highlight-video-journey.mjs')],
  outfile: path.join(root, 'staging/wp-content/mu-plugins/ktk-highlight-video-assets/video-journey.js'),
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'es2020',
  minify: true,
  legalComments: 'none',
});
console.log('Built highlight video journey collector from the shared storefront queue.');
