import {describe,it} from 'node:test';
import assert from 'node:assert/strict';
import {productRequestUrl} from './public-product-api.js';
const config={restUrl:'https://krawlthroughkrakow.com/staging/wp-json/ktk-storefront/v1',baseUrl:'https://krawlthroughkrakow.com/staging/store2',siteUrl:'https://krawlthroughkrakow.com/staging/',path:'pub-crawl-28',publicProductReadUrl:'https://krawlthroughkrakow.com/staging/store2/pub-crawl-28/data.json'};
const context={origin:'https://krawlthroughkrakow.com',pathname:'/staging/store2/pub-crawl-28/',getCookie:()=>''};
const path='/products/pub-crawl-28',original=config.restUrl+path;
describe('scoped public product GET',()=>{
 it('uses the exact configured staging alias without changing options or attribution inputs',()=>{const options={signal:{current:true}},before=JSON.stringify(options);assert.equal(productRequestUrl(config,path,options,context),config.publicProductReadUrl);assert.equal(JSON.stringify(options),before);});
 for(const other of ['/products','/products/nye-pub-crawl-32','/cart/quote','/orders','/saved-carts','/checkout','/config'])it('keeps every other request exact: '+other,()=>{assert.equal(productRequestUrl(config,other,{}, {...context,getCookie:()=>{throw Error('must not inspect cookies here');}}),config.restUrl+other);});
 for(const method of ['POST','PUT','PATCH','DELETE','HEAD','OPTIONS'])it('keeps method '+method+' on its original path',()=>assert.equal(productRequestUrl(config,path,{method},context),original));
 for(const pathname of ['/staging/store2/cart/','/staging/store2/checkout/','/staging/store2/','/staging/store2/nye-pub-crawl-32/','/store2/pub-crawl-28/'])it('protects current SPA/production location '+pathname,()=>assert.equal(productRequestUrl(config,path,{}, {...context,pathname}),original));
 for(const key of ['restUrl','baseUrl','siteUrl','path','publicProductReadUrl'])it('fails closed for missing/foreign config '+key,()=>{assert.equal(productRequestUrl({...config,[key]:undefined},path,{},context),`${key==='restUrl'?undefined:config.restUrl}${path}`);assert.equal(productRequestUrl({...config,[key]:'https://other.example/'},path,{},context),`${key==='restUrl'?'https://other.example/':config.restUrl}${path}`);});
 it('keeps cookies, unavailable cookie access and foreign origins on the original route',()=>{for(const changed of [{getCookie:()=> '_ga=fixture'},{getCookie:()=>{throw Error('blocked');}},{getCookie:undefined},{origin:'https://other.example'}])assert.equal(productRequestUrl(config,path,{}, {...context,...changed}),original);});
 it('retains the original URL when an older cached page has no pilot key',()=>{const old={...config};delete old.publicProductReadUrl;assert.equal(productRequestUrl(old,path,{},context),original);});
});
