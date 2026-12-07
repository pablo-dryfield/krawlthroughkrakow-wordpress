import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {publicLabPaths,createSiteLabPolicy,assessSiteLab,FORM_TOKEN_KEYS} from '../site-lab-policy.mjs';
import {staticAssetFailure,publicAssetBodyMarkers} from '../site-asset-diagnostics.mjs';
import publicProducts from './storefront-product-presentation-routes.json' with {type:'json'};
const inventory=JSON.parse(await readFile(new URL('../../docs/seo/site-speed-seo-2026-12-04/progress.json',import.meta.url)));

test('all25 exact public staging metadata aliases are confined to their own selected document',()=>{
 assert.equal(publicProducts.length,24);
 const selected=['/store2/',...publicProducts.map(slug=>'/store2/'+slug+'/')];
 for(const path of selected){
  const p=createSiteLabPolicy(inventory,'staging',path),url=p.page+'data.json';
  for(const method of['GET','HEAD'])for(const type of['fetch','xhr'])assert.equal(p.classify(url,method,type,p.page),'allowed-readonly-api');
  for(const method of['POST','PUT','PATCH','DELETE','OPTIONS'])assert.equal(p.classify(url,method,'fetch',p.page),'blocked-write');
  for(const type of['script','image','stylesheet','font','ping','eventsource','websocket','document'])assert.match(p.classify(url,'GET',type,p.page),/^blocked/);
  for(const changed of[url+'?x=1',url+'#fragment',url+'/',url.replace('/staging/','/'),url.replace('https:','http:'),url.replace('krawlthroughkrakow.com','foreign.test')])assert.match(p.classify(changed,'GET','fetch',p.page),/^blocked/);
  assert.match(p.classify(url,'GET','fetch',p.home),/^blocked/);
  for(const otherPath of selected.filter(other=>other!==path)){
   const other=createSiteLabPolicy(inventory,'staging',otherPath);assert.match(other.classify(url,'GET','fetch',other.page),/^blocked/);
  }
  const production=createSiteLabPolicy(inventory,'production',path);assert.match(production.classify(url,'GET','fetch',production.page),/^blocked/);
 }
});

test('production metadata aliases admit only their selected public read, with all write and cross-environment boundaries retained',()=>{
 const selected=['/store2/',...publicProducts.map(slug=>'/store2/'+slug+'/')];
 for(const path of selected){
  const p=createSiteLabPolicy(inventory,'production',path),url=p.page+'data.json';
  for(const method of['GET','HEAD'])for(const type of['fetch','xhr'])assert.equal(p.classify(url,method,type,p.page),'allowed-readonly-api');
  for(const method of['POST','PUT','PATCH','DELETE','OPTIONS'])assert.equal(p.classify(url,method,'fetch',p.page),'blocked-write');
  for(const type of['script','image','document','ping','eventsource','websocket'])assert.match(p.classify(url,'GET',type,p.page),/^blocked/);
  for(const changed of[url+'?x=1',url+'#fragment',url+'/',url.replace('/store2/','/staging/store2/'),url.replace('https:','http:'),url.replace('krawlthroughkrakow.com','foreign.test')])assert.match(p.classify(changed,'GET','fetch',p.page),/^blocked/);
  assert.match(p.classify(url,'GET','fetch',p.home),/^blocked/);
  for(const otherPath of selected.filter(other=>other!==path)){
   const other=createSiteLabPolicy(inventory,'production',otherPath);assert.match(other.classify(url,'GET','fetch',other.page),/^blocked/);
  }
 }
});

test('static HTML impostors and failed images are diagnosed without retaining cookies or query secrets',()=>{
 const url='https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/assets/storefront.js?token=private';
 const d=staticAssetFailure(url,'script',200,{'Content-Type':'text/html','CF-Ray':'public-colo','Set-Cookie':'must not retain'},{Accept:'*/*',Cookie:'must not retain',Authorization:'must not retain'});
 assert.equal(d.url,url.split('?')[0]);assert.equal(d.status,200);assert.deepEqual(d.headers,{'content-type':'text/html','cf-ray':'public-colo'});assert.deepEqual(d.requestHeaders,{accept:'*/*'});
 assert.equal(staticAssetFailure(url,'script',200,{'content-type':'application/javascript; charset=utf-8'}),null);
 assert.equal(staticAssetFailure(url,'stylesheet',200,{'content-type':'text/css'}),null);
 assert.equal(staticAssetFailure(url,'image',200,{'content-type':'image/avif'}),null);
 assert.equal(staticAssetFailure(url,'font',200,{'content-type':'font/woff2'}),null);
 assert.equal(staticAssetFailure(url,'image',415,{'content-type':'text/html'}).status,415);
 for(const raw of ['https://evil.test/image.avif','https://krawlthroughkrakow.com/wp-content/file.js','https://krawlthroughkrakow.com/staging/wp-admin/admin-ajax.php',':invalid'])assert.equal(staticAssetFailure(raw,'script',500,{}),null);
 assert.equal(staticAssetFailure(url,'fetch',500,{}),null);
 assert.deepEqual(publicAssetBodyMarkers('<h1>Imunify360</h1> secret-cookie=never-retain'),['Imunify360','imunify']);
});

