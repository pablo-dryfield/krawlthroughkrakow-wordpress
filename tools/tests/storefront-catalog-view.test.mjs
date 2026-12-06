import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,copyFile,writeFile,rm,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve,dirname,join,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..'),plugin='staging/wp-content/plugins/ktk-storefront/';
const files=['tools/catalog-style-inputs.json','tools/tests/storefront-public-stubs.php','tools/tests/storefront-style-processor-stub.php','tools/tests/storefront-catalog-view-fixture.php',...['class-ktk-storefront.php','class-ktk-storefront-public-content.php','class-ktk-storefront-catalog-view.php','product-content-fallbacks.json','catalog-image-sizes.json','catalog-view-manifest.php','catalog-view-template.php','catalog-card-template.php','catalog-feature-template.php','catalog-font-template.php','catalog-initial-styles-template.php'].map(f=>plugin+'includes/'+f),plugin+'assets/storefront.js',plugin+'assets/storefront.css',plugin+'assets/storefront-oswald-latin.woff2'];
const data={kind:'catalog',products:[{id:28,slug:'pub-crawl-28',name:'Pub Crawl',productType:{name:'Main Product'},price:{amount:120,currency:'PLN'},imageUrl:'https://example.test/cover.jpg'}]};
files.push(plugin+'assets/storefront-oswald-core.woff2');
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


