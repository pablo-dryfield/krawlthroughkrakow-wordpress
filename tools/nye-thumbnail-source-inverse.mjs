/** Test-only exact inverses for NYE image metadata dependency updates. */
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {inverseProductHeadCatalog} from './product-head-source-inverse.mjs';
const sha = value => createHash('sha256').update(value).digest('hex');
const prefix = 'staging/wp-content/plugins/ktk-storefront/includes/';
async function recipe(root) {
  const raw = await readFile(join(root, 'tools/fixtures/nye-thumbnail-codec-source-inverse-20261207.json'));
  assert.equal(sha(raw), 'a719cbc87b885706705db0f19338a0d5f685a066057c0be3d04629dba0819f56');
  const value = JSON.parse(raw);
  assert.equal(value.version, 2);
  const previous = await readFile(join(root, 'tools/fixtures/nye-thumbnail-codec-source-inverse-after-240-20261207.json'));
  assert.equal(sha(previous), 'ea23ad49536ef61a0c77ca0b17f271d5077ba6b81ff075dbf42f1ec3d5013e4d');
  assert.deepEqual(value.intermediate, JSON.parse(previous));
  return value;
}
export async function inverseNYEResolverBinding(root, code) {
  const value = await recipe(root);
  assert.equal(sha(await readFile(join(root, prefix, 'class-ktk-storefront-product-responsive.php'))), value.helperAfterSHA256);
  assert.equal(sha(code), value.publicAfterSHA256, 'Complete current resolver source');
  assert.equal(code.split(value.helperAfterSHA256).length, value.publicBindingOccurrences + 1);
  const intermediate = code.replaceAll(value.helperAfterSHA256, value.intermediate.helperAfterSHA256);
  assert.equal(sha(intermediate), value.intermediate.publicAfterSHA256, 'Complete verified240px resolver');
  const restored = intermediate.replaceAll(value.intermediate.helperAfterSHA256, value.helperBeforeSHA256);
  assert.equal(sha(restored), value.publicBeforeSHA256, 'Complete preceding resolver; only its helper binding changes');
  return restored;
}
export async function inverseNYECatalogBinding(root, code) {
  code = await inverseProductHeadCatalog(root, code);
  const value = await recipe(root);
  await inverseNYEResolverBinding(root, await readFile(join(root, prefix, 'class-ktk-storefront-public-content.php'), 'utf8'));
  assert.equal(sha(code), value.catalogAfterSHA256, 'Complete current catalogue source');
  assert.equal(code.split(value.publicAfterSHA256).length, value.catalogBindingOccurrences + 1);
  const intermediate = code.replaceAll(value.publicAfterSHA256, value.intermediate.publicAfterSHA256);
  assert.equal(sha(intermediate), value.intermediate.catalogAfterSHA256, 'Complete verified240px catalogue');
  const restored = intermediate.replaceAll(value.intermediate.publicAfterSHA256, value.publicBeforeSHA256);
  assert.equal(sha(restored), value.catalogBeforeSHA256, 'Complete preceding catalogue; only its two resolver bindings change');
  return restored;
}
