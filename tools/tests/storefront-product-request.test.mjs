import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {inverseProductHeadCatalog,inverseProductHeadRoot,inverseProductHeadView} from '../product-head-source-inverse.mjs';
const fixture=fileURLToPath(new URL('./storefront-product-request-fixture.php',import.meta.url));
function run(cases){
 const result=JSON.parse(execFileSync(process.env.PHP_BINARY||'php',[fixture],{input:JSON.stringify(cases),encoding:'utf8'}));
 assert.deepEqual(result.requests,[]);assert.deepEqual(result.transients,[]);
 for(const row of result.rows)assert(row.inputsExact);
 return result.rows;
}
const keys=['utm_source','utm_medium','utm_campaign','utm_id','utm_term','utm_content','ad_id','gclid','gbraid','wbraid','fbclid'];
function forms(cases){
 const path=fileURLToPath(new URL('./storefront-product-forms-fixture.php',import.meta.url));
 const result=JSON.parse(execFileSync(process.env.PHP_BINARY||'php',[path],{input:JSON.stringify(cases),encoding:'utf8'}));
 assert.deepEqual(result.requests,[]);assert.deepEqual(result.transients,[]);
 for(const row of result.rows){assert(row.idempotent);assert(row.registrationsAndInputsExact);}
 return result.rows;
}
test('campaign-first Pub Crawl retains the clean empty-form dequeue without deleting dependencies',()=>{
 const cases=[{},...keys.map(key=>({raw:key+'=fixture'})),{raw:'utm_source=google&utm_medium=cpc&ad_id=9876543210123456789'},
  {raw:'gclid=fixture',queue:['ktk-storefront','iubenda-forms','another-consumer']}];
 const rows=forms(cases);
 for(let i=0;i<rows.length;i++){assert(rows[i].removed);assert.deepEqual(rows[i].queue,i===rows.length-1?['ktk-storefront','another-consumer']:['ktk-storefront']);}
});
test('ambiguous and private campaign requests retain the registered legacy integration',()=>{
 const cases=[{raw:'utm_source=x&utm_source=y'},{raw:'book=1'},{raw:'gclid=fixture',cookies:{saved:'1'}},
  {raw:'gclid=fixture',server:{HTTP_AUTHORIZATION:'0'}},{raw:'gclid=fixture',server:{HTTP_ORIGIN:'https://example.com'}},
  {raw:'gclid=fixture',server:{REQUEST_METHOD:'POST'}},{raw:'gclid=fixture',slug:'nye-pub-crawl-32'},
  {raw:'gclid=fixture',home:'https://krawlthroughkrakow.com/'},{raw:'gclid=fixture',admin:true},{raw:'gclid=fixture',logged:true}];
 for(const row of forms(cases)){assert(!row.removed);assert.deepEqual(row.queue,['ktk-storefront','iubenda-forms']);}
});
test('nonempty or changed integration and unavailable consent retain all original queues',()=>{
 const cases=[{asset:{extra:{data:'var iubFormParams = ["real-form"];',group:1}}},{asset:{ver:'new-version'}},
  {asset:{deps:['different']}},{asset:{src:'https://example.com/changed.js'}},{consentScopeMissing:true},{consentBundleMissing:true},
  {queue:['ktk-storefront','iubenda-forms','iubenda-cons-cdn']},{queue:['ktk-storefront','iubenda-forms','iubenda-cons']}];
 for(const raw of ['','gclid=fixture'])for(const row of forms(cases.map(c=>({...c,raw}))))assert(!row.removed);
});
test('known empty integration also omits its two late footer transports without rewriting registries or queues',()=>{
 for(const raw of ['','gclid=fixture','utm_source=google&ad_id=9876543210123456789']){
  const [row]=forms([{raw,footer:true}]);assert(row.removed);assert.deepEqual(row.footer.after,['ktk-storefront']);assert(row.footer.stateExact&&row.footer.idempotent);
 }
});
test('late real forms, dependency consumers, unknown metadata and protected contexts retain every footer handle',()=>{
 const cases=[{lateNonempty:true},{lateConsumer:true,handles:['ktk-storefront','iubenda-cons-cdn','another-consumer','iubenda-cons']},
  {handles:['ktk-storefront','iubenda-forms','iubenda-cons-cdn','iubenda-cons']},{handles:['ktk-storefront','iubenda-cons']},
  {handles:['ktk-storefront','iubenda-cons-cdn','iubenda-cons','iubenda-cons']},{handles:[{},'iubenda-cons-cdn','iubenda-cons']},
  {footerAsset:{'iubenda-cons-cdn':{ver:'unknown'}}},{footerAsset:{'iubenda-cons':{deps:['another-consumer']}}},
  {footerAsset:{'iubenda-cons':{extra:{group:1,data:'window.unreviewed=true;'}}}},
  {footerAsset:{'iubenda-cons-cdn':{extra:{group:1,after:['unreviewed();']}}}},
  {cookies:{saved:'1'}},{server:{HTTP_AUTHORIZATION:'0'}},{slug:'nye-pub-crawl-32'},{home:'https://krawlthroughkrakow.com/'}];
 for(const row of forms(cases.map(c=>({raw:'gclid=fixture',footer:true,...c})))){
  assert.deepEqual(row.footer.after,row.footer.before);assert(row.footer.stateExact&&row.footer.idempotent);
 }
});
test('changed or executable late configuration cannot be treated as the known empty transport',()=>{
 const defaults={api_key:'x'.repeat(32),log_level:'error',logger:'console',send_from_local_storage_at_load:'true'};
 const params=[{...defaults,api_key:'x'.repeat(31)},{...defaults,api_key:'<'.repeat(32)},
  {...defaults,log_level:'debug'},{...defaults,logger:'remote'},{...defaults,send_from_local_storage_at_load:true},
  {...defaults,another_form:true},null,[]];
 const data=params.map(value=>'var iubConsParams = '+JSON.stringify(value)+';');
 data.push('var iubConsParams = '+JSON.stringify(defaults)+'; unreviewed();',
  'var iubConsParams = '+JSON.stringify(defaults).replace('{','{"api_key":"duplicate",')+';',
  'var iubConsParams = '+JSON.stringify(defaults,null,2)+';');
 for(const row of forms(data.map(data=>({raw:'ad_id=fixture',footer:true,footerAsset:{'iubenda-cons':{extra:{group:1,data}}}})))){
  assert.deepEqual(row.footer.after,row.footer.before);assert(row.footer.stateExact);
 }
});
test('only validated campaign requests start one complete head pass and leave unknown bodies and globals exact',()=>{
 const allowed=[{raw:'gclid=fixture'},{raw:'utm_source=google&ad_id=9876543210123456789'},{raw:'ad_id=fixture',server:{REQUEST_METHOD:'HEAD'}}];
 const refused=[{},{raw:'utm_source=x&utm_source=y'},{raw:'book=1'},{raw:'gclid=fixture',cookies:{saved:'1'}},
  {raw:'gclid=fixture',server:{HTTP_AUTHORIZATION:'0'}},{raw:'gclid=fixture',home:'https://krawlthroughkrakow.com/'},
  {raw:'gclid=fixture',slug:'nye-pub-crawl-32'},{raw:'gclid=fixture',consentScopeMissing:true},{raw:'gclid=fixture',consentBundleMissing:true}];
 const rows=forms([...allowed,...refused].map(c=>({...c,buffer:true})));
 rows.forEach((row,i)=>{assert.equal(row.buffer.started,i<allowed.length?1:0);assert.equal(row.buffer.afterSecondCall,row.buffer.started);assert(row.buffer.levelRestored&&row.buffer.unknownBodyExact&&row.buffer.requestExact);});
});
test('all supported attribution aliases retain raw globals and share the Pub Crawl presentation/module decision',()=>{
 const cases=keys.map(key=>({raw:key+'=fixture%20value'}));
 cases.push({raw:'utm_source=google&utm_medium=cpc&utm_term=pub+crawl&ad_id=123&gclid=synthetic-fixture'},
  {raw:'utm_content=O%27Hara%20%26%20friends'},{raw:'utm_campaign=Krak%C3%B3w'},{raw:'utm_source='},
  {raw:'gclid=fixture',server:{REQUEST_METHOD:'HEAD'}},{raw:'gclid=fixture',server:{REQUEST_URI:'/staging/store2/pub-crawl-28?gclid=fixture'}});
 for(const row of run(cases))assert.deepEqual(row,{tracked:true,bypass:false,presentation:true,module:true,inputsExact:true});
});
test('unknown, functional, ambiguous or malformed queries cannot seed the clean cache or select the module',()=>{
 const raw=['book=1','preview=true','onlywprocket=1','ao_noptimize=1','age-verified=1','utm_source=x&utm_source=y','utm_source[]=x','utm.source=x','%75tm_source=x','UTM_SOURCE=x','utm_source=x&','utm_source','utm_source=x;book=1','utm_source=%00','utm_source=%0d%0a','utm_source=%ff','utm_source=%','utm_source=x#ignored','utm_source='+('x'.repeat(1025))];
 const cases=raw.map(raw=>({raw}));cases.push({raw:'gclid=fixture',get:{gclid:'different'}},{raw:'gclid=fixture',get:{gclid:['fixture']}},
  {raw:'gclid=fixture',post:{send:'1'}},{raw:'gclid=fixture',cookies:{saved:'1'}},{raw:'gclid=fixture',admin:true},{raw:'gclid=fixture',logged:true});
 for(const key of ['HTTP_COOKIE','HTTP_AUTHORIZATION','REDIRECT_HTTP_AUTHORIZATION','HTTP_X_WP_NONCE','PHP_AUTH_USER','PHP_AUTH_PW','REMOTE_USER','HTTP_ORIGIN'])cases.push({raw:'gclid=fixture',server:{[key]:'0'}});
 for(const row of run(cases))assert.deepEqual(row,{tracked:false,bypass:true,presentation:false,module:false,inputsExact:true});
});
test('production, another route and non-read methods remain outside the staging campaign pilot',()=>{
 const cases=[{raw:'gclid=fixture',home:'https://krawlthroughkrakow.com/'},{raw:'gclid=fixture',server:{HTTP_HOST:'www.krawlthroughkrakow.com'}},
  {raw:'gclid=fixture',server:{REQUEST_METHOD:'POST'}},{raw:'gclid=fixture',server:{REQUEST_URI:'/staging/store2/cart/?gclid=fixture'}},
  ...['nye-pub-crawl-32','boat-party-41','cart','checkout','order-confirmation'].map(slug=>({raw:'gclid=fixture',slug}))];
 for(const row of run(cases)){assert(!row.tracked&&!row.bypass&&!row.module);}
 const clean=run([{}])[0];assert(!clean.tracked&&!clean.bypass&&clean.presentation&&clean.module);
 for(const uri of ['/staging/store2/pub-crawl-28/?','/staging/store2/pub-crawl-28/?unexpected=1']){
  const row=run([{server:{REQUEST_URI:uri}}])[0];assert(!row.tracked&&row.bypass&&!row.module);
 }
});

