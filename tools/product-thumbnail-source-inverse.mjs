/** Narrow test-only inverses for the reviewed thumbnail/generated bindings. */
import {inverseNYECatalogBinding} from './nye-thumbnail-source-inverse.mjs';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const sha = value => createHash('sha256').update(value).digest('hex');
const prefix = 'staging/wp-content/plugins/ktk-storefront/';

export async function inverseThumbnailRootBinding(root, code) {
  const helper = sha(await readFile(join(root,prefix,'includes/class-ktk-storefront-product-thumbnails.php')));
  assert.equal(helper,'f8b541ea92750488c8e44fd903d3cdeed0d17071b27036d8c11a2c0f8e07a771');
  const start = code.indexOf('\t/** Missing/changed optional thumbnails retain the exact existing gallery. */');
  const end = code.indexOf('\tpublic static function staging_ga4_purchase_config()',start);
  assert(start>=0&&end>start);
  const method = code.slice(start,end);
  const current = "|| hash_file( 'sha256', $file ) !== '"+helper+"' ) { return null; }";
  assert.equal(method.split(current).length,2);
  const original = method.replace(helper,'c312523c0ada0ae20a9d23a947e4dc5fcc2b7f34d5b4836e668d6c6db7916653');
  assert.equal(sha(original),'09799aa99b4b137b2253e78a27d5eb26e9f90430d90e80a9ad160c805d76eb63');
  return code.slice(0,start)+original+code.slice(end);
}

export async function inverseThumbnailCatalogBinding(root, code) {
  code = await inverseNYECatalogBinding(root, code);
  const client = await readFile(join(root,prefix,'assets/storefront.js'));
  assert.equal(sha(client),'87a91030acbabd3e5e92f65b14735af6ae127816e9b3fe75574cd419dd24496d');
  assert.equal(client.length,281526);
  assert.equal(code.split(sha(client)).length,4);
  assert.equal(code.split(String(client.length)).length,4);
  const original = code.replaceAll(sha(client),'d91dfcc288598b6d9bef80600a7ea472d385f3cd4524b9ccc292b3910e8eb0e2')
    .replaceAll(String(client.length),'280106');
  assert.equal(sha(original),'2dac376f7204eae7de9135180a1e429940b055aa20ff080e0900e8ab3b108202');
  return original;
}
