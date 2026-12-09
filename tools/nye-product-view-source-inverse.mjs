/** Compose the bounded NYE presentation delta with the earlier whole-renderer proofs. */
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const sha=value=>createHash('sha256').update(value).digest('hex');
export async function inverseNYEProductView(root,code) {
 const raw=await readFile(join(root,'tools/fixtures/storefront-nye-view-inverse-20261209.json'));
 assert.equal(sha(raw),'b88909b6fd18d3a99a62da22a41910824847922ae0fa1f86da95af8149bb99da');
 const recipe=JSON.parse(raw),pattern=/const (NYE_)?MANIFEST_SHA256 = '([a-f0-9]{64})';/g;
 const matches=[...code.matchAll(pattern)],bindings={};
 for(const match of matches){
  const prefix=match[1]?'nye-':'';
  assert(!Object.hasOwn(bindings,prefix),'One binding per owned product manifest');
  bindings[prefix]=sha(await readFile(join(root,'staging/wp-content/plugins/ktk-storefront/includes/'+prefix+'product-view-manifest.php')));
  assert.equal(match[2],bindings[prefix],'Current manifest bytes must match before inversion');
 }
 assert(Object.hasOwn(bindings,''));
 let normalized=code.replace(pattern,m=>m.replace(/[a-f0-9]{64}/,'0'.repeat(64)));
 if(sha(normalized)===recipe.beforeSHA256)return code;
 assert(Object.hasOwn(bindings,'nye-'));
 assert.equal(sha(normalized),recipe.afterSHA256,'Only the exact NYE renderer delta may be reversed');
 for(const {afterStart,before,after}of [...recipe.operations].reverse()){
  assert.equal(normalized.slice(afterStart,afterStart+after.length),after);
  normalized=normalized.slice(0,afterStart)+before+normalized.slice(afterStart+after.length);
 }
 assert.equal(sha(normalized),recipe.beforeSHA256,'Every previous renderer byte is retained');
 return normalized.replace("const MANIFEST_SHA256 = '"+'0'.repeat(64)+"';","const MANIFEST_SHA256 = '"+bindings['']+"';");
}