test('challenge diagnostics expose only fixed public markers and never arbitrary challenge data',()=>{
 const body='<!DOCTYPE html><html><title>One moment, please: private-title-token</title><script src="/private-token?secret=hidden">opaque-secret</script><p>Enable JavaScript</p></html>';
 assert.deepEqual(publicAssetBodyMarkers(body),['<!doctype html','<html','<title','One moment, please','Enable JavaScript']);
 assert.deepEqual(publicAssetBodyMarkers('<title>private-title-token</title>'),['<title']);
 assert.deepEqual(publicAssetBodyMarkers('opaque-secret'),[]);
 assert.deepEqual(publicAssetBodyMarkers('<html><title>Making sure you are not a bot!</title>'),['<html','<title','Making sure you','not a bot']);
});
test('all143 final public destinations are available; aliases cannot add an arbitrary target',()=>{
 const paths=publicLabPaths(inventory);assert.equal(paths.size,143);
 for(const path of paths)for(const env of['staging','production']){
  const p=createSiteLabPolicy(inventory,env,path);assert.equal(new URL(p.page).pathname,(env==='staging'?'/staging':'')+path);
  assert.equal(p.classify(p.page,'GET','document',p.page),'allowed-document');
  assert.equal(p.classify(p.page+'?x=1','GET','document',p.page),'blocked-document');
 }
 for(const path of['/store/','/store2/checkout/','/wp-admin/','/staging/','//evil.test/','/contact/?x=1','/contact/#x','/store2/pub-crawl-28','/unknown/'])assert.throws(()=>createSiteLabPolicy(inventory,'staging',path));
 for(const env of['__proto__','constructor','',null,'https://evil.test'])assert.throws(()=>createSiteLabPolicy(inventory,env,'/store2/'));
});
test('malformed or unsafe inventory destinations fail closed',()=>{
 for(const url of['https://evil.test/','https://user:pass@krawlthroughkrakow.com/','https://krawlthroughkrakow.com/staging/','https://krawlthroughkrakow.com/wp-login.php/','https://krawlthroughkrakow.com/store2/checkout/','https://krawlthroughkrakow.com/?x=1','https://krawlthroughkrakow.com/#x','https://krawlthroughkrakow.com/%2e%2e/wp-admin/']){
  const copy=structuredClone(inventory);copy.routes[0].baselineHTML.finalURL=url;assert.throws(()=>publicLabPaths(copy),/Unsafe/);
 }
 const short=structuredClone(inventory);short.routes.pop();assert.throws(()=>publicLabPaths(short),/Complete/);
});
test('all writes, private APIs, cross-environment and query API reads remain blocked',()=>{
 const p=createSiteLabPolicy(inventory,'staging','/store2/');
 for(const method of['POST','PUT','PATCH','DELETE','OPTIONS'])for(const type of['document','fetch','xhr','script'])assert.equal(p.classify(p.page,method,type,p.page),'blocked-write');
 for(const path of['orders/1','quote','availability/28','customer','products?secret=1'])assert.match(p.classify('https://krawlthroughkrakow.com/staging/wp-json/ktk-storefront/v1/'+path,'GET','fetch',p.page),/^blocked/);
 assert.match(p.classify('https://krawlthroughkrakow.com/wp-json/ktk-storefront/v1/products','GET','fetch',p.page),/^blocked/);
 for(const path of['config','products','products/pub-crawl-28'])assert.equal(p.classify('https://krawlthroughkrakow.com/staging/wp-json/ktk-storefront/v1/'+path,'GET','fetch',p.page),'allowed-readonly-api');
 assert.throws(()=>p.classify(p.page,'GET','document','https://evil.test'),/Selected/);
});
test('collection remains blocked while actual Google code and owned static images/fonts load',()=>{
 const p=createSiteLabPolicy(inventory,'staging','/store2/');
 for(const [url,type]of[['https://www.facebook.com/tr/?id=test','image'],['https://krawlthroughkrakow.com/9z78/gs/ccm/collect?test=1','fetch']])assert.match(p.classify(url,'GET',type,p.page),/^blocked/);
 for(const [url,type]of[['https://krawlthroughkrakow.com/9z78/','script'],['https://www.googletagmanager.com/gtag/js?id=AW-test','script'],['https://media.krawlthroughkrakow.com/products/28/01-test.jpg','image'],['data:font/woff2;base64,dGVzdA==','font']])assert.match(p.classify(url,'GET',type,p.page),/^allowed/);
 assert.match(p.classify('https://user:pass@media.krawlthroughkrakow.com/x.jpg','GET','image',p.page),/^blocked/);
});
test('only the seven exact existing form-token GET shapes are allowed',()=>{
 const p=createSiteLabPolicy(inventory,'staging','/contact/');
 for(const key of FORM_TOKEN_KEYS){const url='https://krawlthroughkrakow.com/staging/wp-admin/admin-ajax.php?action=ktk_pages_form_token&route_key='+key+'&form_index=0';assert.equal(p.classify(url,'GET','fetch',p.page),'allowed-form-token-read');
  for(const changed of[url+'&action=ktk_pages_form_token',url+'&x=1',url.replace('form_index=0','form_index=1'),url.replace(key,'unknown'),url.replace('ktk_pages_form_token','ktk_pages_contact'),url.replace('/staging/','/')])assert.match(p.classify(changed,'GET','fetch',p.page),/^blocked/);
  assert.equal(p.classify(url,'POST','fetch',p.page),'blocked-write');
 }
});
const rows=()=>['mobile','desktop'].flatMap(device=>['home','page'].flatMap(route=>[1,2,3].map(run=>({device,route,run,score:99,LCP:1000,FCP:500,TBT:50,CLS:0,bytes:500000,benchmark:1900}))));
test('only the exact staging product JSON read is allowed on its selected product document',()=>{
 const url='https://krawlthroughkrakow.com/staging/store2/pub-crawl-28/data.json';
 const p=createSiteLabPolicy(inventory,'staging','/store2/pub-crawl-28/');
 for(const method of['GET','HEAD'])for(const type of['fetch','xhr'])assert.equal(p.classify(url,method,type,p.page),'allowed-readonly-api');
 for(const method of['POST','PUT','PATCH','DELETE','OPTIONS'])assert.equal(p.classify(url,method,'fetch',p.page),'blocked-write');
 for(const type of['script','image','stylesheet','font','ping','eventsource','websocket'])assert.match(p.classify(url,'GET',type,p.page),/^blocked/);
 for(const other of[url+'?x=1',url+'?x=',url.replace('/data.json','/data.json/'),url.replace('pub-crawl-28','nye-pub-crawl-32'),url.replace('/staging/','/'),url.replace('https://krawlthroughkrakow.com','https://foreign.test'),url.replace('https:','http:')])assert.match(p.classify(other,'GET','fetch',p.page),/^blocked/);
 assert.match(p.classify(url,'GET','fetch',p.home),/^blocked/);
 for(const env of['staging','production'])for(const path of publicLabPaths(inventory)){
  if(env==='staging'&&path==='/store2/pub-crawl-28/')continue;
  const other=createSiteLabPolicy(inventory,env,path);assert.match(other.classify(url,'GET','fetch',other.page),/^blocked/);
 }
});
test('NYE alias is an exact read only on its selected staging product, never another page or collection',()=>{
 const url='https://krawlthroughkrakow.com/staging/store2/nye-pub-crawl-32/data.json';
 const p=createSiteLabPolicy(inventory,'staging','/store2/nye-pub-crawl-32/');
 for(const method of['GET','HEAD'])for(const type of['fetch','xhr'])assert.equal(p.classify(url,method,type,p.page),'allowed-readonly-api');
 for(const method of['POST','PUT','PATCH','DELETE','OPTIONS'])assert.equal(p.classify(url,method,'fetch',p.page),'blocked-write');
 for(const type of['document','script','image','stylesheet','font','ping','eventsource','websocket'])assert.match(p.classify(url,'GET',type,p.page),/^blocked/);
 for(const other of[url+'?x=1',url+'?',url+'#x',url+'#',url+'/',url.replace('32','33'),url.replace('nye-pub-crawl-32','pub-crawl-28'),url.replace('/staging/','/'),url.replace('https://krawlthroughkrakow.com','https://foreign.test'),url.replace('https:','http:'),url.replace('https://','https://user:pass@')])assert.match(p.classify(other,'GET','fetch',p.page),/^blocked/);
 assert.match(p.classify(url,'GET','fetch',p.home),/^blocked/);
 for(const env of['staging','production'])for(const path of publicLabPaths(inventory)){
  if(env==='staging'&&path==='/store2/nye-pub-crawl-32/')continue;
  const other=createSiteLabPolicy(inventory,env,path);assert.match(other.classify(url,'GET','fetch',other.page),/^blocked/);
 }
});

