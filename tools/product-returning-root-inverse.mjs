import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const sha=value=>createHash('sha256').update(value).digest('hex');
function normalized(code) {
  const pattern=/\$expected = '[a-f0-9]{64}'; \/\/ Generated product-(?:view|module) binding\./g;
  assert.equal([...code.matchAll(pattern)].length,2);
  return code.replace(pattern,part=>part.replace(/'[a-f0-9]{64}'/,"'"+'0'.repeat(64)+"'"));
}

/** Reverse only the four reviewed returning-browser caller changes, with a complete-source binding. */
export async function inverseReturningProductRoot(root,code) {
  // First undo only delivery158's exact current-version compatibility delta.
  // Complete-source hashes remain mandatory; unrelated changes cannot acquire
  // a historical identity by sharing a Meta string or dependency fingerprint.
  const metaRaw=await readFile(join(root,'tools/fixtures/storefront-wp72-meta-root-inverse-20261209.json'));
  assert.equal(sha(metaRaw),'756b772eb750448b784e6b35df3c5f460076567f508802fc90b41a819a9dc418');
  const meta=JSON.parse(metaRaw);
  if(sha(normalized(code))===meta.afterNormalizedSHA256) {
    for(const{afterStart,before,after}of[...meta.operations].reverse()) {
      assert.equal(code.slice(afterStart,afterStart+after.length),after,'Exact current Meta compatibility inverse span');
      code=code.slice(0,afterStart)+before+code.slice(afterStart+after.length);
    }
    assert.equal(sha(normalized(code)),meta.beforeNormalizedSHA256,'Every pre-compatibility renderer byte remains');
  }
  const raw=await readFile(join(root,'tools/fixtures/storefront-returning-root-inverse-20261208.json'));
  assert.equal(sha(raw),'0461bc8f68486f9850c2938bdba1c2fa21c52322bc55e16465326fd188009a7f');
  const recipe=JSON.parse(raw),hash=sha(normalized(code));
  if(hash===recipe.originalNormalizedSHA256)return code;
  assert.equal(hash,recipe.candidateNormalizedSHA256,'Only reviewed returning-browser source may be reversed');
  for(const{before,after}of[...recipe.operations].reverse()){
    assert.equal(code.split(after).length,2,'One exact reviewed returning-browser caller');
    code=code.replace(after,before);
  }
  assert.equal(sha(normalized(code)),recipe.originalNormalizedSHA256,'Every earlier renderer byte remains');
  return code;
}

/** Complete catalog/view inverses compose with the preceding request/head proof. */
async function inverseReturningRenderer(root,code,name) {
  const raw=await readFile(join(root,'tools/fixtures/storefront-returning-renderer-inverse-20261208.json'));
  assert.equal(sha(raw),'8cc18d3963a1582c7a3a7250b1d7c3314ad02a95a61173d1495d0396f67af321');
  const recipe=JSON.parse(raw).changes.find(row=>row.file.endsWith('/'+name));
  assert(recipe);
  if(name==='class-ktk-storefront-catalog-view.php') {
    // Undo exactly the three classic client bindings before applying the older
    // whole-file renderer proof. Neither a changed script nor PHP drift passes.
    const client=await readFile(join(root,'staging/wp-content/plugins/ktk-storefront/assets/storefront.js'));
    assert.equal(sha(client),'c88271e367c4819277df058385de26ff49a98072c4e8cc1816f5fc61238dc901');
    assert.equal(client.length,282437);
    assert.equal(sha(code),'4f565ae5ea4cbf01b8537f7a1dff7398223c73e38ec12ba6efb5dbb1d0aa8772');
    assert.equal(code.split(sha(client)).length,4);
    assert.equal(code.split(String(client.length)).length,4);
    code=code.replaceAll(sha(client),'87a91030acbabd3e5e92f65b14735af6ae127816e9b3fe75574cd419dd24496d')
      .replaceAll(String(client.length),'281526');
    assert.equal(sha(code),recipe.afterSHA256,'Exact pre-video renderer');
  }
  const normalize=value=>recipe.normalizeOnlyOwnManifestBinding
    ? value.replace(/const MANIFEST_SHA256 = '[a-f0-9]{64}';/,"const MANIFEST_SHA256 = '"+'0'.repeat(64)+"';") : value;
  let binding;
  if(recipe.normalizeOnlyOwnManifestBinding) {
    const matches=[...code.matchAll(/const MANIFEST_SHA256 = '([a-f0-9]{64})';/g)];
    assert.equal(matches.length,1);
    binding=sha(await readFile(join(root,'staging/wp-content/plugins/ktk-storefront/includes/product-view-manifest.php')));
    assert.equal(matches[0][1],binding,'Actual current manifest binding before returning inverse');
  }
  const original=code;code=normalize(code);
  if(sha(code)===recipe.beforeSHA256)return original;
  assert.equal(sha(code),recipe.afterSHA256,'Only reviewed returning catalog/view source may be reversed');
  for(const{afterStart,before,after}of[...recipe.operations].reverse()) {
    assert.equal(code.slice(afterStart,afterStart+after.length),after,'Exact returning renderer span');
    code=code.slice(0,afterStart)+before+code.slice(afterStart+after.length);
  }
  assert.equal(sha(code),recipe.beforeSHA256,'Every preceding catalog/view byte remains');
  return binding?code.replace("const MANIFEST_SHA256 = '"+'0'.repeat(64)+"';","const MANIFEST_SHA256 = '"+binding+"';"):code;
}
export const inverseReturningProductCatalog=(root,code)=>inverseReturningRenderer(root,code,'class-ktk-storefront-catalog-view.php');
export const inverseReturningProductView=(root,code)=>inverseReturningRenderer(root,code,'class-ktk-storefront-product-view.php');
