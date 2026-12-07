/** Prove the optional enqueue/tag delta against the entire preceding renderer. */
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const sha = value => createHash('sha256').update(value).digest('hex');

export async function inverseProductModuleRoot(root, code, helperSHA256) {
  const raw = await readFile(join(root, 'tools/fixtures/storefront-product-module-root-inverse-20261207.json'));
  assert.equal(sha(raw), '4788f24f9dadf3167d9f8042d624fd0110804ed62f426faab2b7083f2b3c04ef');
  const recipe = JSON.parse(raw);
  for (const kind of ['view', 'module']) {
    const pattern = new RegExp("\\$expected = '([a-f0-9]{64})'; // Generated product-" + kind + ' binding\\.', 'g');
    const matches = [...code.matchAll(pattern)];
    assert.equal(matches.length, 1); assert.equal(matches[0][1], helperSHA256);
    code = code.replace(pattern, "$expected = '" + recipe.originalHelperSHA256 + "'; // Generated product-" + kind + ' binding.');
  }
  for (const {index, before, after} of [...recipe.operations].reverse()) {
    assert.equal(code.slice(index, index + after.length), after, 'Exact optional module caller inverse');
    code = code.slice(0, index) + before + code.slice(index + after.length);
  }
  assert.equal(sha(code), recipe.originalRootSHA256, 'Entire preceding renderer remains exact');
  // The earlier renderer proof independently verifies its current helper binding.
  return code.replace("$expected = '" + recipe.originalHelperSHA256 + "'; // Generated product-view binding.",
    "$expected = '" + helperSHA256 + "'; // Generated product-view binding.");
}
