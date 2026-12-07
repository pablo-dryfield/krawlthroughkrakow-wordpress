import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import{responsiveCatalogAVIF}from'./responsive-catalog-avif.js';
import{responsiveCatalogImage}from'./responsive-catalog-images.js';
const config=JSON.parse(await readFile(new URL('../../includes/catalog-avif-images.json',import.meta.url))),manifest=JSON.parse(await readFile(new URL('../../includes/catalog-image-sizes.json',import.meta.url))),base='https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/assets/',location={href:'https://krawlthroughkrakow.com/staging/store2/'};
test('all current covers keep JPEG metadata; only the two source-bound alternatives are selected',()=>{
 let count=0;
 for(const[url,image]of Object.entries(manifest.images))for(const id of[image.productId,String(image.productId)])for(const index of[0,1,2,4,5]){
  const before=responsiveCatalogImage(id,url,index,base),r=responsiveCatalogAVIF(id,url,index,base,config,location);
  assert.deepEqual(responsiveCatalogImage(id,url,index,base),before);
  if(!Object.hasOwn(config.images,url)){assert.equal(r,null);continue;}
  count++;assert.equal(r.type,'image/avif');assert.equal(r.sizes,before.sizes);assert.equal(r.srcSet,config.images[url].variants.map(v=>base+v.path+' '+v.width+'w').join(', '));assert(!/\.jpe?g(?:\s|,|$)/.test(r.srcSet));
 }
 assert.equal(count,20);
});
test('configuration, location, original-photo and malformed-source boundaries retain JPEG',()=>{
 const url=Object.keys(config.images)[0],call=(options={})=>responsiveCatalogAVIF(options.id??29,options.url??url,options.index??2,options.base??base,Object.hasOwn(options,'config')?options.config:config,options.location??location);
 for(const c of[null,undefined,{},[],{version:2,images:config.images},{version:1,images:{}},{version:1,images:null}])assert.equal(call({config:c}),null);
 for(const href of['https://krawlthroughkrakow.com/store2/','https://foreign.invalid/staging/store2/','https://www.krawlthroughkrakow.com/staging/store2/','https://krawlthroughkrakow.com/staging/store2/pub-crawl-28/','https://krawlthroughkrakow.com/staging/store2/?preview=1','https://krawlthroughkrakow.com/staging/store2/?0','file:///staging/store2/','not a URL'])assert.equal(call({location:{href}}),null);
 for(const href of['https://krawlthroughkrakow.com/staging/store2','https://krawlthroughkrakow.com/staging/store2/#catalog'])assert(call({location:{href}}));
 for(const bad of[{id:28},{url:url+'?changed=1'},{url:'https://foreign.invalid/photo.jpg'},{index:-1},{index:1.5},{base:base.replace('/staging','')},{base:base+'?private=1'}])assert.equal(call(bad),null);
 for(const change of[{variants:[]},{variants:null},{productId:40},{variants:[{path:'../private.avif',width:384}]},{variants:[{path:'catalog-images/product-40-384-94e4138db225.avif',width:384}]},{variants:[{path:'catalog-images/product-29-384-94e4138db225.avif',width:'384'}]},{variants:[{path:'catalog-images/product-29-384-94e4138db225.avif',width:2000}]}]){const altered=structuredClone(config);Object.assign(altered.images[url],change);assert.equal(call({config:altered}),null);}
});
