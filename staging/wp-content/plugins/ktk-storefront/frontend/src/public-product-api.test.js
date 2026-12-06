import { readFileSync } from 'node:fs';
import {describe,it} from 'node:test';
import assert from 'node:assert/strict';
import {productRequestUrl,publicProductRequest} from './public-product-api.js';
const config={restUrl:'https://krawlthroughkrakow.com/staging/wp-json/ktk-storefront/v1',baseUrl:'https://krawlthroughkrakow.com/staging/store2',siteUrl:'https://krawlthroughkrakow.com/staging/',path:'pub-crawl-28',publicProductReadUrl:'https://krawlthroughkrakow.com/staging/store2/pub-crawl-28/data.json'};
const context={origin:'https://krawlthroughkrakow.com',pathname:'/staging/store2/pub-crawl-28/',getCookie:()=>''};
const path='/products/pub-crawl-28',original=config.restUrl+path;
describe('scoped public product GET',()=>{
 it('uses the exact configured staging alias without changing options or attribution inputs',()=>{const options={signal:{current:true}},before=JSON.stringify(options);assert.equal(productRequestUrl(config,path,options,context),config.publicProductReadUrl);assert.equal(JSON.stringify(options),before);});
 for(const other of ['/products','/products/nye-pub-crawl-32','/cart/quote','/orders','/saved-carts','/checkout','/config'])it('keeps every other request exact: '+other,()=>{assert.equal(productRequestUrl(config,other,{}, {...context,getCookie:()=>{throw Error('must not inspect cookies here');}}),config.restUrl+other);});
 for(const method of ['POST','PUT','PATCH','DELETE','HEAD','OPTIONS'])it('keeps method '+method+' on its original path',()=>assert.equal(productRequestUrl(config,path,{method},context),original));
 for(const pathname of ['/staging/store2/cart/','/staging/store2/checkout/','/staging/store2/','/staging/store2/nye-pub-crawl-32/','/store2/pub-crawl-28/'])it('protects current SPA/production location '+pathname,()=>assert.equal(productRequestUrl(config,path,{}, {...context,pathname}),original));
 for(const key of ['restUrl','baseUrl','siteUrl','path','publicProductReadUrl'])it('fails closed for missing/foreign config '+key,()=>{assert.equal(productRequestUrl({...config,[key]:undefined},path,{},context),`${key==='restUrl'?undefined:config.restUrl}${path}`);assert.equal(productRequestUrl({...config,[key]:'https://other.example/'},path,{},context),`${key==='restUrl'?'https://other.example/':config.restUrl}${path}`);});
 it('keeps unreviewed cookies, unavailable cookie access and foreign origins on the original route',()=>{for(const changed of [{getCookie:()=> '_ga_unreviewed=fixture'},{getCookie:()=>{throw Error('blocked');}},{getCookie:undefined},{origin:'https://other.example'}])assert.equal(productRequestUrl(config,path,{}, {...context,...changed}),original);});
 it('retains the original URL when an older cached page has no pilot key',()=>{const old={...config};delete old.publicProductReadUrl;assert.equal(productRequestUrl(old,path,{},context),original);});
 it('keeps the existing empty-cookie request credentials unchanged',()=>assert.deepEqual(publicProductRequest(config,path,{},context),{url:config.publicProductReadUrl}));
 for(const cookies of ['ktk_consent_staging_v1=%7B%22purposes%22%3A%7B%221%22%3Atrue%7D%7D','ktk_consent_staging_choice_v1=1','ktk_consent_staging_choice_v1=1; ktk_consent_staging_v1=encoded=with=equals','_ga=fixture','_ga_58KDXF12R8=fixture','_fbp=fixture','_gcl_au=fixture','ktk_consent_staging_choice_v1=1; ktk_consent_staging_v1=fixture; _ga=fixture; _ga_58KDXF12R8=fixture; _fbp=fixture; _gcl_au=fixture'])it('reads public data anonymously with only reviewed preference/measurement cookies: '+cookies.split('=')[0],()=>assert.deepEqual(publicProductRequest(config,path,{}, {...context,getCookie:()=>cookies}),{url:config.publicProductReadUrl,credentials:'omit'}));
 for(const cookies of ['wordpress_logged_in_fixture=1','PHPSESSID=fixture','cf_clearance=fixture','__cf_bm=fixture','_ga_unreviewed=fixture','_fbp_extra=fixture','_ga_83YXQK49KB=fixture','ktk_consent_staging_v1=fixture; other=value','ktk_consent_staging_v1=one; ktk_consent_staging_v1=two','ktk_consent_staging_v1x=fixture','KTK_CONSENT_STAGING_V1=fixture','ktk_consent_staging_v1 =fixture','ktk_consent_staging_v1',';ktk_consent_staging_v1=fixture','ktk_consent_staging_v1=fixture\n','ktk_consent_staging_v1='+ 'x'.repeat(16384),undefined,null,{}])it('retains original credentials and route for unknown/auth/malformed cookies: '+String(cookies).slice(0,75),()=>assert.deepEqual(publicProductRequest(config,path,{}, {...context,getCookie:()=>cookies}),{url:original}));
 for(const options of [{headers:{Authorization:'fixture'}},{headers:{'X-WP-Nonce':'fixture'}},{body:{}},{body:null},{credentials:'include'},{nonce:'fixture'},{cache:'force-cache'}])it('does not anonymise explicit request options '+Object.keys(options)[0],()=>assert.deepEqual(publicProductRequest(config,path,options,{...context,getCookie:()=> 'ktk_consent_staging_choice_v1=1'}),{url:original}));
 it('makes one atomic cookie decision without mutating cookie values, config or options',()=>{let calls=0;const options={signal:{current:true}},before=JSON.stringify({config,options});const result=publicProductRequest(config,path,options,{...context,getCookie:()=> ++calls===1?'ktk_consent_staging_choice_v1=1':'wordpress_logged_in_fixture=1'});assert.deepEqual(result,{url:config.publicProductReadUrl,credentials:'omit'});assert.equal(calls,1);assert.equal(JSON.stringify({config,options}),before);});
});

