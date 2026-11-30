import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {buildGlobalOwnerAssets,prepareGlobalOwnerStyles} from '../global-owner-review.mjs';
import {homepageIconFontStyles} from '../homepage-icon-font.mjs';
import {homepageSocialFontStyles} from '../homepage-social-font.mjs';
import {buildContentAccessibilityStyles} from '../content-accessibility-styles.mjs';
import {buildHomepageOfferStyles} from '../homepage-offer-editorial.mjs';
import {buildHomepageCompactMenuFocusStyles} from '../compact-menu-focus-styles.mjs';

const cssAnchor='/* BEGIN compact menu keyboard focus */',jsAnchor='/* BEGIN shared event promotion runtime */';
async function fixture(run){const directory=await mkdtemp(path.join(os.tmpdir(),'ktk-global-owner-'));try{await run(directory);}finally{assert.equal(path.dirname(path.resolve(directory)),path.resolve(os.tmpdir()));assert.ok(path.basename(directory).startsWith('ktk-global-owner-'));await rm(directory,{recursive:true,force:true});}}
const remove=(source,start,end)=>source.replace(new RegExp(start.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'[\\s\\S]*?'+end.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\n\\n'),'');
test('global enhancement preserves the surrounding CSS/runtime and rebuilds identically in both namespaces',async()=>fixture(async directory=>{
 for(const homepage of [false,true]){
  const css=path.join(directory,homepage?'parity-runtime.css':'runtime.css'),js=path.join(directory,homepage?'parity.js':'runtime.js');
  const originalCss='/* unrelated before */\n'+(homepage?'/* BEGIN homepage offer clearance */':cssAnchor)+'\n/* unrelated after */\n',originalJs='/* original functional consent and form code */\n'+jsAnchor+'\n/* existing event code */\n';
  await writeFile(css,originalCss);await writeFile(js,originalJs);await buildGlobalOwnerAssets(directory,{homepage});
  const onceCss=await readFile(css,'utf8'),onceJs=await readFile(js,'utf8');
  assert.equal(remove(onceCss,'/* BEGIN global owner review */','/* END global owner review */'),originalCss);
  assert.equal(remove(onceJs,'/* BEGIN owner progressive navigation */','/* END owner progressive navigation */'),originalJs);
  await buildGlobalOwnerAssets(directory,{homepage});assert.equal(await readFile(css,'utf8'),onceCss);assert.equal(await readFile(js,'utf8'),onceJs);
 }
}));
test('missing, duplicate or malformed runtime boundaries refuse before either file changes',async()=>fixture(async directory=>{
 const css=path.join(directory,'runtime.css'),js=path.join(directory,'runtime.js'),validCss=cssAnchor+'\n';
 for(const invalidJs of ['',jsAnchor+jsAnchor,'/* BEGIN owner progressive navigation */\n'+jsAnchor]){
  await writeFile(css,validCss);await writeFile(js,invalidJs);await assert.rejects(()=>buildGlobalOwnerAssets(directory));assert.equal(await readFile(css,'utf8'),validCss);assert.equal(await readFile(js,'utf8'),invalidJs);
 }
}));
test('missing, duplicate or displaced CSS boundaries refuse without touching existing runtime',async()=>fixture(async directory=>{
 const css=path.join(directory,'runtime.css'),js=path.join(directory,'runtime.js'),validJs=jsAnchor+'\n';
 for(const invalidCss of ['',cssAnchor+cssAnchor,'/* BEGIN global owner review */\n/* END global owner review */\n/* displaced */\n'+cssAnchor]){
  await writeFile(css,invalidCss);await writeFile(js,validJs);await assert.rejects(()=>buildGlobalOwnerAssets(directory));assert.equal(await readFile(css,'utf8'),invalidCss);assert.equal(await readFile(js,'utf8'),validJs);
 }
}));
test('the real homepage font, offer and navigation CSS pipeline repeats without moving or duplicating owner styles',async()=>fixture(async directory=>{
 const css=path.join(directory,'parity-runtime.css'),js=path.join(directory,'parity.js'),assets=new URL('../../staging/wp-content/mu-plugins/ktk-homepage-assets/',import.meta.url);
 await writeFile(css,await readFile(new URL('parity-runtime.css',assets)));await writeFile(js,await readFile(new URL('parity.js',assets)));
 const files=Object.fromEntries(await Promise.all(['etmodules-full.woff2','parity/e5109a227107-modules.woff','parity/4ec95df48507-modules.ttf','social-icons-homepage.woff2','parity/114236a5fb48-fa-brands-400.woff2'].map(async name=>[name,await readFile(new URL(name,assets))])));
 const rebuild=async()=>{await prepareGlobalOwnerStyles(css);let source=homepageIconFontStyles(await readFile(css,'utf8'),files);source=homepageSocialFontStyles(source,files);await writeFile(css,source);await buildContentAccessibilityStyles(css);await buildHomepageOfferStyles(css);await buildHomepageCompactMenuFocusStyles(directory);await buildGlobalOwnerAssets(directory,{homepage:true});return readFile(css,'utf8');};
 const first=await rebuild();assert.equal(await rebuild(),first);assert.equal(first.split('/* BEGIN global owner review */').length,2);assert.ok(first.indexOf('/* END global owner review */')<first.indexOf('/* BEGIN homepage offer clearance */'));
}));
test('preparation removes only the exact block and refuses changed or duplicated owner styles',async()=>fixture(async directory=>{
 const css=path.join(directory,'runtime.css'),js=path.join(directory,'runtime.js');await writeFile(css,'/* before */\n'+cssAnchor+'\n');await writeFile(js,jsAnchor+'\n');await buildGlobalOwnerAssets(directory);const current=await readFile(css,'utf8');
 await prepareGlobalOwnerStyles(css);assert.equal(await readFile(css,'utf8'),'/* before */\n'+cssAnchor+'\n');
 for(const changed of [current.replace('right: 0 !important','right: 1px !important'),current+'/* BEGIN global owner review */']){await writeFile(css,changed);await assert.rejects(()=>prepareGlobalOwnerStyles(css));assert.equal(await readFile(css,'utf8'),changed);}
}));
