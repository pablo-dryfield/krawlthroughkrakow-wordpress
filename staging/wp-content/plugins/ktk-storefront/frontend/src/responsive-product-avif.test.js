import test from 'node:test';
import assert from 'node:assert/strict';
import original from '../../includes/product-image-sizes.json' with { type: 'json' };
import modern from '../../includes/product-avif-images.json' with { type: 'json' };
import { responsiveProductAVIF } from './responsive-product-avif.js';
import { responsiveProductImage } from './responsive-product-images.js';

const base='https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/assets/';
const urls=Object.keys(original.images);
test('six JPEG photos have complete AVIF width choices and retain identical original fallbacks',()=>{
  assert.deepEqual(Object.keys(modern.images),urls.slice(0,6));
  for(const url of urls.slice(0,6))for(const role of ['stage','thumbnail'])for(const id of [28,'28']){
    const before=responsiveProductImage(id,url,role,base);
    const source=responsiveProductAVIF(id,url,role,base);
    assert.equal(source.type,'image/avif');assert.equal(source.sizes,before.sizes);
    assert.deepEqual(source.srcSet.split(', ').map(s=>Number(s.match(/ (\d+)w$/)[1])),[360,720,1080,original.images[url].width]);
    assert.ok(source.srcSet.split(', ').every(s=>s.startsWith(base+'product-images/')&&/\.avif \d+w$/.test(s)));
    assert.deepEqual(responsiveProductImage(id,url,role,base),before);
    assert.ok(before.srcSet.endsWith(`${url} ${original.images[url].width}w`));
  }
});
test('existing WebP photos, changed sources, other products and unknown roles keep original behavior',()=>{
  for(const url of [...urls.slice(6),urls[0]+'?changed=1',urls[0]+'#changed','__proto__',null,undefined])assert.equal(responsiveProductAVIF(28,url,'stage',base),null);
  for(const id of [0,27,29,32,'028',{},['28'],null])assert.equal(responsiveProductAVIF(id,urls[0],'stage',base),null);
  for(const role of ['hero',null,undefined,'__proto__'])assert.equal(responsiveProductAVIF(28,urls[0],role,base),null);
});
test('unsafe bases cannot produce modern image requests',()=>{
  for(const value of [null,undefined,'','/assets/','javascript:alert(1)/','https://user:password@example.com/assets/','https://example.com/a b/','https://example.com/a,b/','https://example.com/assets/?x=1','https://example.com/assets/#hash'])assert.equal(responsiveProductAVIF(28,urls[0],'stage',value),null);
});
