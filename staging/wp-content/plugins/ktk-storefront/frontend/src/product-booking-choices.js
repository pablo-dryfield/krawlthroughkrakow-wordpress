import {getCountries,getCountryCallingCode} from 'libphonenumber-js/min';
import {getRegionName} from './product-booking-locales';
let countryOptions;
// The catalogue does not render this booking control. Construct its identical
// synchronous choices only when the first country selector needs them.
export function getCountryOptions() {
  countryOptions ??= [
    { value: '', label: 'Select a country' },
    ...getCountries()
      .map((code) => {
        const name = getRegionName(code) || code;
        const callingCode = getCountryCallingCode(code);
        return {
          value: code,
          label: `${name} (+${callingCode})`,
          searchText: `${name} ${code} +${callingCode}`,
        };
      })
      .sort((a, b) => a.label.localeCompare(b.label)),
  ];
  return countryOptions;
}
