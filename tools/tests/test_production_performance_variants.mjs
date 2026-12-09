import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,writeFile,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
import {randomUUID,randomFillSync} from 'node:crypto';
import {buildProductionConsent,productionConsentPHP,productionStorefront,productionPublicHTML,productionTagLoading,productionLegacyJS,exact,sha} from '../production-performance-variants.mjs';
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
 const loader='<script id="ktk-clarity-loader" class="_iub_cs_skip">(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","z9d5iuilvn");</script>';
 const gtm=execFileSync('php',['-r','define("ABSPATH",__DIR__);function home_url($p){return "https://krawlthroughkrakow.com/";}function is_admin(){return false;}function add_filter(...$a){}function add_action(...$a){}function esc_js($v){return $v;}$_SERVER["HTTP_HOST"]="krawlthroughkrakow.com";require $argv[1];ktk_site_gtm_head();',mu+'ktk-site-integrations.php'],{encoding:'utf8'});
 await writeFile(temp+'/fixture.html',fixture.replace('</head>',loader+gtm+'</head>'));const out=JSON.parse(execFileSync('php',[root+'/tools/tests/test_production_performance_variants.php',bundle,temp+'/fixture.html'],{encoding:'utf8'}));assert(out.passed);assert(out.checks>=25);
});

test('Current production WP7.2 Meta body retains the complete consent panel and exact agent',async()=>{
 const native=JSON.parse(await readFile(root+'/tools/tests/fixtures/consent-production-wp72-meta.json','utf8'));
 assert.equal(sha(native.body),native.productionSHA256);
 assert.equal(sha(native.body.replace('com\\/wp-admin','com\\/staging\\/wp-admin')),native.stagingSHA256);
 let fixture=(await readFile(root+'/tools/tests/fixtures/consent-current.html','utf8')).replaceAll('krawlthroughkrakow.com/staging/','krawlthroughkrakow.com/').replaceAll('cache/min/1/staging/wp-content/','cache/min/1/wp-content/').replaceAll('com\\/staging\\/','com\\/');
 const initializers=[...fixture.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)].map(m=>m[1]).filter(b=>b.includes('FacebookSignal.initPixel('));assert.equal(initializers.length,1);
 fixture=exact(fixture,initializers[0],native.body);
 const loader='<script id="ktk-clarity-loader" class="_iub_cs_skip">(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","z9d5iuilvn");</script>';
 const gtm=execFileSync('php',['-r','define("ABSPATH",__DIR__);function home_url($p){return "https://krawlthroughkrakow.com/";}function is_admin(){return false;}function add_filter(...$a){}function add_action(...$a){}function esc_js($v){return $v;}$_SERVER["HTTP_HOST"]="krawlthroughkrakow.com";require $argv[1];ktk_site_gtm_head();',mu+'ktk-site-integrations.php'],{encoding:'utf8'});
 fixture=fixture.replace('</head>',loader+gtm+'</head>');const input=temp+'/wp72-production.html',output=temp+'/wp72-production-output.html';await writeFile(input,fixture);
 const result=JSON.parse(execFileSync('php',[root+'/tools/tests/test_production_performance_variants.php',bundle,input,output],{encoding:'utf8'}));assert(result.passed);
 const transformed=await readFile(output,'utf8');assert(transformed.includes(native.body));assert(!transformed.includes('id="ktk-consent-recovery"'));
 const php=(await readFile(bundle+'/ktk-consent.php','utf8'));assert(php.includes(native.productionSHA256));assert(!php.includes(native.stagingSHA256));
 for(const [index,body]of [native.body.replace('wordpress_0-7.2-5.2.2','wordpress_0-7.2.1-5.2.2'),native.body.replace('"held":false','"held":true'),native.body.replace('1018986598176189','1018986598176188')].entries()){
  assert.notEqual(body,native.body);const file=temp+'/wp72-unknown-'+index+'.html',out=temp+'/wp72-unknown-'+index+'-output.html';await writeFile(file,exact(fixture,native.body,body));
  assert.throws(()=>execFileSync('php',[root+'/tools/tests/test_production_performance_variants.php',bundle,file,out],{encoding:'utf8',stdio:['pipe','pipe','pipe']}));
  const denied=await readFile(out,'utf8');assert(denied.includes('id="ktk-consent-recovery"'));assert(!denied.includes('id="ktk-consent-bootstrap"'));
 }
 const group=JSON.parse(await readFile(root+'/tools/tests/fixtures/consent-production-wp72-group.json','utf8'));
 assert.equal(sha(group.body),group.productionSHA256);assert.equal(sha(group.body.replace('com\\/wp-admin','com\\/staging\\/wp-admin')),group.stagingSHA256);
 const known=new Set(['31bd4b0882dd13a90dab3b1fb9795f645979fa959e17f5873865fe1a5f9f912c',native.productionSHA256,'b74c94c8bb401c0ae9c115b6e730ab422d27476cb0f4a5ebe7ce51b39f75f41d']);let replaced=0;
 const calls=[...fixture.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)].map(m=>m[1]).filter(body=>known.has(sha(body)));
 assert.deepEqual(calls.map(sha),[...known]);assert.equal(calls.join(''),group.body,'Grouped body preserves the three exact calls and their order');
 const grouped=fixture.replace(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi,(tag,body)=>{if(!known.has(sha(body)))return tag;return replaced++===0?'<script type="text/plain" data-iub-purposes="5" data-ktk-meta-ordering="v1">'+group.body+'</script>':'';});assert.equal(replaced,3);
 const groupInput=temp+'/wp72-production-group.html',groupOutput=temp+'/wp72-production-group-output.html';await writeFile(groupInput,grouped);
 assert(JSON.parse(execFileSync('php',[root+'/tools/tests/test_production_performance_variants.php',bundle,groupInput,groupOutput],{encoding:'utf8'})).passed);
 const groupHTML=await readFile(groupOutput,'utf8');assert(groupHTML.includes(group.body));assert(!groupHTML.includes('id="ktk-consent-recovery"'));assert(php.includes(group.productionSHA256));assert(!php.includes(group.stagingSHA256));
});
test('Only legacy redirect environment changes; test GA4 and SSR pilot guards remain exact',async()=>{
 const source=await readFile(root+'/staging/wp-content/plugins/ktk-storefront/includes/class-ktk-storefront.php','utf8'),candidate=productionStorefront(source);
 const a=source.indexOf('\tpublic static function retired_staging_store_destination('),b=source.indexOf('\n\tpublic static function redirect_retired_staging_store()',a);
 assert.equal(candidate.slice(0,a),source.slice(0,a));assert.equal(candidate.slice(candidate.indexOf('\n\tpublic static function redirect_retired_staging_store()',a)),source.slice(b));
 assert.throws(()=>productionStorefront(source.replace("#^/staging/store(?:/|\\?|$)#D",'changed')));
});
test('Public production renderer changes only its two environment anchors',async()=>{
 const source=await readFile(root+'/staging/wp-content/plugins/ktk-storefront/includes/class-ktk-storefront.php','utf8'),candidate=productionPublicHTML(source);
 assert.equal(candidate.split("https://krawlthroughkrakow.com/'").length-source.split("https://krawlthroughkrakow.com/'").length,2);
 assert(candidate.includes('private static function meta_ordering_enabled()'));assert.throws(()=>productionPublicHTML(candidate));
});
test('Production Google bridge uses only the exact existing mapping and refuses unknown bootstraps',async()=>{
 const source=await readFile(mu+'ktk-homepage-assets/tag-loading.php','utf8'),candidate=productionTagLoading(source);await writeFile(temp+'/tag-loading.php',candidate);await writeFile(temp+'/google-direct.js',await readFile(mu+'ktk-homepage-assets/google-direct.js'));
 const original=source.match(/<script id="ktk-gtm-loader"[^\n]+<\/script>/)[0],head='before'+original+'after';
 const transform=(html,home)=>execFileSync('php',['-r','define("ABSPATH",__DIR__);function home_url($p){return $GLOBALS["home"];} $GLOBALS["home"]=$argv[2];require $argv[1];echo ktk_homepage_single_google_head(stream_get_contents(STDIN));',temp+'/tag-loading.php',home],{input:html,encoding:'utf8'});
 assert(transform(head,'https://krawlthroughkrakow.com/').includes('id="ktk-google-bridge"'));
 for(const home of ['https://krawlthroughkrakow.com/staging/','http://krawlthroughkrakow.com/','https://other.invalid/'])assert.equal(transform(head,home),head);
 for(const html of [head+original,head.replace('GTM-PHXGRZ','GTM-UNKNOWN'),'unrelated'])assert.equal(transform(html,'https://krawlthroughkrakow.com/'),html);
});
test('The production legacy fragment variant changes only its two catalog path checks',async()=>{
 const paths=['staging/wp-content/plugins/ktk-storefront/assets/storefront.js','tools/fixtures/storefront-react-9c3686ca8fd6.js'];
 for(const name of paths){
  const source=await readFile(root+'/'+name,'utf8'),candidate=productionLegacyJS(source);
  assert.equal(candidate.length,source.length-16);assert.equal(candidate.replaceAll('!=="/store2"','!=="/staging/store2"'),source);
  const origin=name.startsWith('tools/')?'d.origin!==c.origin':'n.origin!==r.origin';
  assert(source.includes(origin));
  assert.throws(()=>productionLegacyJS(source.replace(origin,origin.replace('!==','==='))));
  assert.throws(()=>productionLegacyJS(source+source));
  assert.throws(()=>productionLegacyJS(source.replaceAll('"/staging/store2"','"/unknown"')));
 }
});
