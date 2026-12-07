

let regionNames;


export function getRegionName(code) {
  regionNames ??= new Intl.DisplayNames(['en'], { type: 'region' });
  return regionNames.of(code);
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
