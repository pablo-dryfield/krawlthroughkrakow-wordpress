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
