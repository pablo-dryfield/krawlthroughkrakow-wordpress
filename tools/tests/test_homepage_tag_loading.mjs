import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const file=fileURLToPath(new URL('../../staging/wp-content/mu-plugins/ktk-homepage-assets/tag-loading.php',import.meta.url));
const original='<script id="ktk-google-ads-loader" class="_iub_cs_skip" async src="https://www.googletagmanager.com/gtag/js?id=AW-956184209"></script>';
const transform=head=>execFileSync('php',['-r','define("ABSPATH",__DIR__);require $argv[1];echo ktk_homepage_effective_head_html(stream_get_contents(STDIN));',file],{input:head,encoding:'utf8'});
const script=transform(original).replace(/^<script[^>]*>\s*|\s*<\/script>$/g,'');
function renderBody(body,{device='desktop',cache=true,library=true,tabletsMobile=false,broken=false}={}){
 const classifier=library?String.raw`namespace WP_Rocket\Dependencies\Detection { class MobileDetect { public function isMobile(){if($GLOBALS['ktk_broken'])throw new \RuntimeException('Unsupported classifier');return in_array($GLOBALS['ktk_device'],array('phone','tablet'),true);}public function isTablet(){return $GLOBALS['ktk_device']==='tablet';} } }`:'';
 const code=classifier+String.raw`namespace {define('ABSPATH',__DIR__);$GLOBALS['ktk_device']=$argv[2];$GLOBALS['ktk_cache']=$argv[3]==='yes';$GLOBALS['ktk_tablets']=$argv[4]==='yes';$GLOBALS['ktk_broken']=$argv[5]==='yes';function get_option($key,$default=array()){return array('cache_mobile'=>$GLOBALS['ktk_cache'],'do_caching_mobile_files'=>$GLOBALS['ktk_cache']);}function apply_filters($key,$default){return $GLOBALS['ktk_tablets'];}require $argv[1];echo ktk_homepage_early_menu_body(stream_get_contents(STDIN));}`;
 return execFileSync('php',['-r',code,file,device,cache?'yes':'no',tabletsMobile?'yes':'no',broken?'yes':'no'],{input:body,encoding:'utf8'});
}
function run({ids,src='https://krawlthroughkrakow.com/9z78/',ready=false,timings=[]}={}){
 const inserted=[],timers=[],handlers={};
 const gateway={src,addEventListener:(name,fn)=>handlers[name]=fn};
 const window={location:{origin:'https://krawlthroughkrakow.com'},google_tags_first_party:ids,google_tag_manager:ready?{'AW-956184209':{}}:{},performance:{getEntriesByName:()=>{if(timings==='unavailable')throw Error('Timing unavailable');return timings;}},setTimeout:(fn,delay)=>{fn.delay=delay;timers.push(fn);}};
 const document={scripts:[gateway],createElement:()=>({}),head:{appendChild:s=>inserted.push(s)}};
 vm.runInNewContext(script,{window,document});return {inserted,window,timers,handlers};
}
test('only the exact owned fallback is transformed; all surrounding consent/configuration bytes remain exact',()=>{
 const prefix='<script>consent("default","denied")</script>',suffix='<script>gtag("config","AW-956184209")</script>';
 const next=transform(prefix+original+suffix);assert.ok(next.startsWith(prefix));assert.ok(next.endsWith(suffix));
 for(const unknown of [original+original,original.replace('_iub_cs_skip','other'),original.replace('AW-956184209','AW-OTHER'),'<script src="unknown"></script>'])assert.equal(transform(unknown),unknown);
});

