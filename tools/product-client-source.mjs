/** Optional module variant; the classic source and every business callback stay intact. */
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const sha = value => createHash('sha256').update(value).digest('hex');
export const PRODUCT_CLIENT_RECIPE_SHA256 = 'e78eb2a8d2aa8c02203fe9107c7fe8f2cd72927461c2ac70bf10e586de03b878';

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
