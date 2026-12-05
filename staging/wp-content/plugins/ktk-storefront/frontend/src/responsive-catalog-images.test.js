import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import manifest from '../../includes/catalog-image-sizes.json' with {type:'json'};
import {responsiveCatalogImage,catalogCoverImage} from './responsive-catalog-images.js';
const base='https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/assets/';
test('the first actual photo uses the existing cover precedence; malformed or empty galleries retain artwork',()=>{
  for(const product of [null,{}, {images:{}},{images:[]},{images:[null,{}]}])assert.equal(catalogCoverImage(product),'');
  assert.equal(catalogCoverImage({imageUrl:'cover',images:['gallery']}),'cover');
  assert.equal(catalogCoverImage({images:[null,{}, {url:'first'},'second']}),'first');
});
test('all reviewed catalog photos have intact, smaller local candidates and retain their original fallback',async()=>{
  assert.equal(Object.keys(manifest.images).length,24);
  for(const [url,image] of Object.entries(manifest.images)){
    let previous=0;
    for(const v of image.variants){
      assert.match(v.path,/^(?:catalog-images\/product-\d+|product-images\/pub-crawl-\d+)-\d+-[a-f0-9]{12}\.(?:jpg|webp)$/);
      assert(v.width>previous&&v.width<image.width);previous=v.width;
      const body=await readFile(new URL('../../assets/'+v.path,import.meta.url));
      assert.equal(body.length,v.bytes);assert.equal(createHash('sha256').update(body).digest('hex'),v.sha256);
      assert(v.bytes<image.sourceBytes);
    }
    for(const index of [0,1,2,4,5,6,7])for(const id of [image.productId,String(image.productId)]){
      const attrs=responsiveCatalogImage(id,url,index,base);
      assert(attrs.srcSet.endsWith(`${url} ${image.width}w`));assert.equal(attrs.width,image.width);assert.equal(attrs.height,image.height);
      assert.equal(attrs.sizes,manifest.sizes[index%5<2?'featured':'normal']);assert.equal(Object.hasOwn(attrs,'src'),false);
    }
  }
});
test('changed photos, wrong product IDs and unsafe bases keep the original image behavior',()=>{
  const [url,image]=Object.entries(manifest.images)[0];
  for(const value of [url+'?v=2',url+'#changed','__proto__',null])assert.deepEqual(responsiveCatalogImage(image.productId,value,0,base),{});
  for(const value of [0,{},null,'0'+image.productId])assert.deepEqual(responsiveCatalogImage(value,url,0,base),{});
  for(const value of ['',null,'/assets/','javascript:x/','https://user@host.test/assets/','https://host.test/assets/?x=1','https://host.test/a b/'])assert.deepEqual(responsiveCatalogImage(image.productId,url,0,value),{});
});
