import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,copyFile,writeFile,rename,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';


const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..'),assets='staging/wp-content/mu-plugins/ktk-homepage-assets/';
const manifest=JSON.parse(await readFile(join(root,assets,'performance-manifest.json'),'utf8'));
const files=['tools/tests/homepage-critical-delivery-fixture.php','tools/tests/storefront-style-processor-stub.php',assets+'performance-manifest.json',assets+'performance-delivery.php',...Object.keys(manifest.inputs).map(name=>'staging/wp-content/mu-plugins/'+name),...Object.keys(manifest.members).map(name=>assets+name)];
const sha=s=>createHash('sha256').update(s).digest('hex');
async function fixture(callback){
 const owned=await mkdtemp(join(tmpdir(),'ktk-homepage-critical-'));
 try{
  for(const name of files){const dest=join(owned,name);await mkdir(dirname(dest),{recursive:true});await copyFile(join(root,name),dest);}
  const run=context=>JSON.parse(execFileSync(process.env.PHP_BINARY||'php',[join(owned,'tools/tests/homepage-critical-delivery-fixture.php')],{input:JSON.stringify(context||{}),encoding:'utf8'}));
  return await callback(run,owned);
 }finally{assert.equal(dirname(owned),resolve(tmpdir()));await rm(owned,{recursive:true,force:true});}
}


const cases=JSON.parse(await readFile(join(root,'tools/tests/homepage-public-query-cases.json'),'utf8'));
const context=c=>({server:{REQUEST_URI:c.uri,QUERY_STRING:c.query},get:c.parameters});
test('public campaign URLs reuse exact canonical presentation without mutating raw attribution inputs',async()=>fixture(async run=>{
 const canonical=run().html;
 for(const c of cases.filter(c=>c.expected)){
  const r=run(context(c));assert.equal(r.unchanged,false,c.name);assert.equal(r.html,canonical,c.name);assert.equal(r.requestExact,true,c.name);
 }
}));
test('unknown, malformed, private and over-limit query contexts retain every original byte',async()=>fixture(async run=>{
 for(const c of cases.filter(c=>!c.expected)){
  const r=run(context(c));assert.equal(r.unchanged,true,c.name);assert.equal(r.requestExact,true,c.name);
 }
}));
test('public query eligibility never bypasses environment, authentication, method or consent readiness guards',async()=>fixture(async run=>{
 const c=context(cases.find(c=>c.name==='gclid scalar'));
 const variants=[{home:'https://krawlthroughkrakow.com/'},{site:'https://other.invalid/'},{admin:true},{loggedIn:true},{bundleReady:false},{withoutParser:true},...Object.entries({REQUEST_METHOD:'POST',HTTP_HOST:'other.invalid',HTTP_AUTHORIZATION:'0',REDIRECT_HTTP_AUTHORIZATION:'0',HTTP_X_WP_NONCE:'0',HTTP_ORIGIN:'https://foreign.invalid'}).map(([k,v])=>({server:{...c.server,[k]:v}}))];
 for(const v of variants){const r=run({...c,...v});assert.equal(r.unchanged,true,JSON.stringify(v));assert.equal(r.requestExact,true);}
 for(const method of['GET','HEAD'])assert.equal(run({...c,server:{...c.server,REQUEST_METHOD:method}}).html,run().html);
}));
test('a stale dependency still refuses public query delivery and recovers after exact restoration',async()=>fixture(async(run,owned)=>{
 const name=Object.keys(manifest.inputs)[0],p=join(owned,'staging/wp-content/mu-plugins',name),raw=await readFile(p),c=context(cases.find(c=>c.name==='All known keys'));
 try{await writeFile(p,Buffer.concat([raw,Buffer.from('changed')]));assert.equal(run(c).unchanged,true);}finally{await writeFile(p,raw);}
 assert.equal(run(c).html,run().html);
}));
