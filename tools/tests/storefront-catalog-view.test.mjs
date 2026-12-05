import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,copyFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..'),plugin='staging/wp-content/plugins/ktk-storefront/';
const files=['tools/catalog-style-inputs.json','tools/tests/storefront-public-stubs.php','tools/tests/storefront-style-processor-stub.php','tools/tests/storefront-catalog-view-fixture.php',...['class-ktk-storefront.php','class-ktk-storefront-public-content.php','class-ktk-storefront-catalog-view.php','product-content-fallbacks.json','catalog-image-sizes.json','catalog-view-manifest.php','catalog-view-template.php','catalog-card-template.php','catalog-feature-template.php','catalog-font-template.php','catalog-initial-styles-template.php'].map(f=>plugin+'includes/'+f),plugin+'assets/storefront.js',plugin+'assets/storefront.css',plugin+'assets/storefront-oswald-latin.woff2'];
const data={kind:'catalog',products:[{id:28,slug:'pub-crawl-28',name:'Pub Crawl',productType:{name:'Main Product'},price:{amount:120,currency:'PLN'},imageUrl:'https://example.test/cover.jpg'}]};
files.push(...['storefront-montserrat-latin.woff2','storefront-montserrat-latin-ext.woff2','storefront-montserrat-polish.woff2'].map(f=>plugin+'assets/'+f));
const cases=[['current',null,null,true],['missing manifest','includes/catalog-view-manifest.php',null,false],['malformed manifest','includes/catalog-view-manifest.php','<?php this is invalid',false],['missing view','includes/catalog-view-template.php',null,false],['changed view','includes/catalog-view-template.php','<?php return "Changed";',false],['changed card','includes/catalog-card-template.php','<?php return "Changed";',false],['changed feature','includes/catalog-feature-template.php','<?php return "Changed";',false],['changed JS','assets/storefront.js','changed',false],['changed CSS','assets/storefront.css','changed',false],['missing optional helper','includes/class-ktk-storefront-catalog-view.php',null,false]];
cases.push(['missing inline font','includes/catalog-font-template.php',null,true,false],['changed inline font','includes/catalog-font-template.php','<?php return "Changed";',true,false],['missing font source','assets/storefront-oswald-latin.woff2',null,true,false],['changed font source','assets/storefront-oswald-latin.woff2','changed',true,false]);
cases.push(['missing initial styles','includes/catalog-initial-styles-template.php',null,true,true,false],['changed initial styles','includes/catalog-initial-styles-template.php','<?php return "Changed";',true,true,false]);
for(const [name,file,body,expected,fontExpected=expected,stylesExpected=fontExpected]of cases)test('catalogue source binding: '+name,async()=>{
 const owned=await mkdtemp(join(tmpdir(),'ktk-catalog-binding-'));
 try{
  for(const file of files){const dest=join(owned,file);await mkdir(dirname(dest),{recursive:true});await copyFile(join(root,file),dest)}
  if(file){const dest=join(owned,plugin,file);if(body===null)await rm(dest);else await writeFile(dest,body)}
  const result=JSON.parse(execFileSync(process.env.PHP_BINARY||'php',[join(owned,'tools/tests/storefront-catalog-view-fixture.php')],{input:JSON.stringify(data),encoding:'utf8'}));
  assert.equal(result.rendered,expected);assert.equal(result.rocketImagesEnabled,!expected);assert.equal(result.fontEmitted,fontExpected);assert.equal(result.embeddedPreload,fontExpected);assert.equal(result.externalPreload,!fontExpected);assert.equal(result.stylesEmitted,stylesExpected);assert.deepEqual(result.requests,[]);assert.deepEqual(result.transients,[]);
 }finally{assert.equal(dirname(owned),resolve(tmpdir()));assert.ok(owned.includes('ktk-catalog-binding-'));await rm(owned,{recursive:true,force:true})}
});

test('a prior helper with a private product predicate retains the original core without a fatal call',async()=>{
 const owned=await mkdtemp(join(tmpdir(),'ktk-catalog-binding-'));
 try{
  for(const file of files){const dest=join(owned,file);await mkdir(dirname(dest),{recursive:true});await copyFile(join(root,file),dest)}
  const helper=join(owned,plugin,'includes/class-ktk-storefront-catalog-view.php'),source=await readFile(helper,'utf8');
  assert.equal(source.split('public static function product_request_eligible()').length,2);
  await writeFile(helper,source.replace('public static function product_request_eligible()','private static function product_request_eligible()'));
  const result=JSON.parse(execFileSync(process.env.PHP_BINARY||'php',[join(owned,'tools/tests/storefront-catalog-view-fixture.php'),'private-product-helper'],{encoding:'utf8'}));
  assert.equal(result.source,result.original);assert.deepEqual(result.requests,[]);assert.deepEqual(result.transients,[]);
 }finally{assert.equal(dirname(owned),resolve(tmpdir()));assert.ok(owned.includes('ktk-catalog-binding-'));await rm(owned,{recursive:true,force:true})}
});

for(const [name,file,body]of [['current',null,null],['missing subset','storefront-montserrat-polish.woff2',null],['changed subset','storefront-montserrat-polish.woff2','changed'],['missing extended fallback','storefront-montserrat-latin-ext.woff2',null],['changed extended fallback','storefront-montserrat-latin-ext.woff2','changed']])test('product font dependency: '+name,async()=>{
 const owned=await mkdtemp(join(tmpdir(),'ktk-product-font-binding-'));
 try{
  for(const file of files){const dest=join(owned,file);await mkdir(dirname(dest),{recursive:true});await copyFile(join(root,file),dest)}
  if(file){const dest=join(owned,plugin,'assets',file);if(body===null)await rm(dest);else await writeFile(dest,body)}
  const result=JSON.parse(execFileSync(process.env.PHP_BINARY||'php',[join(owned,'tools/tests/storefront-catalog-view-fixture.php'),'product-initial-head'],{encoding:'utf8'}));
  assert.equal(result.unchanged,!!file);assert.equal(result.complete,!file);assert.deepEqual(result.requests,[]);assert.deepEqual(result.transients,[]);
 }finally{assert.equal(dirname(owned),resolve(tmpdir()));assert.ok(owned.includes('ktk-product-font-binding-'));await rm(owned,{recursive:true,force:true})}
});