test('assessment requires all twelve unique samples and preserves absolute/relative failures',()=>{
 assert(assessSiteLab(rows()).passed);assert.throws(()=>assessSiteLab(rows().slice(1)),/twelve/);
 const dup=rows();dup[0]=dup[1];assert.throws(()=>assessSiteLab(dup),/unique/);
 const slower=rows();for(const r of slower)if(r.route==='page'){r.LCP=3000;r.TBT=300;r.CLS=.2;r.score=80;}
 const a=assessSiteLab(slower);assert(!a.passed);assert(a.checks.every(r=>!r.pass));assert(Object.values(a.absoluteMobileAims).every(p=>!p));
 const bad=rows();bad[0].bytes=NaN;assert.throws(()=>assessSiteLab(bad),/Finite/);
});


test('gateway telemetry is blocked on every selected public page and is never a static dependency',()=>{
 for(const env of['staging','production'])for(const path of publicLabPaths(inventory)){
  const p=createSiteLabPolicy(inventory,env,path);
  assert.equal(p.classify('https://krawlthroughkrakow.com/9z78/td?id=test&seq=1','GET','image',p.page),'blocked-collection');
  assert.equal(p.classify('https://krawlthroughkrakow.com/9z78/td','POST','image',p.page),'blocked-write');
  assert.equal(p.classify('https://krawlthroughkrakow.com/9z78/td-new','GET','image',p.page),'blocked-unknown');
  assert.equal(p.classify('https://krawlthroughkrakow.com/9z78/a?id=test&z=0','GET','image',p.page),'blocked-collection');
  assert.equal(p.classify('https://krawlthroughkrakow.com/9z78/a','POST','image',p.page),'blocked-write');
  assert.equal(p.classify('https://krawlthroughkrakow.com/9z78/a','GET','script',p.page),'blocked-unknown');
  assert.equal(p.classify('https://krawlthroughkrakow.com/9z78/a-new','GET','image',p.page),'blocked-unknown');
 }
});