describe('NYE empty-cookie public read',()=>{
 const slug='nye-pub-crawl-32';
 const nye={...config,path:slug,publicProductReadUrl:`https://krawlthroughkrakow.com/staging/store2/${slug}/data.json`};
 const requestPath=`/products/${slug}`,rest=nye.restUrl+requestPath;
 const page={...context,pathname:`/staging/store2/${slug}/`};
 it('uses the exact alias for an initial anonymous NYE document without overriding credentials',()=>{
  const options={signal:{current:true}},before=JSON.stringify({nye,options,page});let calls=0;
  assert.deepEqual(publicProductRequest(nye,requestPath,options,{...page,getCookie:()=>{calls++;return'';}}),{url:nye.publicProductReadUrl});
  assert.equal(calls,1);assert.equal(JSON.stringify({nye,options,page}),before);
  assert.deepEqual(publicProductRequest(nye,requestPath,{}, {...page,pathname:page.pathname.slice(0,-1)}),{url:nye.publicProductReadUrl});
 });
 for(const cookie of ['_ga=fixture','_fbp=fixture','ktk_consent_staging_v1=fixture','ktk_consent_staging_choice_v1=1','wordpress_logged_in_fixture=1','PHPSESSID=fixture','cf_clearance=fixture','__cf_bm=fixture','_gcl_au=fixture','unknown=value',' ',';','bad','x=one; x=two',null,undefined,{}])it('retains the original NYE API and credentials for cookie context '+String(cookie),()=>{
  assert.deepEqual(publicProductRequest(nye,requestPath,{}, {...page,getCookie:()=>cookie}),{url:rest});
 });
 for(const method of ['POST','PUT','PATCH','DELETE','HEAD','OPTIONS'])it('does not redirect NYE '+method,()=>assert.deepEqual(publicProductRequest(nye,requestPath,{method},page),{url:rest}));
 for(const pathname of ['/store2/nye-pub-crawl-32/','/staging/store2/pub-crawl-28/','/staging/store2/cart/','/staging/store2/checkout/','/staging/store2/'])it('protects another document '+pathname,()=>assert.deepEqual(publicProductRequest(nye,requestPath,{}, {...page,pathname}),{url:rest}));
 for(const key of ['path','publicProductReadUrl','restUrl','baseUrl','siteUrl'])it('fails closed for missing/foreign NYE '+key,()=>{
  for(const value of [undefined,'https://other.example/']){
   const changed={...nye,[key]:value};assert.deepEqual(publicProductRequest(changed,requestPath,{},page),{url:`${changed.restUrl}${requestPath}`});
  }
 });
 for(const options of [{headers:{Authorization:'fixture'}},{headers:{'X-WP-Nonce':'fixture'}},{body:null},{credentials:'include'},{cache:'force-cache'}])it('preserves explicit NYE request options '+Object.keys(options)[0],()=>assert.deepEqual(publicProductRequest(nye,requestPath,options,page),{url:rest}));
 it('preserves production and other product reads without accessing their cookie jars',()=>{
  const closed={...page,getCookie:()=>{throw Error('must not inspect');}};
  for(const product of ['beauty-the-beast-31','pub-crawl-28','nye-pub-crawl-320'])assert.deepEqual(publicProductRequest(nye,`/products/${product}`,{},closed),{url:nye.restUrl+`/products/${product}`});
  const production={...nye,restUrl:nye.restUrl.replace('/staging/','/'),baseUrl:nye.baseUrl.replace('/staging/','/'),siteUrl:'https://krawlthroughkrakow.com/'};
  assert.deepEqual(publicProductRequest(production,requestPath,{},closed),{url:production.restUrl+requestPath});
 });
});


