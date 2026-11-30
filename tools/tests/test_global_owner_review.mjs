import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {buildGlobalOwnerAssets} from '../global-owner-review.mjs';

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
