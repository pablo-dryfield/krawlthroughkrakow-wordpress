import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{execFileSync}from'node:child_process';
import vm from'node:vm';
import{rebaseNyeStyle,criticalNyeStyle}from'../nye-inline-styles.mjs';
const assets=new URL('../../staging/wp-content/mu-plugins/ktk-code-pages-assets/',import.meta.url),sha=b=>createHash('sha256').update(b).digest('hex');
test('initial NYE bundle follows reviewed coverage and preserves complete runtime and display fonts',async()=>{
 const data=JSON.parse(execFileSync('php',['-r','define("ABSPATH",__DIR__);echo json_encode(require $argv[1]);',new URL('nye-inline-styles.php',assets).pathname.replace(/^\/([A-Z]:)/,'$1')],{encoding:'utf8'}));
 const witness=JSON.parse(await readFile(new URL('../nye-critical-style-coverage.json',import.meta.url),'utf8'));
 const blocks=[];for(const[name,hash]of Object.entries(data.sources)){const raw=await readFile(new URL(name,assets));assert.equal(sha(raw),hash);const css=rebaseNyeStyle(name===data.stylesheet?criticalNyeStyle(raw.toString('utf8'),witness):raw.toString('utf8'),name);if(name==='font-resilience.css')assert.equal(data.font_css,css);else blocks.push(css);}
 assert.deepEqual(Object.keys(data.sources),[data.stylesheet,'font-resilience.css','runtime.css']);assert.equal(data.css,blocks.join('\n'));assert.ok(!data.css.includes('</style'));
 assert.equal(data.mode,'critical');assert.equal(data.body_sha256,sha(await readFile(new URL('content/new-years-eve.html',assets))));assert.equal(data.runtime_sha256,sha(await readFile(new URL('runtime.js',assets))));
 const fontMeta=JSON.parse(await readFile(new URL('../nye-icon-font.json',import.meta.url),'utf8'));assert.equal(fontMeta.points.length,15);assert.equal(fontMeta.source.coverage,409);assert.equal(fontMeta.outlinesAdvancesHintsAndMetricsExact,true);
 for(const[name,hash]of Object.entries(data.icon_sources))assert.equal(sha(await readFile(new URL('../ktk-homepage-assets/'+name,assets))),hash);
 assert.equal(data.icon_sources[fontMeta.output.file],fontMeta.output.sha256);assert.ok(data.icon_css.includes(fontMeta.output.file)&&data.icon_css.includes('etmodules-full.woff2'));
 const runtime=await readFile(new URL('runtime.js',assets),'utf8'),original=runtime.split('/* BEGIN owner progressive navigation */')[1].split('/* END owner progressive navigation */')[0];
 assert.equal(data.navigation,original.replace("if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initialize,{once:true});else initialize();",'initialize();'));
 assert.throws(()=>criticalNyeStyle('changed',witness));assert.equal(new Set(witness.views.map(v=>v.width)).size,9);assert.equal(new Set(witness.views.map(v=>v.lifecycle)).size,2);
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
