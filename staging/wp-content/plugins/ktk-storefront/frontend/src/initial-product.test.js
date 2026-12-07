import test from 'node:test';
import assert from 'node:assert/strict';
import {readInitialProduct} from './initial-product.js';

const config={siteUrl:'https://krawlthroughkrakow.com/staging/',baseUrl:'https://krawlthroughkrakow.com/staging/store2',restUrl:'https://krawlthroughkrakow.com/staging/wp-json/ktk-storefront/v1',path:'pub-crawl-28'};
const payload={version:1,baseUrl:config.baseUrl,path:config.path,product:{id:28,slug:'pub-crawl-28',name:'Pub Crawl',price:{amount:120,currency:'PLN'},config:{content:{}},addons:[],images:[]},cancellationPolicy:null};
function fixture(value=payload,{cookie='',marker='1',type='application/json',bootstrap=true}={}){
  return {cookie,getElementById(id){
    if(id==='ktk-storefront-root')return {getAttribute:()=>marker};
    if(id==='ktk-storefront-product-bootstrap'&&bootstrap)return {getAttribute:()=>type,textContent:typeof value==='string'?value:JSON.stringify(value)};
    return null;
  }};
}
const url={href:'https://krawlthroughkrakow.com/staging/store2/pub-crawl-28/'};
test('only the source-marked initial anonymous staging Pub Crawl may reuse public presentation',()=>{
  assert.deepEqual(readInitialProduct(fixture(),url,config),{product:payload.product,cancellationPolicy:null});
  assert.deepEqual(readInitialProduct(fixture(),{href:url.href.slice(0,-1)},config),{product:payload.product,cancellationPolicy:null});
});
test('production, other routes, query/hash, cookies, missing markers and environment mismatch stay on the original path',()=>{
  for(const href of['https://krawlthroughkrakow.com/store2/pub-crawl-28/','https://www.krawlthroughkrakow.com/staging/store2/pub-crawl-28/','http://krawlthroughkrakow.com/staging/store2/pub-crawl-28/',url.href+'?book=1',url.href+'#book',url.href+'?utm_source=review','https://krawlthroughkrakow.com/staging/store2/nye-pub-crawl-32/','https://krawlthroughkrakow.com/staging/store2/'])assert.equal(readInitialProduct(fixture(),{href},config),null);
  for(const settings of[{cookie:'ktk-consent=saved'},{marker:null},{marker:'0'},{type:'text/plain'},{bootstrap:false}])assert.equal(readInitialProduct(fixture(payload,settings),url,config),null);
  for(const key of Object.keys(config))assert.equal(readInitialProduct(fixture(),url,{...config,[key]:config[key]+'changed'}),null);
});
test('malformed, overlarge, unsafe or mismatched public data is never accepted',()=>{
  for(const value of['{','null','[]','x'.repeat(1048577)])assert.equal(readInitialProduct(fixture(value),url,config),null);
  for(const mutate of[
    p=>{p.version=2;},p=>{p.baseUrl+='changed';},p=>{p.path='nye-pub-crawl-32';},
    p=>{p.product.id='28';},p=>{p.product.slug='other';},p=>{p.product.name=' ';},p=>{p.product.name='x'.repeat(501);},
    p=>{p.product.price.amount='120';},p=>{p.product.price.amount=-1;},p=>{p.product.price.currency='EUR';},
    p=>{p.product.config=[];},p=>{p.product.addons={};},p=>{p.product.images={};},
    p=>{p.product.addons=Array(201).fill({});},p=>{p.product.images=Array(201).fill('image');},p=>{p.cancellationPolicy=[];},
    p=>{p.product.config=JSON.parse('{"__proto__":{"unsafe":true}}');},p=>{p.product.config={constructor:{}};},
    p=>{let node=p.product.config;for(let i=0;i<22;i++){node.deep={};node=node.deep;}},
  ]){
    const changed=structuredClone(payload);mutate(changed);assert.equal(readInitialProduct(fixture(changed),url,config),null);
  }
  const denied={get cookie(){throw Error('Storage denied');}};
  assert.equal(readInitialProduct(denied,url,config),null);
});
