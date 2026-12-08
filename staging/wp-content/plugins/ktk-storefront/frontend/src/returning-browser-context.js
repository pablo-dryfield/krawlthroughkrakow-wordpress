const COOKIE_NAMES = new Set([
  'ktk_consent_staging_v1', 'ktk_consent_staging_choice_v1',
  '_iub_cs-s4338574', '_iub_cs-42008139', '_iub_cs-s4338574-uspr',
  '_ga', '_gcl_au', '_gcl_aw', '_gcl_dc', '_gcl_gs', '_fbp', '_fbc',
]);
const QUERY_NAMES = new Set(['utm_source', 'utm_medium', 'utm_campaign', 'utm_id', 'utm_term', 'utm_content', 'ad_id', 'gclid', 'gbraid', 'wbraid', 'fbclid']);
function boundedText(value, limit) {
  encodeURIComponent(value); // Reject ill-formed UTF-16 as PHP rejects invalid UTF-8.
  return !/[\u0000-\u001f\u007f]/.test(value) && new TextEncoder().encode(value).length <= limit;
}

/** Public DOM reuse only; no storage/consent/API/cache/attribution value is changed. */
export function publicProductContextAllowed(location, cookies) {
  try {
    const url = new URL(location.href);
    if (url.origin !== 'https://krawlthroughkrakow.com' || url.username || url.password
      || !['/staging/store2/pub-crawl-28', '/staging/store2/pub-crawl-28/'].includes(url.pathname)
      || !['', '#book'].includes(url.hash) || typeof cookies !== 'string'
      || !boundedText(cookies, 16384)) return false;
    if (cookies !== '') {
      const parts = cookies.split(';'), names = new Set();
      if (parts.length > 16) return false;
      for (const part of parts) {
        const pair = part.replace(/^ +| +$/g, ''), equals = pair.indexOf('='), name = pair.slice(0, equals);
        if (equals <= 0 || names.has(name) || !(COOKIE_NAMES.has(name) || /^_ga_[A-Z0-9]{6,32}$/.test(name))) return false;
        const value = decodeURIComponent(pair.slice(equals + 1));
        if (!boundedText(value, 4096)) return false;
        names.add(name);
      }
    }
    const raw = url.search.slice(1);
    if (!raw) return url.search === '' && !location.href.split('#', 1)[0].includes('?');
    if (!boundedText(raw, 4096) || /[\u0020#;]/.test(raw)) return false;
    const names = new Set();
    for (const pair of raw.split('&')) {
      const equals = pair.indexOf('='), name = pair.slice(0, equals);
      if (equals <= 0 || !QUERY_NAMES.has(name) || names.has(name)) return false;
      if (!boundedText(decodeURIComponent(pair.slice(equals + 1).replace(/\+/g, ' ')), 1024)) return false;
      names.add(name);
    }
    return true;
  } catch { return false; }
}
