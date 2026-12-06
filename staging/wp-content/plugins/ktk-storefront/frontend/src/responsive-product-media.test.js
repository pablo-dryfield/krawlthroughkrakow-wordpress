import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { responsiveProductMedia } from './responsive-product-media.js';

const manifest = JSON.parse(readFileSync(new URL('../../includes/product-responsive-32.json', import.meta.url)));
delete manifest.files;
const base = 'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/assets/';
const url = Object.keys(manifest.images)[0];

test('all original NYE photos retain dimensions and largest fallback; stage AVIF is byte selective', () => {
  assert.equal(Object.keys(manifest.images).length, 14);
  let modernStages = 0;
  for (const [imageUrl, image] of Object.entries(manifest.images)) {
    for (const product of [32, '32']) for (const role of ['stage', 'thumbnail']) {
      const actual = responsiveProductMedia(product, imageUrl, role, base, manifest);
      assert.equal(actual.image.width, image.width);
      assert.equal(actual.image.height, image.height);
      assert.equal(actual.image.sizes, manifest.sizes[role]);
      assert.ok(actual.image.srcSet.endsWith(imageUrl + ' ' + image.width + 'w'));
      assert.equal(Boolean(actual.source), role === 'thumbnail' || image.avifStage);
      if (actual.source) assert.equal(actual.source.type, 'image/avif');
    }
    if (image.avifStage) modernStages++;
  }
  assert.equal(modernStages, 6);
});

test('other products, roles, absent configuration and malformed bases keep the original gallery', () => {
  for (const id of [28, 33, '032', null]) assert.equal(responsiveProductMedia(id, url, 'stage', base, manifest), null);
  for (const role of ['card', '', null]) assert.equal(responsiveProductMedia(32, url, role, base, manifest), null);
  for (const config of [null, {}, [], { ...manifest, schemaVersion: 2 }, { ...manifest, productId: '32' }]) {
    assert.equal(responsiveProductMedia(32, url, 'stage', base, config), null);
  }
  for (const value of ['', base.slice(0, -1), 'file:///tmp/', 'javascript:bad/', base + '?x=1/', 'https://a:b@example.com/', 'https://example.com/a,b/']) {
    assert.equal(responsiveProductMedia(32, url, 'stage', value, manifest), null);
  }
  assert.equal(responsiveProductMedia(32, url + '?updated=1', 'stage', base, manifest), null);
});

test('invalid optional photo metadata fails atomically without a partial responsive source', () => {
  for (const mutate of [
    m => { m.images[url].width = -1; },
    m => { m.images[url].height = '536'; },
    m => { m.images[url].avifStage = 1; },
    m => { m.images[url].variants[0].path = '../other.webp'; },
    m => { m.images[url].avif[0].path = 'https://example.com/photo.avif'; },
    m => { m.images[url].variants[0].width = m.images[url].width; },
    m => { m.images[url].avif.reverse(); },
    m => { m.images[url].avif = []; },
    m => { m.sizes.stage = 'x'.repeat(513); },
  ]) {
    const config = structuredClone(manifest); mutate(config);
    assert.equal(responsiveProductMedia(32, url, 'stage', base, config), null);
  }
});
