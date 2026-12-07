import test from 'node:test';
import assert from 'node:assert/strict';
import manifest from '../../includes/product-thumbnail-images.json' with { type: 'json' };
import original from '../../includes/product-image-sizes.json' with { type: 'json' };
import { responsiveProductThumbnail, SMALL_THUMBNAIL_AVIF_MEDIA } from './responsive-product-thumbnails.js';
import { responsiveProductImage } from './responsive-product-images.js';
import { responsiveProductAVIF } from './responsive-product-avif.js';

const base='https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/assets/';
const urls=Object.keys(original.images);
test('all eight thumbnails gain smaller choices while every previous candidate remains exact',()=>{
  for(const [index,url]of urls.entries())for(const id of[28,'28']){
    const fallback=responsiveProductImage(id,url,'thumbnail',base);
    const previous=index<6?responsiveProductAVIF(id,url,'thumbnail',base):{type:'image/webp',...fallback};
    const next=responsiveProductThumbnail(id,url,'thumbnail',base,manifest);
    assert.equal(next.type,previous.type);assert.equal(next.sizes,previous.sizes);
    const candidates=next.srcSet.split(', '),widths=candidates.map(v=>Number(v.match(/ (\d+)w$/)[1]));
    assert.deepEqual(widths,[160,240,360,480,720,1080,original.images[url].width]);
    assert.equal(candidates.filter(v=>!/[ ](?:160|240|480)w$/.test(v)).join(', '),previous.srcSet);
    assert.deepEqual(responsiveProductImage(id,url,'thumbnail',base),fallback);
    assert.equal(responsiveProductThumbnail(id,url,'stage',base,manifest),null);
  }
});
test('old, absent, malformed or mismatched page metadata produces no new image candidates',()=>{
  for(const value of[null,undefined,false,true,{},[],{...manifest,schemaVersion:2},{...manifest,productId:'28'},{...manifest,images:null}])assert.equal(responsiveProductThumbnail(28,urls[0],'thumbnail',base,value),null);
  for(const mutate of[
    image=>{image.type='image/webp';},
    image=>{image.variants.pop();},
    image=>{image.variants[0].width=180;},
    image=>{image.variants[0].path=image.variants[0].path.replace('-01-','-02-');},
    image=>{image.variants[0].path='https://example.test/changed.avif';},
    image=>{image.variants[0].path+='?changed=1';},
    image=>{image.variants[0].path=image.variants[0].path.replace('.avif','.jpg');},
  ]){
    const changed=structuredClone(manifest);mutate(changed.images[urls[0]]);
    assert.equal(responsiveProductThumbnail(28,urls[0],'thumbnail',base,changed),null);
  }
});
test('other products, utility roles, unknown originals and unsafe bases keep previous behavior',()=>{
  for(const id of[0,27,29,32,'028',{},['28'],null])assert.equal(responsiveProductThumbnail(id,urls[0],'thumbnail',base,manifest),null);
  for(const role of['stage','hero',null,undefined,'__proto__'])assert.equal(responsiveProductThumbnail(28,urls[0],role,base,manifest),null);
  for(const url of[urls[0]+'?changed=1',urls[0]+'#changed','__proto__',null,undefined])assert.equal(responsiveProductThumbnail(28,url,'thumbnail',base,manifest),null);
  for(const value of[null,undefined,'','/assets/','javascript:alert(1)/','https://user:password@example.com/assets/','https://example.com/a b/','https://example.com/a,b/','https://example.com/assets/?x=1','https://example.com/assets/#hash'])assert.equal(responsiveProductThumbnail(28,urls[0],'thumbnail',value,manifest),null);
});

test('optional AVIF on the two WebP originals retains every old image fallback',()=>{
  for(const index of[6,7]) {
    const url=urls[index],before=structuredClone(manifest);
    delete before.images[url].avifVariants;
    const previous=responsiveProductThumbnail(28,url,'thumbnail',base,before);
    const extended=structuredClone(before);
    extended.images[url].avifVariants=[160,240,360,480].map(width=>({
      width,path:`product-images/pub-crawl-${String(index+1).padStart(2,'0')}-thumb-${width}-${'a'.repeat(12)}.avif`,
    }));
    const next=responsiveProductThumbnail(28,url,'thumbnail',base,extended);
    const {avif,...fallback}=next;
    assert.deepEqual(fallback,previous);
    assert.deepEqual(Object.keys(avif),['type','media','sizes','srcSet']);
    assert.equal(avif.type,'image/avif');
    assert.equal(avif.media,SMALL_THUMBNAIL_AVIF_MEDIA);
    assert.equal(avif.sizes,previous.sizes);
    assert.deepEqual(avif.srcSet.split(', ').map(v=>Number(v.match(/ (\d+)w$/)[1])),[160,240,360,480]);
    assert(!avif.srcSet.includes('.webp'));
    assert(next.srcSet.includes('.webp'));
    assert(next.srcSet.includes(`${url} ${original.images[url].width}w`));
  }
});

test('malformed optional AVIF metadata cannot remove valid WebP thumbnail choices',()=>{
  const url=urls[6],legacy=structuredClone(manifest);
  delete legacy.images[url].avifVariants;
  const expected=responsiveProductThumbnail(28,url,'thumbnail',base,legacy);
  for(const variants of[null,{},[],[null,null,null],
    ...[
      v=>{v.pop();},
      v=>{v[0].width=240;},
      v=>{v[1].path=v[1].path.replace('-07-','-08-');},
      v=>{v[2].path='https://example.test/unsafe.avif';},
      v=>{v[2].path+='?changed=1';},
      v=>{v[1].path=v[1].path.replace('.avif','.webp');},
    ].map(mutate=>{const v=[160,240,360,480].map(width=>({width,path:`product-images/pub-crawl-07-thumb-${width}-${'b'.repeat(12)}.avif`}));mutate(v);return v;})]) {
    const changed=structuredClone(legacy);
    changed.images[url].avifVariants=variants;
    assert.deepEqual(responsiveProductThumbnail(28,url,'thumbnail',base,changed),expected);
  }
  const unexpected=structuredClone(manifest);
  unexpected.images[urls[0]].avifVariants=[];
  assert.equal(Object.hasOwn(responsiveProductThumbnail(28,urls[0],'thumbnail',base,unexpected),'avif'),false);
});