test('exact source inverses retain the preceding callbacks and reject an unrelated change in every renderer',async()=>{
 const root=fileURLToPath(new URL('../../',import.meta.url)),prefix=new URL('../../staging/wp-content/plugins/ktk-storefront/includes/',import.meta.url);
 const catalog=await readFile(new URL('class-ktk-storefront-catalog-view.php',prefix),'utf8');
 const view=await readFile(new URL('class-ktk-storefront-product-view.php',prefix),'utf8');
 const main=await readFile(new URL('class-ktk-storefront.php',prefix),'utf8');
 const sha=value=>createHash('sha256').update(value).digest('hex');
 assert.equal(sha(await inverseProductHeadCatalog(root,catalog)),'b58b860840552252fb1bf4b0464aaab1b1422e638f907f21eac66a1faebabca7');
 assert.equal(sha(await inverseProductHeadView(root,view)),'f0f5ec8039d96d18b9ab8c79571d864ba3156bd45e598dddad64efe7edeb271f');
 const restored=await inverseProductHeadRoot(root,main),helper=sha(view);
 assert.equal(sha(restored.replaceAll(helper,'f0f5ec8039d96d18b9ab8c79571d864ba3156bd45e598dddad64efe7edeb271f')),'e6aa73b9381d38abb365cd5e76364ccc5603cdfa546eed88df957ed2b4436240');
 for(const [fn,code]of[[inverseProductHeadCatalog,catalog],[inverseProductHeadView,view],[inverseProductHeadRoot,main]])await assert.rejects(fn(root,code+'\n/* unrelated callback change */'));
});
