import { getCountries, getCountryCallingCode } from 'libphonenumber-js/min';

let regionNames;
let countryOptions;

export function getRegionName(code) {
  regionNames ??= new Intl.DisplayNames(['en'], { type: 'region' });
  return regionNames.of(code);
}

// The catalogue does not render this booking control. Construct its identical
// synchronous choices only when the first country selector needs them.
export function getCountryOptions() {
  countryOptions ??= [
    { value: '', label: 'Select a country' },
    ...getCountries()
      .map((code) => ({
        value: code,
        label: `${getRegionName(code) || code} (+${getCountryCallingCode(code)})`,
        searchText: `${getRegionName(code) || code} ${code} +${getCountryCallingCode(code)}`,
      }))
      .sort((a, b) => a.label.localeCompare(b.label)),
  ];
  return countryOptions;
}

function lazyDateFormatter(options) {
  let formatter;
  return {
    format(value) {
      formatter ??= new Intl.DateTimeFormat('en-GB', options);
      return formatter.format(value);
    },
  };
}

export const cartDateFormatter = lazyDateFormatter({ day: 'numeric', month: 'short', year: 'numeric' });
export const monthFormatter = lazyDateFormatter({ month: 'long', year: 'numeric' });
export const selectedDateFormatter = lazyDateFormatter({ day: 'numeric', month: 'short', year: 'numeric' });
export const weekdayFormatter = lazyDateFormatter({ weekday: 'short' });
