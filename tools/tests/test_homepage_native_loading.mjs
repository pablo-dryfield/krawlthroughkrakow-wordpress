import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,copyFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..'),assets='staging/wp-content/mu-plugins/ktk-homepage-assets/';
const manifest=JSON.parse(await readFile(join(root,assets,'performance-manifest.json'),'utf8'));
const fixture=JSON.parse(await readFile(join(root,'tools/tests/homepage-unused-rocket-fixture.json'),'utf8'));
const blocks=fixture.blocks.map(r=>r.html),sha=b=>createHash('sha256').update(b).digest('hex');
const files=['tools/tests/homepage-critical-delivery-fixture.php','tools/tests/storefront-style-processor-stub.php',assets+'performance-manifest.json',assets+'performance-delivery.php',...Object.keys(manifest.inputs).map(n=>'staging/wp-content/mu-plugins/'+n),...Object.keys(manifest.members).map(n=>assets+n)];
async function isolated(callback){
 const owned=await mkdtemp(join(tmpdir(),'ktk-homepage-native-loading-'));
 try{
  for(const name of files){const dest=join(owned,name);await mkdir(dirname(dest),{recursive:true});await copyFile(join(root,name),dest);}
  const run=context=>JSON.parse(execFileSync(process.env.PHP_BINARY||'php',[join(owned,'tools/tests/homepage-critical-delivery-fixture.php')],{input:JSON.stringify(context||{}),encoding:'utf8'}));
  return await callback(run);
 }finally{assert.equal(dirname(owned),resolve(tmpdir()));await rm(owned,{recursive:true,force:true});}
}
const body='<!doctype html><html><head><title>Original</title></head><body><main><h1>Original copy</h1><img src="image.webp" loading="lazy" width="40" height="40"><a href="/staging/store2/pub-crawl-28/">Book</a></main><script id="ktk-consent-bootstrap">window.fixtureConsent={purposes:{1:true,4:false,5:false}};</script><script type="text/plain" data-ktk-purpose="5">window.fixtureMetaCall();</script></body></html>';
const insert=(html,extra)=>html.replace('</body>',extra+'</body>');
test('only all four byte-exact zero-element Rocket blocks leave; every other byte stays',async()=>isolated(async run=>{
 assert.equal(blocks.length,4);for(const r of fixture.blocks){assert.equal(sha(r.html),r.sha256);assert.equal(Buffer.byteLength(r.html),r.bytes);}
 const input=insert(body,blocks.join('\n')),expected=insert(body,'\n\n\n');
 assert.equal(sha(run({html:input,nativeLoadingOnly:true}).html),sha(expected));
 assert.equal(run({html:body,nativeLoadingOnly:true}).html,body,'Already absent retains original');
}));
test('missing, changed, duplicated, commented and future media retain every original Rocket byte',async()=>isolated(async run=>{
 const input=insert(body,blocks.join('\n'));
 for(const block of blocks)for(const altered of[input.replace(block,''),input.replace(block,block.replace('<script','<SCRIPT')),insert(input,block),input.replace(block,'<!--'+block+'-->')])assert.equal(sha(run({html:altered,nativeLoadingOnly:true}).html),sha(altered));
 for(const extra of['<img data-lazy-src="future.jpg">','<source data-lazy-srcset="future.jpg 200w">','<div class="rocket-lazyload" data-bg="future.jpg"></div>','<script src="/wp-content/plugins/wp-rocket/assets/js/lazyload/99/lazyload.js"></script>','<script>window.rocket_pairs=[];</script>','<template><p>Future markup</p></template>']){const html=insert(input,extra);assert.equal(sha(run({html,nativeLoadingOnly:true}).html),sha(html));}
 assert.equal(run({html:input,nativeLoadingOnly:true,withoutParser:true}).html,input);
}));
test('the cleanup follows complete homepage request/source guards and preserves other delivery',async()=>isolated(async run=>{
 const original=run(),html=insert(original.input,blocks.join('\n'));
 assert.equal(sha(run({html}).html),sha(insert(original.html,'\n\n\n')));
 for(const context of[{home:'https://krawlthroughkrakow.com/'},{server:{REQUEST_METHOD:'POST'}},{server:{REQUEST_URI:'/staging/store2/'}},{withoutParser:true},{bundleReady:false}])assert.equal(run({html,...context}).unchanged,true);
 const unsafe=insert(html,'<img data-lazy-src="future.jpg">'),output=run({html:unsafe}).html;for(const block of blocks)assert(output.includes(block));
}));
