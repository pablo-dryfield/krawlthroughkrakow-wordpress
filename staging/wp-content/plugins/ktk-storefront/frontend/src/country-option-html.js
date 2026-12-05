function escapeCountryOptionHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[character]));
}

/** Trusted country data still passes through full attribute/text escaping. */
export function nativeCountryOptionMarkup(options) {
  return options.map((option) => (
    '<option value="' + escapeCountryOptionHTML(option.value) + '">'
    + escapeCountryOptionHTML(option.label) + '</option>'
  )).join('');
}
