/** The seven reviewed receipt/credit display changes compose with earlier source proofs. */
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const sha = value => createHash('sha256').update(value).digest('hex');

export async function inversePreparedUpgradeSource(root, current) {
  const raw = await readFile(join(root, 'tools/fixtures/storefront-prepared-upgrade-inverse.json'));
  assert.equal(sha(raw), '7391b1d83479e0638570aea4a5c9219ebdbbab2257c3ce6d53f4b7e700d037b8');
  const recipe = JSON.parse(raw);
  assert.equal(sha(current), recipe.afterSHA256, 'Entire reviewed upgrade client');
  const lines = current.split('\n');
  for (const {index, remove, replace} of [...recipe.operations].reverse()) lines.splice(index, remove, ...replace);
  const previous = lines.join('\n');
  assert.equal(sha(previous), recipe.beforeSHA256, 'Every preceding success, consent and attribution byte remains');
  return previous;
}
