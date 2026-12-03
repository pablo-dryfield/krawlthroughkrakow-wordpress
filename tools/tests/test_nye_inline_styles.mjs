import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{execFileSync}from'node:child_process';
import{rebaseNyeStyle}from'../nye-inline-styles.mjs';
const assets=new URL('../../staging/wp-content/mu-plugins/ktk-code-pages-assets/',import.meta.url),sha=b=>createHash('sha256').update(b).digest('hex');
test('complete generated NYE bundle exactly represents all three source stylesheets',async()=>{
 const data=JSON.parse(execFileSync('php',['-r','define("ABSPATH",__DIR__);echo json_encode(require $argv[1]);',new URL('nye-inline-styles.php',assets).pathname.replace(/^\/([A-Z]:)/,'$1')],{encoding:'utf8'}));
 const blocks=[];for(const[name,hash]of Object.entries(data.sources)){const raw=await readFile(new URL(name,assets));assert.equal(sha(raw),hash);blocks.push(rebaseNyeStyle(raw.toString('utf8'),name));}
 assert.deepEqual(Object.keys(data.sources),[data.stylesheet,'font-resilience.css','runtime.css']);assert.equal(data.css,blocks.join('\n'));assert.ok(!data.css.includes('</style'));
});
test('relative assets move with the complete stylesheet without changing data or external destinations',()=>{
 const css='a{background:url("../media/photo.webp")}b{src:url(data:font/woff2;base64,AAAA)}c{src:url("https://example.test/a.woff2")}';
 const out=rebaseNyeStyle(css,'styles/01234567890123456789.css');assert.ok(out.includes('"__KTK_PAGE_ASSETS__media/photo.webp"'));assert.ok(out.includes('"data:font/woff2;base64,AAAA"'));assert.ok(out.includes('"https://example.test/a.woff2"'));
 for(const raw of ['a{background:url(../../../other.png)}','@import "extra.css";','</style><script>1</script>','<?php exit;'])assert.throws(()=>rebaseNyeStyle(raw,'runtime.css'));
 assert.throws(()=>rebaseNyeStyle('','../foreign.css'));
});