test('only the three published Bubble Football photos are admitted as images on their own declared product',()=>{
 const p=createSiteLabPolicy(inventory,'staging','/store2/bubble-football-43/');
 const urls=['4185643684','4185643685','4185643686'].map(id=>'https://d2j6dbq0eux0bg.cloudfront.net/images/100323031/products/637225330/'+id+'.jpg');
 for(const url of urls){
  for(const method of['GET','HEAD'])assert.equal(p.classify(url,method,'image',p.page),'allowed-reviewed-gallery-image');
  for(const method of['POST','PUT','PATCH','DELETE'])assert.equal(p.classify(url,method,'image',p.page),'blocked-write');
  for(const type of['fetch','xhr','script','stylesheet','document'])assert.match(p.classify(url,'GET',type,p.page),/^blocked/);
  for(const altered of[url+'?collect=1',url+'#fragment',url.replace('.net/','.net:444/'),url.replace('4185643684','9999999999'),url.replace('https:','http:'),url.replace('https://','https://user:pass@')])if(!urls.includes(altered))assert.match(p.classify(altered,'GET','image',p.page),/^blocked/);
  for(const path of['/','/store2/','/store2/pub-crawl-28/','/store2/nye-pub-crawl-32/','/store2/airport-transfer-42/']){const other=createSiteLabPolicy(inventory,'staging',path);assert.match(other.classify(url,'GET','image',other.page),/^blocked/);}
 }
 for(const url of['https://app.ecwid.com/script.js','https://app.ecwid.com/api/v3/store/1','https://d2j6dbq0eux0bg.cloudfront.net/collect','https://www.facebook.com/tr/'])assert.match(p.classify(url,'GET','image',p.page),/^blocked/);
});
