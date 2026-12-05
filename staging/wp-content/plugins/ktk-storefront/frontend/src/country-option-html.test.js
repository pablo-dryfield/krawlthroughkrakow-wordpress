import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { getCountryOptions } from './booking-formatters.js';
import { nativeCountryOptionMarkup } from './country-option-html.js';

const referenceMarkup = (options) => options.map(({ value, label }) => (
  renderToStaticMarkup(React.createElement('option', { value }, label))
)).join('').replaceAll('&#x27;', '&#39;');

test('the complete native list matches React option serialization without changing country data or order', () => {
  const options = Object.freeze(getCountryOptions().map((option) => Object.freeze({ ...option })));
  const before = JSON.stringify(options);
  const markup = nativeCountryOptionMarkup(options);
  assert.equal(markup, referenceMarkup(options));
  assert.equal((markup.match(/<option /g) || []).length, options.length);
  assert.equal(JSON.stringify(options), before);
  assert.equal(nativeCountryOptionMarkup(options), markup);
});

test('attribute and label payloads remain literal option data under the independent React serializer', () => {
  const payloads = [
    '', 'PL', 'Côte d’Ivoire', 'São Tomé & Príncipe', 'Åland Islands',
    `"'><script>window.injected=true</script><img src=x onerror='bad()'> &`,
    '&amp; &#x27; &quot; already written as text',
  ];
  const options = payloads.map((text) => ({ value: text, label: text }));
  const markup = nativeCountryOptionMarkup(options);
  assert.equal(markup, referenceMarkup(options));
  assert.equal((markup.match(/<option /g) || []).length, options.length);
  assert.equal(markup.includes('<script>'), false);
  assert.equal(markup.includes('<img '), false);
});