describe('validated public initial/current route matrix',()=>{
 const known=JSON.parse(readFileSync(new URL('../../../../../../tools/tests/storefront-product-presentation-routes.json',import.meta.url),'utf8'));
 const identities=['',...known];
 it('binds all25 initial public documents to their current public SPA metadata GET without changing cookies or source config',()=>{
  assert.equal(known.length,24);
  for(const initial of identities)for(const target of identities){
   const sourcePage='/staging/store2'+(initial?'/'+initial:''),page='/staging/store2'+(target?'/'+target:''),requestPath='/products'+(target?'/'+target:'');
   const cfg={...config,path:initial,publicProductReadUrl:'https://krawlthroughkrakow.com'+sourcePage+'/data.json'},ctx={...context,pathname:page+'/'},url='https://krawlthroughkrakow.com'+page+'/data.json',original=cfg.restUrl+requestPath,options={signal:{current:true}},before=JSON.stringify({cfg,options,ctx});let reads=0;
   assert.deepEqual(publicProductRequest(cfg,requestPath,options,{...ctx,getCookie:()=>{reads++;return'';}}),{url});assert.equal(reads,1);assert.equal(JSON.stringify({cfg,options,ctx}),before);
   assert.deepEqual(publicProductRequest(cfg,requestPath,{}, {...ctx,pathname:page}),{url});
   const legacy=initial==='pub-crawl-28'&&target===initial;
   assert.deepEqual(publicProductRequest(cfg,requestPath,{}, {...ctx,getCookie:()=> 'ktk_consent_staging_v1=fixture'}),legacy?{url,credentials:'omit'}:{url:original});
  }
 });
 it('leaves private/unknown initial pages, non-GET operations, foreign source keys and private current routes exact',()=>{
  for(const target of identities){const page='/staging/store2'+(target?'/'+target:''),requestPath='/products'+(target?'/'+target:''),cfg={...config,path:'',publicProductReadUrl:'https://krawlthroughkrakow.com/staging/store2/data.json'},ctx={...context,pathname:page+'/',getCookie:()=>{throw Error('must not inspect this private context');}},original=cfg.restUrl+requestPath;
   for(const initial of['cart','checkout','checkout/success','future-product-999',undefined])assert.deepEqual(publicProductRequest({...cfg,path:initial},requestPath,{},ctx),{url:original});
   for(const pathname of['/staging/store2/cart/','/staging/store2/checkout/','/store2/'+target+'/'])assert.deepEqual(publicProductRequest(cfg,requestPath,{}, {...ctx,pathname}),{url:original});
   for(const method of['POST','PATCH','DELETE','HEAD','OPTIONS'])assert.deepEqual(publicProductRequest(cfg,requestPath,{method},ctx),{url:original});
   assert.deepEqual(publicProductRequest({...cfg,publicProductReadUrl:cfg.publicProductReadUrl+'?private=1'},requestPath,{},ctx),{url:original});
  }
 });
});