test('the code-page renderer loads the same guarded helper and preserves its surrounding consent/configuration queue',()=>{
 const root=fileURLToPath(new URL('../../staging/wp-content/mu-plugins/ktk-code-pages.php',import.meta.url));
 const prefix='<script>consent("default","denied")</script>',suffix='<script>gtag("config","AW-956184209")</script>';
 const code='define("ABSPATH",__DIR__);function add_action(...$args){}function home_url($p){return "https://krawlthroughkrakow.com/staging".$p;}require $argv[1];echo ktk_homepage_effective_head_html(stream_get_contents(STDIN));';
 const next=execFileSync('php',['-r',code,root],{input:prefix+original+suffix,encoding:'utf8'});
 assert.ok(next.startsWith(prefix));assert.ok(next.endsWith(suffix));assert.equal(next.split('ktk-google-ads-direct').length,2);
});
test('an exact installed first-party destination reuses its library while retaining failure fallback',()=>{
 const state=run({ids:['AW-956184209'],ready:true});assert.equal(state.inserted.length,0);state.timers.forEach(fn=>fn());assert.equal(state.inserted.length,0);assert.equal(typeof state.handlers.error,'function');
});
test('missing/unrelated markers or an unexpected gateway load the original direct library once',()=>{
 for(const options of [{},{ids:['AW-OTHER']},{ids:'AW-956184209'},{ids:['AW-956184209'],src:'https://foreign.example/9z78/'},{ids:['AW-956184209'],src:'https://krawlthroughkrakow.com/unknown/'}]){
  const state=run(options);assert.equal(state.inserted.length,1);assert.equal(state.inserted[0].src,'https://www.googletagmanager.com/gtag/js?id=AW-956184209');assert.equal(state.inserted[0].className,'_iub_cs_skip');assert.equal(state.inserted[0].async,true);
 }
});
test('a failed/already-failed/slow gateway recovers once; successful initialization prevents the timeout fallback',()=>{
 for(const order of ['error-first','timeout-first']){const state=run({ids:['AW-956184209']});if(order==='error-first')state.handlers.error();state.timers.forEach(fn=>fn());state.handlers.error();assert.equal(state.inserted.length,1);}
 const recovered=run({ids:['AW-956184209']});recovered.window.google_tag_manager['AW-956184209']={};recovered.timers.forEach(fn=>fn());assert.equal(recovered.inserted.length,0);
});

test('slow gateway downloads retain a five-second grace while explicit errors and missing registration recover immediately',()=>{
 const slow=run({ids:['AW-956184209']});assert.equal(slow.inserted.length,0);assert.equal(slow.timers[0].delay,5000);
 slow.handlers.error();assert.equal(slow.inserted.length,1);
 const empty=run({ids:['AW-956184209']});empty.handlers.load();assert.equal(empty.inserted.length,1);
 const ready=run({ids:['AW-956184209'],ready:true});ready.handlers.load();ready.handlers.error();assert.equal(ready.inserted.length,0);assert.deepEqual(ready.window.google_tags_first_party,['AW-956184209']);
});

test('direct recovery removes only its own first-party marker without modifying the shared input array',()=>{
 const markers=['AW-956184209','G-OTHER','AW-956184209'],state=run({ids:markers});state.handlers.error();
 assert.deepEqual(Array.from(state.window.google_tags_first_party),['G-OTHER']);assert.deepEqual(markers,['AW-956184209','G-OTHER','AW-956184209']);assert.equal(state.inserted.length,1);
});

test('an already-recorded same-origin script error recovers before the timer, while success or unavailable status does not',()=>{
 for(const responseStatus of [0,404,503]){const state=run({ids:['AW-956184209'],timings:[{initiatorType:'script',responseEnd:12,responseStatus}]});assert.equal(state.inserted.length,1);assert.equal(state.timers.length,0);}
 for(const timings of ['unavailable',[],[{initiatorType:'script',responseEnd:12,responseStatus:200}],[{initiatorType:'script',responseEnd:12}],[{initiatorType:'script',responseEnd:0,responseStatus:0}],[{initiatorType:'fetch',responseEnd:12,responseStatus:404}]]){const state=run({ids:['AW-956184209'],timings});assert.equal(state.inserted.length,0);assert.equal(state.timers[0].delay,5000);state.timers[0]();assert.equal(state.inserted.length,1);}
});
test('early navigation adds only its essential script after the one header and is idempotent',()=>{
 const body='<div id="page-container"><header><a href="/">Home</a></header><main><h1>Original copy</h1></main></div>';
 const apply=value=>renderBody(value);
 const next=apply(body),match=next.match(/<script id="ktk-early-menu" class="_iub_cs_skip">[\s\S]*?<\/script>/);
 assert.ok(match);assert.equal(next.replace(match[0],''),body);assert.equal(apply(next),next);
 assert.ok(match[0].includes('!window.__ktkHomepageMenuReady'));assert.ok(match[0].includes('window.__KTK_OWNER_NAVIGATION__'));
 for(const unknown of ['<main>no header</main>','<header>one</header><header>two</header>'])assert.equal(apply(unknown),unknown);
});
test('phone cache preserves its body exactly; tablet output agrees with the existing cache classification',()=>{
 const body='<div id="page-container"><header><a href="/">Home</a></header><main><h1>Original copy</h1></main></div>';
 assert.equal(renderBody(body,{device:'phone'}),body);
 assert.ok(renderBody(body,{device:'tablet'}).includes('id="ktk-early-menu"'));
 assert.equal(renderBody(body,{device:'tablet',tabletsMobile:true}),body);
});
test('disabled, missing or unsupported cache integration keeps the universal original deferred path',()=>{
 const body='<header>Original header</header><main>Original copy</main>';
 for(const options of [{cache:false},{library:false},{broken:true}])assert.equal(renderBody(body,options),body);
});
