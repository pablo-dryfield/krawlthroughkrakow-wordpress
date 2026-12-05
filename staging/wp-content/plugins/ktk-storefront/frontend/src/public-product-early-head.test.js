import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile, writeFile, mkdir, mkdtemp, rm, copyFile } from 'node:fs/promises';
import { dirname, join, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../../..');
const files = [
  'mu-plugins/ktk-product-api-cache.php',
  ...['includes/class-ktk-storefront.php','includes/class-ktk-storefront-catalog-view.php',
    'includes/class-ktk-storefront-public-content.php','assets/storefront.js','assets/public-product-early.js']
    .map(name => 'plugins/ktk-storefront/' + name),
];
const cases = ['public','HEAD','POST','PUT','DELETE','query','cart','checkout','nye-pub-crawl-32',
  'production','foreign-site','host','admin','signed-in','asset-origin','missing-bootstrap',
  'changed-bootstrap','changed-client','changed-api'];

for (const kind of cases) test('Early public GET head boundary: ' + kind, async () => {
  const owned = resolve(await mkdtemp(join(tmpdir(), 'ktk-public-read-head-')));
  assert.equal(dirname(owned), resolve(tmpdir()));
  assert.ok(basename(owned).startsWith('ktk-public-read-head-'));
  try {
    for (const name of files) {
      const target = join(owned, 'wp-content', name);
      await mkdir(dirname(target), { recursive: true });
      await copyFile(join(root, 'staging/wp-content', name), target);
    }
    const bootstrap = join(owned, 'wp-content/plugins/ktk-storefront/assets/public-product-early.js');
    if (kind === 'missing-bootstrap') await rm(bootstrap);
    if (kind === 'changed-bootstrap') await writeFile(bootstrap, 'throw new Error("must never execute");');
    if (kind === 'changed-client') await writeFile(join(owned, 'wp-content/plugins/ktk-storefront/assets/storefront.js'), 'changed');
    if (kind === 'changed-api') {
      const path = join(owned, 'wp-content/mu-plugins/ktk-product-api-cache.php');
      await writeFile(path, (await readFile(path, 'utf8')) + '\n// changed dependency\n');
    }
    const result = JSON.parse(execFileSync(process.env.PHP_BINARY || 'php',
      [join(root, 'tools/tests/storefront-product-early-head-fixture.php'), owned, kind], { encoding: 'utf8' }));
    assert.equal(result.requests, 0); assert.equal(result.databaseReads, 0); assert.equal(result.databaseWrites, 0);
    if (['public','HEAD'].includes(kind)) {
      const generated = await readFile(bootstrap, 'utf8');
      const config = {path:'pub-crawl-28',baseUrl:'https://krawlthroughkrakow.com/staging/store2',
        siteUrl:'https://krawlthroughkrakow.com/staging/',restUrl:'https://krawlthroughkrakow.com/staging/wp-json/ktk-storefront/v1',
        publicProductReadUrl:'https://krawlthroughkrakow.com/staging/store2/pub-crawl-28/data.json'};
      // PHP escapes literal slashes; compare decoded configuration and exact code inverse.
      assert.equal((result.html.match(/id="ktk-public-read-early"/g) || []).length, 1);
      assert.ok(result.html.includes('class="_iub_cs_skip"') && result.html.includes('nowprocket'));
      assert.ok(!result.html.includes('__KTK_PUBLIC_READ_CONFIG__') && !result.html.includes('<script src='));
      const json = JSON.stringify(config).replaceAll('/', '\\/');
      const expected = '<script id="ktk-public-read-early" class="_iub_cs_skip" data-cfasync="false" data-no-minify="1" data-no-optimize="1" nowprocket>'
        + generated.replace('__KTK_PUBLIC_READ_CONFIG__', json) + '</script>';
      assert.equal(result.html, expected);
    } else assert.equal(result.html, '', 'Unreviewed or damaged context must retain the ordinary client read');
  } finally {
    assert.equal(dirname(owned), resolve(tmpdir()));
    assert.ok(basename(owned).startsWith('ktk-public-read-head-'));
    await rm(owned, { recursive: true, force: true });
  }
});
