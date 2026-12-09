import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,mkdir,copyFile,writeFile,access,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {nyeInformationFontManifest,buildNyeInformationFonts} from '../nye-information-fonts.mjs';
const root=path.resolve(import.meta.dirname,'../..'),assets=root+'/staging/wp-content/mu-plugins/ktk-code-pages-assets';
const inputs=JSON.parse(await readFile(root+'/tools/nye-information-font-sources.json','utf8'));

test('NYE manifests retain their distinct reviewed body and form-runtime identities',()=>{
 for(const environment of ['staging','production']){
  const m=nyeInformationFontManifest(inputs,environment);assert.equal(m.home,inputs[environment].home);assert.deepEqual(m.sources,inputs[environment].sources);assert.deepEqual(m.stylesheet,inputs.stylesheet);assert.equal(Object.keys(m.sources).length,10);
 }
 assert.notEqual(inputs.staging.sources['runtime.js'],inputs.production.sources['runtime.js']);
 assert.notEqual(inputs.staging.sources['content/new-years-eve.html'],inputs.production.sources['content/new-years-eve.html']);
 for(const value of [undefined,'unknown'])assert.throws(()=>nyeInformationFontManifest(inputs,value));
 for(const mutate of [x=>x.page.key='other',x=>delete x.staging.sources['runtime.css'],x=>x.production.sources['runtime.js']='unknown',x=>x.stylesheet.file='other.css']){const changed=structuredClone(inputs);mutate(changed);assert.throws(()=>nyeInformationFontManifest(changed,'staging'));}
});

test('changed NYE source refuses before overwriting a manifest or shared stylesheet',async()=>{
 const owned=await mkdtemp(path.join(tmpdir(),'ktk-nye-font-inputs-'));
 try{
  for(const name of [...Object.keys(inputs.staging.sources),inputs.stylesheet.file]){const to=path.join(owned,name);await mkdir(path.dirname(to),{recursive:true});await copyFile(path.join(assets,name),to);}
  const original=await readFile(path.join(owned,inputs.stylesheet.file));
  await writeFile(path.join(owned,'content/new-years-eve.html'),Buffer.concat([await readFile(path.join(owned,'content/new-years-eve.html')),Buffer.from(' ')]));
  await assert.rejects(buildNyeInformationFonts(owned),/Review changed NYE font source/);
  await assert.rejects(access(path.join(owned,'nye-information-fonts.json')));assert.deepEqual(await readFile(path.join(owned,inputs.stylesheet.file)),original);
 }finally{const absolute=path.resolve(owned),base=path.resolve(tmpdir());assert(absolute.startsWith(base+path.sep)&&path.basename(absolute).startsWith('ktk-nye-font-inputs-'));await rm(absolute,{recursive:true,force:true});}
});
