/** Optional module variant; the classic source and every business callback stay intact. */
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const sha = value => createHash('sha256').update(value).digest('hex');
export const PRODUCT_CLIENT_RECIPE_SHA256 = '5a66652a23064e495679d41f442502c2c75014b5bb166372cf98e50dd51aaac5';

export async function readSuccessBindings(root) {
  const raw = await readFile(join(root, 'tools/fixtures/storefront-success-groups-bindings.json'));
  assert.equal(sha(raw), 'f361b0625036f14cac641ea6c822d72781d5bc1a30225776fea2eebd457bd503',
    'Reviewed product group, receipt and NYE Pixel changes');
  return JSON.parse(raw);
}

export function inverseProductClient(code, recipe) {
  for (const operation of [...recipe.operations].reverse()) {
    const {index, before, after} = operation;
    assert.equal(code.slice(index, index + after.length), after, 'Exact optional-client inverse segment');
    code = code.slice(0, index) + before + code.slice(index + after.length);
  }
  assert.equal(sha(code), recipe.sourceMainSHA256, 'Complete original main source');
  return code;
}

export async function productClientSource(root) {
  const frontend = join(root, 'staging/wp-content/plugins/ktk-storefront/frontend');
  const raw = await readFile(join(root, 'tools/fixtures/storefront-returning-client-source-inverse-20261208.json'));
  assert.equal(sha(raw), PRODUCT_CLIENT_RECIPE_SHA256, 'Reviewed complete source recipe');
  const recipe = JSON.parse(raw);
  // Only the offsets and complete input/output fingerprints change. Every
  // transformation and its inverse still use the original exact source text.
  const updated = await readSuccessBindings(root);
  assert.equal(updated.positions.length, recipe.operations.length);
  recipe.sourceMainSHA256 = updated.sourceMainSHA256;
  recipe.compiledMainSHA256 = updated.compiledMainSHA256;
  recipe.operations.forEach((op, i) => { op.index = updated.positions[i]; });
  const original = await readFile(join(frontend, 'src/main.jsx'), 'utf8');
  assert.equal(sha(original), recipe.sourceMainSHA256, 'Reviewed classic main');
  let code = original;
  for (const {before, after, index} of recipe.operations) {
    assert.equal(code.split(before).length, 2, 'One exact original source anchor');
    assert.equal(code.indexOf(before), index, 'Reviewed operation position');
    code = code.slice(0, index) + after + code.slice(index + before.length);
  }
  assert.equal(sha(code), recipe.compiledMainSHA256, 'Reviewed optional main');
  assert.equal(inverseProductClient(code, recipe), original);

  const formatter = await readFile(join(frontend, 'src/booking-formatters.js'), 'utf8');
  const start = formatter.indexOf('// The catalogue');
  const end = formatter.indexOf('function lazyDateFormatter', start);
  assert(start > 0 && end > start);
  const countryBlock = formatter.slice(start, end);
  const locales = formatter
    .replace("import { getCountries, getCountryCallingCode } from 'libphonenumber-js/min';", '')
    .replace('let countryOptions;', '').replace(countryBlock, '');
  assert(!locales.includes('libphonenumber'));
  const choices = ("import {getCountries,getCountryCallingCode} from 'libphonenumber-js/min';\n"
    + "import {getRegionName} from './product-booking-locales';\nlet countryOptions;\n" + countryBlock).trimEnd() + '\n';
  assert.equal(await readFile(join(frontend, 'src/product-booking-locales.js'), 'utf8'), locales,
    'Original shared locale/date formatter bodies');
  assert.equal(await readFile(join(frontend, 'src/product-booking-choices.js'), 'utf8'), choices,
    'Original full country choices');
  return {original, code, recipe};
}
