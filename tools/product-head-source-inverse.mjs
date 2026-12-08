/** Test-only exact inverse of the campaign request and semantic stylesheet delta. */
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const sha=value=>createHash('sha256').update(value).digest('hex');
const prefix='staging/wp-content/plugins/ktk-storefront/includes/';
async function recipe(root){
 const raw=await readFile(join(root,'tools/fixtures/storefront-product-head-source-inverse-20261207.json'));
 assert.equal(sha(raw),'bf41e94ab620fa7af770dc7afca4b5b1e9ebd037c71e5587b1ae3f9c9346beba');
 return JSON.parse(raw);
}
function undo(code,entry){
 assert.equal(sha(code),entry.afterSHA256,'Complete current source before request/head inverse');
 for(const {afterStart,before,after} of [...entry.operations].reverse()){
  assert.equal(code.slice(afterStart,afterStart+after.length),after,'Exact inverse span');
  code=code.slice(0,afterStart)+before+code.slice(afterStart+after.length);
 }
 assert.equal(sha(code),entry.beforeSHA256,'Complete original source after request/head inverse');
 return code;
}
export async function inverseProductHeadCatalog(root,code){
 const r=await recipe(root);return undo(code,r.changes.find(x=>x.file===prefix+'class-ktk-storefront-catalog-view.php'));
}
export async function inverseProductHeadRoot(root,code){
 const r=await recipe(root),helper=r.changes.find(x=>x.file===prefix+'class-ktk-storefront-product-view.php');
 const current=sha(await readFile(join(root,prefix+'class-ktk-storefront-product-view.php')));
 const pattern=/\$expected = '([a-f0-9]{64})'; \/\/ Generated product-(?:view|module) binding\./g;
 const matches=[...code.matchAll(pattern)];assert.equal(matches.length,2);
 for(const m of matches)assert.equal(m[1],current,'Actual current helper binding');
 code=code.replace(pattern,m=>m.replace(current,helper.beforeSHA256));
 const restored=undo(code,r.changes.find(x=>x.file===prefix+'class-ktk-storefront.php'));
 return restored.replace(pattern,m=>m.replace(helper.beforeSHA256,current));
}
export async function inverseProductHeadView(root,code){
 const r=await recipe(root),entry=r.changes.find(x=>x.file===prefix+'class-ktk-storefront-product-view.php');
 const originalManifest='e39f17a40da67a2e75376cd16c49b41b90141cc707e7f3bce1f5b616e1796414';
 const raw=await readFile(join(root,prefix+'product-view-manifest.php')),current=sha(raw);
 const match=code.match(/const MANIFEST_SHA256 = '([a-f0-9]{64})';/);assert(match);assert.equal(match[1],current);
 return undo(code.replace(match[1],originalManifest),entry);
}
