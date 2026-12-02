import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,writeFile,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
import {randomUUID,randomFillSync} from 'node:crypto';
import {buildProductionConsent,productionConsentPHP,productionStorefront,exact,sha} from '../production-performance-variants.mjs';
const root=path.resolve(import.meta.dirname,'../..'),mu=root+'/staging/wp-content/mu-plugins/';
const temp=await mkdtemp(path.join(os.tmpdir(),'ktk-production-variants-'));
const bundle=temp+'/consent';await buildProductionConsent(bundle);
test.after(async()=>rm(temp,{recursive:true,force:true}));
function browser({pathname='/',cookie=''}={}){
 let raw=cookie;const writes=[],handlers=new Map(),events=[];
 const document={readyState:'complete',documentElement:{},querySelectorAll:()=>[],addEventListener(){}};
 Object.defineProperty(document,'cookie',{get:()=>raw,set(value){writes.push(value);const pair=value.split(';')[0],name=pair.split('=')[0];raw=raw.split(';').map(x=>x.trim()).filter(x=>x&&!x.startsWith(name+'=')).concat(pair).join('; ');}});
 const window={location:{protocol:'https:',hostname:'krawlthroughkrakow.com',pathname},crypto:{randomUUID,getRandomValues:randomFillSync},navigator:{globalPrivacyControl:false},KTK_CONSENT_CONFIG:{policy:42008139,policyUpdated:1765027191,path:'/'},addEventListener(n,f){handlers.set(n,f);},dispatchEvent(e){events.push(e);handlers.get(e.type)?.(e);}};
 return {document,window,writes,context:vm.createContext({window,document,Date,Event:class{constructor(type){this.type=type;}},CustomEvent:class{constructor(type,x){this.type=type;this.detail=x.detail;}},MutationObserver:class{observe(){}},WeakSet})};
}
test('Exact source anchors refuse missing, duplicate and ambiguous inverses',()=>{
 assert.throws(()=>exact('a','b','c'));assert.throws(()=>exact('aa','a','c'));assert.throws(()=>exact('ac','a','c'));assert.equal(exact('abc','b','B'),'aBc');
});
test('Production PHP is built only from the reviewed staging guard',async()=>{
 const source=await readFile(mu+'ktk-consent.php','utf8');assert.throws(()=>productionConsentPHP(source.replace("home_url('/')",'changed_url()')));
 const manifest=JSON.parse(await readFile(bundle+'/ktk-consent-assets/manifest.json','utf8'));
 for(const[name,entry]of Object.entries(manifest)){const body=await readFile(bundle+'/ktk-consent-assets/'+name);assert.equal(entry.sha256,sha(body));assert.equal(entry.bytes,body.length);}
 assert.deepEqual(await readFile(bundle+'/ktk-consent-assets/notice.html'),await readFile(mu+'ktk-consent-assets/notice.html'));
});
test('Production decisions use their own root-scoped namespace, retaining withdrawal',async()=>{
 const script=await readFile(bundle+'/ktk-consent-assets/consent.js','utf8'),b=browser();vm.runInContext(script,b.context);
 assert.equal(b.window.KTKConsent.hasDecision(),false);b.window.KTKConsent.acceptAll();assert.equal(b.window.KTK_ANALYTICS_CONSENT,true);
 assert(b.writes.every(x=>x.startsWith('ktk_consent_production_')&&x.includes('; Path=/;')&&!x.includes('Domain=')));
 b.window.KTKConsent.rejectAll();assert.equal(b.window.KTK_ANALYTICS_CONSENT,false);
 const signal=b.window.dataLayer.at(-1)[2];assert(Object.values(signal).every(x=>x==='denied'));
});
test('Production client is inert on staging, including a stored production grant',async()=>{
 const script=await readFile(bundle+'/ktk-consent-assets/consent.js','utf8'),b=browser({pathname:'/staging/'});vm.runInContext(script,b.context);assert.equal(b.window.KTKConsent,undefined);assert.deepEqual(b.writes,[]);
});
test('Production receipt queue and endpoint never use staging names',async()=>{
 const script=await readFile(bundle+'/ktk-consent-assets/receipts.js','utf8');assert(!script.includes('ktk_consent_staging_'));assert(script.includes("'/wp-admin/admin-ajax.php?action=ktk_consent_receipt'"));assert(script.includes('; Path=/;'));
});
test('Production HTML keeps form roots and refuses protected requests',async()=>{
 const fixture=(await readFile(root+'/tools/tests/fixtures/consent-current.html','utf8')).replaceAll('krawlthroughkrakow.com/staging/','krawlthroughkrakow.com/').replaceAll('cache/min/1/staging/wp-content/','cache/min/1/wp-content/').replaceAll('com\\/staging\\/','com\\/');
 await writeFile(temp+'/fixture.html',fixture);const out=JSON.parse(execFileSync('php',[root+'/tools/tests/test_production_performance_variants.php',bundle,temp+'/fixture.html'],{encoding:'utf8'}));assert(out.passed);assert(out.checks>=25);
});
test('Only legacy redirect environment changes; test GA4 and SSR pilot guards remain exact',async()=>{
 const source=await readFile(root+'/staging/wp-content/plugins/ktk-storefront/includes/class-ktk-storefront.php','utf8'),candidate=productionStorefront(source);
 const a=source.indexOf('\tpublic static function retired_staging_store_destination('),b=source.indexOf('\n\tpublic static function redirect_retired_staging_store()',a);
 assert.equal(candidate.slice(0,a),source.slice(0,a));assert.equal(candidate.slice(candidate.indexOf('\n\tpublic static function redirect_retired_staging_store()',a)),source.slice(b));
 assert.throws(()=>productionStorefront(source.replace("#^/staging/store(?:/|\\?|$)#D",'changed')));
});
