import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../../..');
let child, base, stopped; const diagnostics = [];
before(async () => {
  const reservation = createServer();
  reservation.listen(0, '127.0.0.1'); await once(reservation, 'listening');
  const port = reservation.address().port;
  await new Promise(resolve => reservation.close(resolve));
  base = `http://127.0.0.1:${port}`;
  child = spawn(process.env.PHP_BINARY || 'php', ['-S', `127.0.0.1:${port}`,
    join(root, 'tools/tests/product-api-snapshot-http-fixture.php')], { windowsHide: true, stdio: ['ignore','pipe','pipe'] });
  stopped = once(child, 'exit');
  child.stdout.on('data', data => diagnostics.push(String(data)));
  child.stderr.on('data', data => diagnostics.push(String(data)));
  for (let attempt = 0; attempt < 30; attempt++) {
    try { if ((await fetch(base + '/ready')).status === 200) return; } catch {}
    if (child.exitCode !== null) throw Error('Local PHP fixture exited: ' + diagnostics.join(''));
    await delay(50);
  }
  throw Error('Local PHP fixture not ready: ' + diagnostics.join(''));
});
after(async () => { if (child && child.exitCode === null) child.kill(); if (stopped) await stopped; });

const cases = [['public','GET',true],['public','HEAD',true],['public','POST',false],['forged-public','GET',true],
  ...['cookie','authorization','nonce','origin','logged-in','private','set-cookie','late-private','late-cookie',
    'expired','overlong','mismatch','wrong-product','production','wrong-path','error','forged-private'].map(name => [name,'GET',false])];

for (const [kind, method, eligible] of cases) test('Actual HTTP snapshot-header boundary: ' + kind + '/' + method, async () => {
  const response = await fetch(base + '/?case=' + kind, { method });
  assert.equal(response.status, kind === 'error' ? 503 : 200);
  assert.equal(response.headers.get('x-ktk-fixture-original-response-exact'), '1');
  const generated = response.headers.get('x-ktk-public-read-generated');
  const expires = response.headers.get('x-ktk-public-read-expires');
  if (eligible) {
    assert.match(generated, /^[1-9]\d{8,10}$/); assert.match(expires, /^[1-9]\d{8,10}$/);
    const ttl = Number(expires) - Number(generated);
    assert.ok(ttl > 0 && ttl <= 180);
    assert.equal(response.headers.get('cloudflare-cdn-cache-control'), `public, max-age=${ttl}, must-revalidate`);
  } else { assert.equal(generated, null); assert.equal(expires, null); }
  if (kind === 'late-cookie') assert.equal(response.headers.get('set-cookie'), 'session=fixture; HttpOnly');
  if (method === 'HEAD') assert.equal(await response.text(), '');
  else assert.deepEqual(await response.json(), kind === 'error' ? {message:'Existing unavailable service'}
    : {product:{id:kind === 'wrong-product' ? 32 : 28,slug:'pub-crawl-28',price:{amount:120,currency:'PLN'}}});
});
