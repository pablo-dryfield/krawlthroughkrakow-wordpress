const PRODUCT_PATH = '/products/pub-crawl-28';
const READ_URL = 'https://krawlthroughkrakow.com/staging/store2/pub-crawl-28/data.json';
const PUBLIC_PREFERENCE_COOKIES = new Set([
  'ktk_consent_staging_v1',
  'ktk_consent_staging_choice_v1',
]);

/** Only this public GET in its initial staging product document can use the pilot. */
export function publicProductRequest(config, path, options = {}, context = {}) {
  const original = `${config.restUrl}${path}`;
  if (path !== PRODUCT_PATH || (options.method ?? 'GET') !== 'GET'
    || config.publicProductReadUrl !== READ_URL || config.path !== 'pub-crawl-28'
    || config.restUrl !== 'https://krawlthroughkrakow.com/staging/wp-json/ktk-storefront/v1'
    || config.baseUrl !== 'https://krawlthroughkrakow.com/staging/store2'
    || config.siteUrl !== 'https://krawlthroughkrakow.com/staging/'
    || context.origin !== 'https://krawlthroughkrakow.com'
    || !['/staging/store2/pub-crawl-28/', '/staging/store2/pub-crawl-28'].includes(context.pathname)
    || Object.keys(options).some(key => !['method', 'signal'].includes(key))) return { url: original };
  try {
    if (typeof context.getCookie !== 'function') return { url: original };
    // Read once: a changing cookie jar must not split the URL/credentials decision.
    const cookies = context.getCookie();
    if (cookies === '') return { url: READ_URL };
    if (typeof cookies !== 'string' || cookies.length > 16384 || /[\u0000-\u001f\u007f]/.test(cookies)) return { url: original };
    const names = cookies.split(';').map(part => {
      const cookie = part.trim(), equals = cookie.indexOf('=');
      return equals > 0 ? cookie.slice(0, equals) : '';
    });
    if (new Set(names).size !== names.length || names.some(name => !PUBLIC_PREFERENCE_COOKIES.has(name))) return { url: original };
    // Only the two reviewed first-party preference cookies may be left out of
    // this public-data read. The cookies themselves, consent state and every
    // booking/attribution request are unchanged. Server/CDN cookie guards stay.
    return { url: READ_URL, credentials: 'omit' };
  } catch { return { url: original }; }
}

export function productRequestUrl(config, path, options = {}, context = {}) {
  return publicProductRequest(config, path, options, context).url;
}
