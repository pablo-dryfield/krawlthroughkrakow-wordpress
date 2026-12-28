import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{execFileSync}from'node:child_process';
import vm from'node:vm';
import{matchesReviewedNyeBody}from'../nye-content-compatibility.mjs';
import{rebaseNyeStyle,criticalNyeStyle,splitNyeFontStyles}from'../nye-inline-styles.mjs';
const assets=new URL('../../staging/wp-content/mu-plugins/ktk-code-pages-assets/',import.meta.url),sha=b=>createHash('sha256').update(b).digest('hex');
test('both NYE groups share three stops and only the reviewed page can reuse captured coverage',async()=>{
 const body=await readFile(new URL('content/new-years-eve.html',assets));
 const witness=JSON.parse(await readFile(new URL('../nye-critical-style-coverage.json',import.meta.url),'utf8'));
 assert.ok(matchesReviewedNyeBody(body,witness.bodySHA256));
 assert.ok(!matchesReviewedNyeBody(body,'0'.repeat(64)));
 assert.ok(!matchesReviewedNyeBody(Buffer.concat([body,Buffer.from(' ')]),witness.bodySHA256));
 assert.ok(!matchesReviewedNyeBody(body.toString().replace('Frantic Club','Other Club'),witness.bodySHA256));
 const text=body.toString();
 assert.doesNotMatch(text,/Venue itinerary|To be confirmed|We’ll be picking|Photos from previous NYE events|Choice Music Club/i);
 assert.doesNotMatch(text,/\bet_pb_(?:row_[89]|heading_[4-7]|image_[0-2])\b/);
 assert.deepEqual([...text.matchAll(/data-ktk-nye-image="([^"]+)"/g)].map(m=>m[1]),['wp-image-9095','wp-image-9097']);
 const venues='<p><strong>Venues:</strong></p><ul class="ktk-nye-venues">'
  +'<li><strong>First: </strong>Frantic&nbsp;Club</li>'
  +'<li><strong>Second: </strong>(Aura&nbsp;Club / Coco&nbsp;Music&nbsp;Club)</li>'
  +"<li><strong>Third: </strong>Bracka&nbsp;4 (Soho&nbsp;Club, Guapo and N'Joy)</li></ul>";
 assert.equal(text.split(venues).length,3);
 assert.ok(!matchesReviewedNyeBody(text.replace(venues,''),witness.bodySHA256));
 assert.ok(!matchesReviewedNyeBody(text.replace('First: ','Third: '),witness.bodySHA256));
 assert.ok(!matchesReviewedNyeBody(text.replace('Aura&nbsp;Club','Other Club'),witness.bodySHA256));
 assert.ok(!matchesReviewedNyeBody(text.replace('we head out to the clubs','we go home'),witness.bodySHA256));
 const midnight='<p><strong>Midnight: </strong>';
 assert.equal(text.split(midnight).length,3);
 assert.ok(!matchesReviewedNyeBody(text.replace(midnight,'<p><strong>Venue itinerary: </strong>To be confirmed</p>'+midnight),witness.bodySHA256));
});
test('initial NYE bundle follows both reviewed coverage sets and preserves complete display fonts',async()=>{
 const data=JSON.parse(execFileSync('php',['-r','define("ABSPATH",__DIR__);echo json_encode(require $argv[1]);',new URL('nye-inline-styles.php',assets).pathname.replace(/^\/([A-Z]:)/,'$1')],{encoding:'utf8'}));
 const witness=JSON.parse(await readFile(new URL('../nye-critical-style-coverage.json',import.meta.url),'utf8'));
 const runtimeWitness=JSON.parse(await readFile(new URL('../nye-critical-runtime-coverage.json',import.meta.url),'utf8'));
 const blocks=[];for(const[name,hash]of Object.entries(data.sources)){const raw=await readFile(new URL(name,assets));assert.equal(sha(raw),hash);const css=rebaseNyeStyle(name===data.stylesheet?criticalNyeStyle(raw.toString('utf8'),witness):name==='runtime.css'?criticalNyeStyle(raw.toString('utf8'),runtimeWitness):raw.toString('utf8'),name);if(name==='font-resilience.css')assert.equal(data.font_css,css);else blocks.push(css);}
 assert.deepEqual(Object.keys(data.sources),[data.stylesheet,'font-resilience.css','runtime.css']);assert.equal(data.css,blocks.join('\n'));assert.ok(!data.css.includes('</style'));
 assert.equal(data.mode,'critical-v3');assert.equal(data.body_sha256,sha(await readFile(new URL('content/new-years-eve.html',assets))));assert.equal(data.runtime_sha256,sha(await readFile(new URL('runtime.js',assets))));
 const split=splitNyeFontStyles(await readFile(new URL(data.stylesheet,assets),'utf8'),data.stylesheet);
 assert.equal(data.captured_fonts_css,split.fonts);assert.equal(split.count,108);assert.equal(split.optional,90);
 assert.equal(data.deferred_stylesheet.fontFaces,108);assert.equal(data.deferred_stylesheet.optionalFontFaces,90);
 const deferred=await readFile(new URL(data.deferred_stylesheet.file,assets));assert.equal(deferred.toString(),split.css);assert.equal(sha(deferred),data.deferred_stylesheet.sha256);assert.ok(!deferred.toString().includes('@font-face'));
 const fontMeta=JSON.parse(await readFile(new URL('../nye-icon-font.json',import.meta.url),'utf8'));assert.equal(fontMeta.points.length,15);assert.equal(fontMeta.source.coverage,409);assert.equal(fontMeta.outlinesAdvancesHintsAndMetricsExact,true);
 for(const[name,hash]of Object.entries(data.icon_sources))assert.equal(sha(await readFile(new URL('../ktk-homepage-assets/'+name,assets))),hash);
 assert.equal(data.icon_sources[fontMeta.output.file],fontMeta.output.sha256);assert.ok(data.icon_css.includes(fontMeta.output.file)&&data.icon_css.includes('etmodules-full.woff2'));
 const runtime=await readFile(new URL('runtime.js',assets),'utf8'),original=runtime.split('/* BEGIN owner progressive navigation */')[1].split('/* END owner progressive navigation */')[0];
 assert.equal(data.navigation,original.replace("if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initialize,{once:true});else initialize();",'initialize();'));
 assert.throws(()=>criticalNyeStyle('changed',witness));assert.equal(new Set(witness.views.map(v=>v.width)).size,9);assert.equal(new Set(witness.views.map(v=>v.lifecycle)).size,2);
});

test('emitted complete-style loader retains exact links and waits two frames after DOM readiness',()=>{
 const php=`define('ABSPATH',getcwd());function add_action(...$a){}function home_url($p){return 'https://krawlthroughkrakow.com/staging'.$p;}function esc_url($v){return $v;}require 'staging/wp-content/mu-plugins/ktk-code-pages.php';$p=require 'staging/wp-content/mu-plugins/ktk-code-pages-assets/pages/new-years-eve.php';echo ktk_pages_nye_inline_style_html($p,'/review-assets/');`;
 const html=execFileSync('php',['-r',php],{cwd:new URL('../../',import.meta.url),encoding:'utf8'}),code=html.match(/<script id="ktk-nye-complete-styles"[^>]*>([\s\S]*?)<\/script>/)?.[1];assert.ok(code);
 const urls=[...html.matchAll(/data-ktk-style-href="([^"]+)"/g)].map(m=>m[1]);assert.equal(urls.length,2);assert.match(urls[0],/\/styles\/nye-deferred-[a-f0-9]{20}\.css\?/);assert.ok(urls[1].includes('/runtime.css?'));
 const setup=(readyState='loading',frames=true)=>{const calls=[],queue=[],links=urls.map(url=>({hasAttribute(){return Object.hasOwn(this,'href');},getAttribute(name){assert.equal(name,'data-ktk-style-href');return url;}}));let callback;const window=frames?{requestAnimationFrame(fn){queue.push(fn);}}:{};const document={readyState,querySelectorAll(selector){assert.equal(selector,'link[data-ktk-style-href]');calls.push('load');return links;},addEventListener(name,fn,options){assert.equal(name,'DOMContentLoaded');assert.equal(options.once,true);callback=fn;}};new vm.Script(code).runInNewContext({window,document});return{calls,queue,links,ready:()=>callback()};};
 const x=setup();assert.deepEqual(x.calls,[]);x.ready();assert.equal(x.queue.length,1);x.queue.shift()();assert.deepEqual(x.calls,[]);x.queue.shift()();assert.deepEqual(x.links.map(l=>l.href),urls);assert.equal(x.calls.length,1);
 const y=setup('complete',false);assert.deepEqual(y.links.map(l=>l.href),urls);
});
test('relative assets move with the complete stylesheet without changing data or external destinations',()=>{
 const css='a{background:url("../media/photo.webp")}b{src:url(data:font/woff2;base64,AAAA)}c{src:url("https://example.test/a.woff2")}';
 const out=rebaseNyeStyle(css,'styles/01234567890123456789.css');assert.ok(out.includes('"__KTK_PAGE_ASSETS__media/photo.webp"'));assert.ok(out.includes('"data:font/woff2;base64,AAAA"'));assert.ok(out.includes('"https://example.test/a.woff2"'));
 for(const raw of ['a{background:url(../../../other.png)}','@import "extra.css";','</style><script>1</script>','<?php exit;'])assert.throws(()=>rebaseNyeStyle(raw,'runtime.css'));
 assert.throws(()=>rebaseNyeStyle('','../foreign.css'));
});
test('emitted display-font primer calls only the exact existing font and tolerates missing or failed FontFaceSet',()=>{
 const php=`define('ABSPATH',getcwd());function add_action(...$a){}function home_url($p){return 'https://krawlthroughkrakow.com/staging'.$p;}function esc_url($v){return $v;}require 'staging/wp-content/mu-plugins/ktk-code-pages.php';$p=require 'staging/wp-content/mu-plugins/ktk-code-pages-assets/pages/new-years-eve.php';echo ktk_pages_nye_inline_style_html($p,'/review-assets/');`;
 const html=execFileSync('php',['-r',php],{cwd:new URL('../../',import.meta.url),encoding:'utf8'}),code=html.match(/<script id="ktk-nye-prime-font"[^>]*>([\s\S]*?)<\/script>/)?.[1];assert.ok(code);
 const calls=[],script=new vm.Script(code),dataLayer=[];script.runInNewContext({document:{fonts:{load(font,text){calls.push({font,text});return{catch(){}};}}},dataLayer});assert.equal(calls.length,1);assert.equal(calls[0].font,'400 48px "Passion One"');assert.deepEqual(dataLayer,[]);
 assert.doesNotThrow(()=>script.runInNewContext({document:{}}));assert.doesNotThrow(()=>script.runInNewContext({document:{fonts:{load(){throw Error('Font unavailable');}}}}));
});
test('font separation retains every other CSS rule and refuses an unknown font inventory',async()=>{
 const original=await readFile(new URL('styles/d1aa0e502d5f595b87ca.css',assets),'utf8');
 const split=splitNyeFontStyles(original,'styles/d1aa0e502d5f595b87ca.css');
 assert.equal((original.match(/@font-face\s*\{/g)||[]).length,108);assert.equal((split.fonts.match(/font-display:\s*optional/g)||[]).length,90);
 assert.equal((split.fonts.match(/@font-face\s*\{/g)||[]).length,108);assert.ok(!split.css.includes('@font-face'));
 assert.equal(original.replace(/@font-face\s*\{[^}]*\}/g,'').replace(/\s/g,''),split.css.replace(/\s/g,''));
 assert.throws(()=>splitNyeFontStyles(original.replace(/(@font-face\s*\{\s*font-family: Montserrat;[^}]*font-display:\s*)swap/,'$1block'),'styles/d1aa0e502d5f595b87ca.css'),/Exact captured|Exact108/);
 assert.throws(()=>splitNyeFontStyles('a{color:pink}','styles/d1aa0e502d5f595b87ca.css'),/Exact108/);
});
