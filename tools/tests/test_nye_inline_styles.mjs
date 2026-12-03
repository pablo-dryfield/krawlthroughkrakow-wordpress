import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{execFileSync}from'node:child_process';
import{rebaseNyeStyle,criticalNyeStyle}from'../nye-inline-styles.mjs';
const assets=new URL('../../staging/wp-content/mu-plugins/ktk-code-pages-assets/',import.meta.url),sha=b=>createHash('sha256').update(b).digest('hex');
test('initial NYE bundle follows reviewed coverage and preserves complete runtime and display fonts',async()=>{
 const data=JSON.parse(execFileSync('php',['-r','define("ABSPATH",__DIR__);echo json_encode(require $argv[1]);',new URL('nye-inline-styles.php',assets).pathname.replace(/^\/([A-Z]:)/,'$1')],{encoding:'utf8'}));
 const witness=JSON.parse(await readFile(new URL('../nye-critical-style-coverage.json',import.meta.url),'utf8'));
 const blocks=[];for(const[name,hash]of Object.entries(data.sources)){const raw=await readFile(new URL(name,assets));assert.equal(sha(raw),hash);blocks.push(rebaseNyeStyle(name===data.stylesheet?criticalNyeStyle(raw.toString('utf8'),witness):raw.toString('utf8'),name));}
 assert.deepEqual(Object.keys(data.sources),[data.stylesheet,'font-resilience.css','runtime.css']);assert.equal(data.css,blocks.join('\n'));assert.ok(!data.css.includes('</style'));
 assert.equal(data.mode,'critical');assert.equal(data.body_sha256,sha(await readFile(new URL('content/new-years-eve.html',assets))));assert.equal(data.runtime_sha256,sha(await readFile(new URL('runtime.js',assets))));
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