test('optional Oswald core keeps the complete original on each damaged dependency',async(t)=>{
 const owned=await mkdtemp(join(tmpdir(),'ktk-product-oswald-core-'));
 try{
  for(const file of files){const dest=join(owned,file);await mkdir(dirname(dest),{recursive:true});await copyFile(join(root,file),dest)}
  const core=join(owned,plugin,'assets/storefront-oswald-core.woff2'),raw=await readFile(core);
  const execute=()=>JSON.parse(execFileSync(process.env.PHP_BINARY||'php',[join(owned,'tools/tests/storefront-catalog-view-fixture.php'),'product-font-core'],{encoding:'utf8'}));
  const current=execute();assert.equal(current.complete,true);assert.ok(current.fonts.style.includes('data:font/woff2;base64,'+raw.toString('base64')));assert.equal(current.fonts.inlineCSS.match(/@font-face\{/g).length,6);assert.deepEqual(current.requests,[]);assert.deepEqual(current.transients,[]);
  await rm(core);const original=execute();assert.equal(original.complete,true);assert.notDeepEqual(current.fonts,original.fonts);assert.equal(original.fonts.inlineCSS.match(/@font-face\{/g).length,5);
  const full=await readFile(join(root,plugin,'assets/storefront-oswald-latin.woff2'));assert.ok(original.fonts.inlineCSS.includes('data:font/woff2;base64,'+full.toString('base64')));
  for(const damaged of[Buffer.concat([Buffer.from('changed'),raw.subarray(7)]),Buffer.concat([raw,Buffer.from('oversized')])]){await writeFile(core,damaged);assert.deepEqual(execute(),original);await rm(core)}
  const target=join(owned,'exact-core-link-target.woff2');await writeFile(target,raw);
  try{await symlink(target,core,'file');assert.deepEqual(execute(),original);await rm(core)}catch(error){if(process.platform!=='win32'||!['EPERM','EACCES'].includes(error.code))throw error;t.diagnostic('Native Windows symlink creation unavailable; Linux CI exercises this case.');}
  await writeFile(core,raw);assert.deepEqual(execute(),current);
 }finally{assert.equal(dirname(owned),resolve(tmpdir()));assert.ok(owned.includes('ktk-product-oswald-core-'));await rm(owned,{recursive:true,force:true})}
});

test('public product theme styles preserve the complete head on every unknown dependency and context',async()=>{
 const owned=await mkdtemp(join(tmpdir(),'ktk-product-theme-styles-'));
 try{
  for(const file of [...files,plugin+'assets/storefront-oswald-latin-ext.woff2','tools/tests/test_storefront_product_theme_styles.php','tools/tests/fixtures/product-theme-styles.json']){const dest=join(owned,file);await mkdir(dirname(dest),{recursive:true});await copyFile(join(root,file),dest)}
  await writeFile(join(owned,'.ktk-theme-test-owned'),basename(owned));
  const result=JSON.parse(execFileSync(process.env.PHP_BINARY||'php',[join(owned,'tools/tests/test_storefront_product_theme_styles.php')],{encoding:'utf8'}));
  assert.equal(result.passed,true);assert.ok(result.checks>=58);assert.equal(result.clientRestored,true);
  if(process.platform!=='win32')assert.equal(result.symlinkChecked,true);
 }finally{assert.equal(dirname(owned),resolve(tmpdir()));assert.ok(basename(owned).startsWith('ktk-product-theme-styles-'));await rm(owned,{recursive:true,force:true})}
});

const nativeLoadingFixture='tools/tests/test_storefront_product_native_loading.php';
test('NYE reuses the same complete font faces and initial presentation without API activity', async()=>{
 const owned=await mkdtemp(join(tmpdir(),'ktk-product-font-nye-'));
 try{
  for(const file of files){const dest=join(owned,file);await mkdir(dirname(dest),{recursive:true});await copyFile(join(root,file),dest)}
  const run=mode=>JSON.parse(execFileSync(process.env.PHP_BINARY||'php',[join(owned,'tools/tests/storefront-catalog-view-fixture.php'),mode],{encoding:'utf8'}));
  const pub=run('product-font-core'),nye=run('product-font-nye');
  assert.equal(nye.complete,true);assert.equal(nye.unchanged,false);
  const url='https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/assets/storefront-montserrat-latin.woff2';
  const raw=await readFile(join(root,plugin,'assets/storefront-montserrat-latin.woff2')),data='data:font/woff2;base64,'+raw.toString('base64');
  const source='url('+url+') format("woff2")',inline='url('+data+') format("woff2"),'+source;
  const expected={...pub.fonts,inlineCSS:pub.fonts.inlineCSS.replace(inline,source),style:pub.fonts.style.replace(inline,source),preloads:Object.fromEntries(Object.entries(pub.fonts.preloads).map(([key,value])=>[key,value.replace(data,url)]))};
  assert.equal(JSON.stringify(nye.fonts)===JSON.stringify(expected),true,'Only original complete Montserrat delivery changes; other faces, coverage, metrics and source guards remain');
  let rendered=pub.rendered.replace(inline,source);for(const [key,value]of Object.entries(pub.fonts.preloads))rendered=rendered.replace(value,expected.preloads[key]);
  assert.equal(nye.rendered===rendered,true,'Both actual initial-head paths differ in exactly the two reviewed font delivery edits');
  assert.deepEqual(nye.requests,[]);assert.deepEqual(nye.transients,[]);
 }finally{assert.equal(dirname(owned),resolve(tmpdir()));assert.ok(basename(owned).startsWith('ktk-product-font-nye-'));await rm(owned,{recursive:true,force:true})}
});
async function withNativeLoadingFixture(callback){
 const owned=await mkdtemp(join(tmpdir(),'ktk-product-native-loading-'));
 try{
  for(const name of [...files,nativeLoadingFixture]){const dest=join(owned,name);await mkdir(dirname(dest),{recursive:true});await copyFile(join(root,name),dest)}
  await writeFile(join(owned,'.ktk-native-loading-test-owned'),basename(owned));
  return await callback(owned,mode=>JSON.parse(execFileSync(process.env.PHP_BINARY||'php',[join(owned,nativeLoadingFixture),mode],{encoding:'utf8'})));
 }finally{
  assert.equal(dirname(owned),resolve(tmpdir()));assert.ok(basename(owned).startsWith('ktk-product-native-loading-'));
  await rm(owned,{recursive:true,force:true});
 }
}
test('Pub Crawl native media: actual registered hooks, request boundaries and source recovery',async()=>{
 await withNativeLoadingFixture(async(owned,run)=>{
  const result=run('current');assert.equal(result.passed,true);assert.ok(result.checks>=54);assert.equal(result.registeredHookDispatch,true);assert.deepEqual(result.requests,[]);assert.deepEqual(result.transients,[]);
 });
});
test('Pub Crawl native media: current dependencies, readiness and old optional helpers',async()=>{
 for(const [name,file,body,expected]of cases){
  await withNativeLoadingFixture(async(owned,run)=>{
   if(file){const dest=join(owned,plugin,file);if(body===null)await rm(dest);else await writeFile(dest,body)}
   const result=run(expected?'current':'dependency-refusal');assert.equal(result.passed,true,name);
  });
 }
 await withNativeLoadingFixture(async(owned,run)=>{assert.equal(run('missing-bundle').passed,true)});
 await withNativeLoadingFixture(async(owned,run)=>{
  await writeFile(join(owned,plugin,'includes/class-ktk-storefront-catalog-view.php'),'<?php final class KTK_Storefront_Catalog_View {}');
  const result=run('old-helper');assert.equal(result.passed,true);assert.equal(result.checks,5);
 });
});
test('Pub Crawl native media rejects exact-content source symlinks on supported native filesystems',async t=>{
 let exercised=0;
 for(const name of ['assets/storefront.js','assets/storefront.css','includes/class-ktk-storefront-public-content.php']){
  await withNativeLoadingFixture(async(owned,run)=>{
   const target=join(owned,plugin,name),copy=join(owned,'identical-native-source-'+exercised);
   await copyFile(target,copy);await rm(target);
   try{await symlink(copy,target,'file')}catch(error){
    if(process.platform==='win32'&&['EPERM','EACCES','UNKNOWN'].includes(error.code)){t.diagnostic('Native Windows symlink unavailable: '+error.code);return}
    throw error;
   }
   assert.equal(run('dependency-refusal').passed,true,name);exercised++;
  });
 }
 if(process.platform!=='win32')assert.equal(exercised,3,'Linux must exercise all three exact-content symlink refusals');
 if(!exercised)t.skip('This native Windows account cannot create file symlinks; Linux execution remains required');
});
