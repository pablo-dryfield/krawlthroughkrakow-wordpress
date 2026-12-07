import test from 'node:test';
import assert from 'node:assert/strict';
import {NYE_LAB_TARGETS as urls,nyeLabTargets,nyeLabClassification as classify,assessNyeLab} from '../nye-lab-policy.mjs';
test('only fixed staging and production navigation targets are accepted',()=>{
 assert.throws(()=>classify('https://krawlthroughkrakow.com/contact/','GET','document','https://krawlthroughkrakow.com/contact/'),/Fixed staging or production/);
 assert.equal(classify(urls.nye,'GET','document',urls.nye),'allowed');
 assert.equal(classify('https://krawlthroughkrakow.com/','GET','document',urls.nye),'blocked-unknown');
});
test('production measurement is explicit and retains every write/collection boundary',()=>{
 assert.deepEqual(nyeLabTargets(),urls);
 const prod=nyeLabTargets('production');
 assert.equal(prod.home,'https://krawlthroughkrakow.com/');
 assert.equal(prod.nye,'https://krawlthroughkrakow.com/new-years-eve/');
 for(const environment of ['__proto__','constructor','https://example.com','Production',''])assert.throws(()=>nyeLabTargets(environment),/Fixed staging or production environment/);
 for(const target of Object.values(prod)){
  assert.equal(classify(target,'GET','document',target),'allowed');
  assert.equal(classify(urls.nye,'GET','document',target),'blocked-unknown');
  for(const method of ['POST','PUT','PATCH','DELETE','OPTIONS'])assert.equal(classify(target,method,'fetch',target),'blocked-write');
  assert.equal(classify('https://www.facebook.com/tr/?id=test','GET','image',target),'blocked-collection');
  assert.equal(classify('https://krawlthroughkrakow.com/wp-json/ktk-storefront/v1/orders/1','GET','fetch',target),'blocked-dynamic');
 }
});
test('mutations, collections and unknown dynamic requests are blocked',()=>{
 for(const method of ['POST','PUT','PATCH','DELETE','OPTIONS'])assert.equal(classify(urls.nye,method,'fetch',urls.nye),'blocked-write');
 for(const type of ['fetch','xhr','ping','eventsource','websocket'])assert.equal(classify('https://krawlthroughkrakow.com/9z78/gs/ccm/collect?test=1','GET',type,urls.nye),'blocked-dynamic');
 assert.equal(classify('https://www.facebook.com/tr/?id=test','GET','image',urls.nye),'blocked-collection');
 assert.equal(classify('https://krawlthroughkrakow.com/wp-json/ktk-storefront/v1/orders/1','GET','fetch',urls.nye),'blocked-dynamic');
});
test('existing SDK and owned static resources remain allowed',()=>{
 assert.equal(classify('https://krawlthroughkrakow.com/9z78/','GET','script',urls.nye),'allowed');
 assert.equal(classify('https://krawlthroughkrakow.com/9z78/?fps=fe','GET','script',urls.nye),'allowed');
 assert.equal(classify('https://www.googletagmanager.com/gtag/js?id=AW-test','GET','script',urls.nye),'allowed');
 assert.equal(classify('https://krawlthroughkrakow.com/staging/wp-content/mu-plugins/ktk-consent-assets/consent.js?v=1','GET','script',urls.nye),'allowed');
 assert.equal(classify('https://krawlthroughkrakow.com/staging/wp-json/ktk-storefront/v1/products/nye-pub-crawl-32','GET','fetch',urls.nye),'allowed-readonly-api');
});

