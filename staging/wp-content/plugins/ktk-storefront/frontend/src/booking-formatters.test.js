import test from 'node:test';
import assert from 'node:assert/strict';
import { getCountries, getCountryCallingCode } from 'libphonenumber-js/min';

test('booking-only locale work stays absent at import, with exact synchronous labels and cached formats on first use', async () => {
  const NativeNames = Intl.DisplayNames;
  const NativeDates = Intl.DateTimeFormat;
  let namesCreated = 0;
  let datesCreated = 0;
  Intl.DisplayNames = class extends NativeNames { constructor(...args) { super(...args); namesCreated++; } };
  Intl.DateTimeFormat = class extends NativeDates { constructor(...args) { super(...args); datesCreated++; } };
  try {
    const current = await import('./booking-formatters.js?isolated-lazy-contract');
    assert.equal(namesCreated, 0);
    assert.equal(datesCreated, 0);
    const names = new NativeNames(['en'], {type:'region'});
    const expected = [{value:'',label:'Select a country'}, ...getCountries().map(code => ({value:code,label:`${names.of(code) || code} (+${getCountryCallingCode(code)})`,searchText:`${names.of(code) || code} ${code} +${getCountryCallingCode(code)}`})).sort((a,b)=>a.label.localeCompare(b.label))];
    const options = current.getCountryOptions();
    assert.deepEqual(options, expected);
    assert.equal(current.getCountryOptions(), options);
    assert.equal(namesCreated, 1);
    assert.equal(datesCreated, 0);
    for (const code of getCountries()) assert.equal(current.getRegionName(code), names.of(code));
    const definitions = {cartDateFormatter:{day:'numeric',month:'short',year:'numeric'},monthFormatter:{month:'long',year:'numeric'},selectedDateFormatter:{day:'numeric',month:'short',year:'numeric'},weekdayFormatter:{weekday:'short'}};
    for (const [key, config] of Object.entries(definitions)) {
      const reference = new NativeDates('en-GB', config);
      for (const value of [new Date(2024,1,29),new Date(2026,2,29,1,30),new Date(2026,11,31,23,59),new Date(2027,0,1)]) assert.equal(current[key].format(value), reference.format(value));
      assert.throws(() => current[key].format(new Date('invalid')), RangeError);
    }
    assert.equal(datesCreated, 4);
    assert.equal(namesCreated, 1);
  } finally {
    Intl.DisplayNames = NativeNames;
    Intl.DateTimeFormat = NativeDates;
  }
});
