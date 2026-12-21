import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {readSuccessBindings} from './product-client-source.mjs';
const sha=value=>createHash('sha256').update(value).digest('hex');
const priorCss='8ba96a4e70fe4d62b73cc40cb48144bf7a611c4bc47f3f7c576cae3105859eef';
function replaceExact(source, from, to, count) {
  assert.equal(source.split(from).length, count + 1);
  return source.replaceAll(from, to);
}
function normalized(code) {
  const pattern=/\$expected = '[a-f0-9]{64}'; \/\/ Generated product-(?:view|module) binding\./g;
  assert.equal([...code.matchAll(pattern)].length,2);
  return code.replace(pattern,part=>part.replace(/'[a-f0-9]{64}'/,"'"+'0'.repeat(64)+"'"));
}

/** Reverse only the four reviewed returning-browser caller changes, with a complete-source binding. */
export async function inverseReturningProductRoot(root,code) {
  // Reverse the two receipt API additions and three CSS bindings before
  // checking the entire earlier renderer, including its Meta compatibility.
  // Complete-source hashes remain mandatory; unrelated changes cannot acquire
  // a historical identity by sharing a Meta string or dependency fingerprint.
  const metaRaw=await readFile(join(root,'tools/fixtures/storefront-wp72-meta-root-inverse-20261209.json'));
  assert.equal(sha(metaRaw),'756b772eb750448b784e6b35df3c5f460076567f508802fc90b41a819a9dc418');
  const meta=JSON.parse(metaRaw);
  const current=await readSuccessBindings(root);
  if(sha(normalized(code))===current.rootNormalizedSHA256) {
    code=replaceExact(code,current.recoveryProxy.after,current.recoveryProxy.before,1);
    for (const added of current.addedPhp) code=replaceExact(code,added,'',1);
    // Both consent-font guards pin the same notice. Restore their precise
    // pre-email identity before verifying the complete historical root.
    code=replaceExact(code,'1c99b10896620e99e6d1557d0a28dfe682b181c9b7dab1442d455c34264c2d27','48fb447b3fa5519be972f34921eb13d8f728c57e8944103281ddaeda4aac707d',2);
    code=replaceExact(code,current.cssSHA256,priorCss,3);
    assert.equal(sha(normalized(code)),meta.afterNormalizedSHA256);
  }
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
    const current=await readSuccessBindings(root);
    const css=await readFile(join(root,'staging/wp-content/plugins/ktk-storefront/assets/storefront.css'));
    assert.equal(sha(client),current.clientSHA256);
    assert.equal(client.length,current.clientBytes);
    assert.equal(sha(css),current.cssSHA256);
    assert.equal(css.length,current.cssBytes);
    assert.equal(sha(code),current.catalogSHA256);
    const priorClient='c88271e367c4819277df058385de26ff49a98072c4e8cc1816f5fc61238dc901';
    code=replaceExact(code,current.cssSHA256,priorCss,3);
    code=replaceExact(code,String(css.length),'87008',2);
    code=replaceExact(code,current.clientSHA256,priorClient,3);
    code=replaceExact(code,String(client.length),'282437',3);
    assert.equal(sha(code),'4f565ae5ea4cbf01b8537f7a1dff7398223c73e38ec12ba6efb5dbb1d0aa8772');
    code=replaceExact(code,priorClient,'87a91030acbabd3e5e92f65b14735af6ae127816e9b3fe75574cd419dd24496d',3);
    code=replaceExact(code,'282437','281526',3);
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