test('real static Cloudflare SDK is measured without enabling RUM or neighboring endpoints',()=>{
 const sdk='https://static.cloudflareinsights.com/beacon.min.js/vce701823e78c4301a35b7e07294d87301792088814092';
 for(const env of['staging','production'])for(const target of Object.values(nyeLabTargets(env))){
  for(const method of['GET','HEAD'])assert.equal(classify(sdk,method,'script',target),'allowed');
  for(const method of['POST','PUT','PATCH','DELETE','OPTIONS'])assert.equal(classify(sdk,method,'script',target),'blocked-write');
  for(const suffix of['?collect=1','#fragment','/extra'])assert(!classify(sdk+suffix,'GET','script',target).startsWith('allowed'));
  for(const type of['fetch','xhr','ping','image','document'])assert(!classify(sdk,'GET',type,target).startsWith('allowed'));
  for(const method of['GET','POST'])for(const type of['fetch','xhr','ping'])assert(!classify('https://krawlthroughkrakow.com/cdn-cgi/rum',method,type,target).startsWith('allowed'));
 }
});
const rows=()=>['mobile','desktop'].flatMap(device=>['home','nye'].flatMap(route=>[1,2,3].map(run=>({device,route,run,score:99,LCP:1000,FCP:500,TBT:50,CLS:0,bytes:500000,benchmark:1900}))));
test('frozen assessment requires every sample and retains failed targets',()=>{
 assert(assessNyeLab(rows()).passed);assert.throws(()=>assessNyeLab(rows().slice(1)),/Three unique/);
 const slower=rows();for(const r of slower)if(r.device==='mobile'&&r.route==='nye')r.LCP=3000;
 const result=assessNyeLab(slower);assert(!result.passed);assert(result.checks.some(c=>c.device==='mobile'&&c.metric==='LCP'&&!c.pass));
 const shifted=rows();for(const r of shifted)if(r.device==='mobile'&&r.route==='nye')r.CLS=.01;
 assert(!assessNyeLab(shifted).passed);
});


test('observed gateway telemetry images remain blocked without masking unknown dependencies',()=>{
 for(const env of['staging','production'])for(const target of Object.values(nyeLabTargets(env))){
  for(const method of['GET','HEAD'])assert.equal(classify('https://krawlthroughkrakow.com/9z78/td?id=AW-test&v=3&t=t&seq=1',method,'image',target),'blocked-collection');
  for(const method of['POST','PUT','PATCH','DELETE','OPTIONS'])assert.equal(classify('https://krawlthroughkrakow.com/9z78/td',method,'image',target),'blocked-write');
  for(const url of['https://foreign.test/9z78/td','https://krawlthroughkrakow.com/9z78/td/','https://krawlthroughkrakow.com/9z78/td-other'])assert.equal(classify(url,'GET','image',target),'blocked-unknown');
  assert.equal(classify('https://krawlthroughkrakow.com/9z78/td','GET','script',target),'blocked-unknown');
 }
});

test('observed endpoint56 diagnostic images stay blocked under the exact gateway path',()=>{
 for(const env of['staging','production'])for(const target of Object.values(nyeLabTargets(env))){
  for(const method of['GET','HEAD'])assert.equal(classify('https://krawlthroughkrakow.com/9z78/a?id=AW-test&z=0',method,'image',target),'blocked-collection');
  for(const method of['POST','PUT','PATCH','DELETE','OPTIONS'])assert.equal(classify('https://krawlthroughkrakow.com/9z78/a',method,'image',target),'blocked-write');
  for(const url of['https://foreign.test/9z78/a','https://krawlthroughkrakow.com/9z78/a/','https://krawlthroughkrakow.com/9z78/a-new','http://krawlthroughkrakow.com/9z78/a','https://krawlthroughkrakow.com:8443/9z78/a'])assert.equal(classify(url,'GET','image',target),'blocked-unknown');
  for(const type of['script','stylesheet','font','document'])assert.equal(classify('https://krawlthroughkrakow.com/9z78/a','GET',type,target),'blocked-unknown');
 }
});


test('direct Google destination diagnostic image remains blocked, with neighboring assets still unknown',()=>{
 for(const env of['staging','production'])for(const target of Object.values(nyeLabTargets(env))){
  for(const method of['GET','HEAD'])assert.equal(classify('https://www.googletagmanager.com/td?id=AW-test&v=3&t=t&seq=1',method,'image',target),'blocked-collection');
  for(const method of['POST','PUT','PATCH','DELETE','OPTIONS'])assert.equal(classify('https://www.googletagmanager.com/td',method,'image',target),'blocked-write');
  for(const url of['https://foreign.test/td','https://www.googletagmanager.com/td/','https://www.googletagmanager.com/td-other','http://www.googletagmanager.com/td','https://www.googletagmanager.com:8443/td'])assert.equal(classify(url,'GET','image',target),'blocked-unknown');
  for(const type of['script','stylesheet','font','document'])assert.equal(classify('https://www.googletagmanager.com/td','GET',type,target),'blocked-unknown');
  for(const type of['fetch','xhr','ping'])assert.equal(classify('https://www.googletagmanager.com/td','GET',type,target),'blocked-dynamic');
 }
});
