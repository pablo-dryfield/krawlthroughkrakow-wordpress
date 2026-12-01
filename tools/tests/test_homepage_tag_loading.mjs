import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const file=fileURLToPath(new URL('../../staging/wp-content/mu-plugins/ktk-homepage-assets/tag-loading.php',import.meta.url));
const original='<script id="ktk-google-ads-loader" class="_iub_cs_skip" async src="https://www.googletagmanager.com/gtag/js?id=AW-956184209"></script>';
const transform=head=>execFileSync('php',['-r','define("ABSPATH",__DIR__);require $argv[1];echo ktk_homepage_effective_head_html(stream_get_contents(STDIN));',file],{input:head,encoding:'utf8'});
const script=transform(original).replace(/^<script[^>]*>\s*|\s*<\/script>$/g,'');
function run({ids,src='https://krawlthroughkrakow.com/9z78/',ready=false}={}){
 const inserted=[],timers=[],handlers={};
 const gateway={src,addEventListener:(name,fn)=>handlers[name]=fn};
 const window={location:{origin:'https://krawlthroughkrakow.com'},google_tags_first_party:ids,google_tag_manager:ready?{'AW-956184209':{}}:{},setTimeout:fn=>timers.push(fn)};
 const document={scripts:[gateway],createElement:()=>({}),head:{appendChild:s=>inserted.push(s)}};
 vm.runInNewContext(script,{window,document});return {inserted,window,timers,handlers};
}
test('only the exact owned fallback is transformed; all surrounding consent/configuration bytes remain exact',()=>{
 const prefix='<script>consent("default","denied")</script>',suffix='<script>gtag("config","AW-956184209")</script>';
 const next=transform(prefix+original+suffix);assert.ok(next.startsWith(prefix));assert.ok(next.endsWith(suffix));
 for(const unknown of [original+original,original.replace('_iub_cs_skip','other'),original.replace('AW-956184209','AW-OTHER'),'<script src="unknown"></script>'])assert.equal(transform(unknown),unknown);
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
test('early navigation adds only its essential script after the one header and is idempotent',()=>{
 const body='<div id="page-container"><header><a href="/">Home</a></header><main><h1>Original copy</h1></main></div>';
 const apply=value=>execFileSync('php',['-r','define("ABSPATH",__DIR__);require $argv[1];echo ktk_homepage_early_menu_body(stream_get_contents(STDIN));',file],{input:value,encoding:'utf8'});
 const next=apply(body),match=next.match(/<script id="ktk-early-menu" class="_iub_cs_skip">[\s\S]*?<\/script>/);
 assert.ok(match);assert.equal(next.replace(match[0],''),body);assert.equal(apply(next),next);
 assert.ok(match[0].includes('!window.__ktkHomepageMenuReady'));assert.ok(match[0].includes('window.__KTK_OWNER_NAVIGATION__'));
 for(const unknown of ['<main>no header</main>','<header>one</header><header>two</header>'])assert.equal(apply(unknown),unknown);
});
test('mobile devices preserve the original body and deferred navigation path exactly',()=>{
 const body='<div id="page-container"><header><a href="/">Home</a></header><main><h1>Original copy</h1></main></div>';
 const result=execFileSync('php',['-r','define("ABSPATH",__DIR__);function wp_is_mobile(){return true;}require $argv[1];echo ktk_homepage_early_menu_body(stream_get_contents(STDIN));',file],{input:body,encoding:'utf8'});
 assert.equal(result,body);
});
