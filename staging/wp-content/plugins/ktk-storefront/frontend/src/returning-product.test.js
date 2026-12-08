import test from 'node:test';
import assert from 'node:assert/strict';
import {readInitialProduct} from './returning-product.js';
import {publicProductContextAllowed} from './returning-browser-context.js';

const config={siteUrl:'https://krawlthroughkrakow.com/staging/',baseUrl:'https://krawlthroughkrakow.com/staging/store2',restUrl:'https://krawlthroughkrakow.com/staging/wp-json/ktk-storefront/v1',path:'pub-crawl-28'};
const payload={version:1,baseUrl:config.baseUrl,path:config.path,product:{id:28,slug:'pub-crawl-28',name:'Pub Crawl',price:{amount:120,currency:'PLN'},config:{content:{}},addons:[],images:[]},cancellationPolicy:null};
const href='https://krawlthroughkrakow.com/staging/store2/pub-crawl-28/';
function doc(cookie='',value=payload,marker='1') { return {cookie,getElementById(id){return id==='ktk-storefront-root'?{getAttribute:()=>marker}:id==='ktk-storefront-product-bootstrap'?{getAttribute:()=> 'application/json',textContent:typeof value==='string'?value:JSON.stringify(value)}:null;}}; }

test('known returning choices and validated campaign/book links retain exactly the original public data without input changes',()=>{
  const expected={product:payload.product,cancellationPolicy:null};
  const groups=['','ktk_consent_staging_choice_v1=1; ktk_consent_staging_v1=%7B%22owned%22%3A%22fixture%22%7D','_ga=GA1.1.1.1; _ga_58KDXF12R8=owned','_gcl_au=owned; _fbp=owned','_iub_cs-s4338574=%7B%22owned%22%3Atrue%7D','_ga_83YXQK49KB=owned; _fbc=owned'];
  for(const cookie of groups)for(const suffix of['','?utm_source=google&utm_term=pub+crawl&ad_id=9876543210123456789','?gclid=owned#book','#book']) {
    const document=doc(cookie),location={href:href+suffix},before=JSON.stringify({cookie:document.cookie,location});
    assert.deepEqual(readInitialProduct(document,location,config),expected);
    assert.equal(JSON.stringify({cookie:document.cookie,location}),before);
  }
});

test('unknown, duplicate, malformed and oversized cookies never enable public DOM reuse',()=>{
  for(const cookie of['wordpress_logged_in_owned=1','PHPSESSID=owned','cf_clearance=owned','other=1','_ga_OWNED=1','_gcl_account=1','_ga=1; _ga=2','_ga[]=1','_ga=%FF','_ga=%00','_ga=%Q0','_ga=1;','_ga=1\r\n','_ga='+'x'.repeat(4097),'_ga='+'\u00a0'.repeat(2049)]) {
    assert.equal(publicProductContextAllowed({href},cookie),false,cookie.slice(0,80));
    assert.equal(readInitialProduct(doc(cookie),{href},config),null);
  }
});

test('unsupported routes, query parameters, fragments and unsafe data retain the original fallback',()=>{
  const cookie='_ga=owned';
  for(const suffix of['?','?other=1','?ad_id=1&ad_id=2','?%61d_id=1','?ad_id[]=1','?utm_term=%00','?utm_term=%FF','?utm_term=%Q0','?ad_id=1;utm_source=x','?utm_term='+'x'.repeat(1025),'#other'])assert.equal(readInitialProduct(doc(cookie),{href:href+suffix},config),null);
  for(const url of['https://krawlthroughkrakow.com/store2/pub-crawl-28/','http://krawlthroughkrakow.com/staging/store2/pub-crawl-28/','https://owned:fixture@krawlthroughkrakow.com/staging/store2/pub-crawl-28/','https://krawlthroughkrakow.com/staging/store2/nye-pub-crawl-32/','https://krawlthroughkrakow.com/staging/store2/checkout/'])assert.equal(readInitialProduct(doc(cookie),{href:url},config),null);
  for(const value of['{','null','[]',JSON.stringify({...payload,product:{...payload.product,id:32}})])assert.equal(readInitialProduct(doc(cookie,value),{href},config),null);
  assert.equal(readInitialProduct(doc(cookie,payload,null),{href},config),null);
  assert.equal(readInitialProduct(doc(cookie),{href},{...config,siteUrl:'https://krawlthroughkrakow.com/'}),null);
});

test('recognized cookie values stay opaque and never confer consent or change the decoded product',()=>{
  for(const value of['not-consent','{"v":999,"policy":0,"purposes":{"5":true}}','Łódź + a space \\ "quotes"'])assert.deepEqual(readInitialProduct(doc('ktk_consent_staging_v1='+encodeURIComponent(value)),{href},config),{product:payload.product,cancellationPolicy:null});
  assert.equal(readInitialProduct({get cookie(){throw Error('Storage denied');}},{href},config),null);
});
