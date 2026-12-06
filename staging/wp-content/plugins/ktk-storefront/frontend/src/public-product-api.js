const PUBLIC_PRODUCTS = new Set(['pub-crawl-28', 'nye-pub-crawl-32']);
const PUBLIC_READ_COOKIES = new Set([
  'ktk_consent_staging_v1',
  'ktk_consent_staging_choice_v1',
  '_ga',
  '_ga_58KDXF12R8',
  '_fbp',
  '_gcl_au',
]);

/** Only this public GET in its initial staging product document can use the pilot. */
export function publicProductRequest(config, path, options = {}, context = {}) {
  const original = `${config.restUrl}${path}`;
  const slug = config.path;
  if (!PUBLIC_PRODUCTS.has(slug)) return { url: original };
  const readUrl = `https://krawlthroughkrakow.com/staging/store2/${slug}/data.json`;
  if (path !== `/products/${slug}` || (options.method ?? 'GET') !== 'GET'
    || config.publicProductReadUrl !== readUrl
    || config.restUrl !== 'https://krawlthroughkrakow.com/staging/wp-json/ktk-storefront/v1'
    || config.baseUrl !== 'https://krawlthroughkrakow.com/staging/store2'
    || config.siteUrl !== 'https://krawlthroughkrakow.com/staging/'
    || context.origin !== 'https://krawlthroughkrakow.com'
    || ![`/staging/store2/${slug}/`, `/staging/store2/${slug}`].includes(context.pathname)
    || Object.keys(options).some(key => !['method', 'signal'].includes(key))) return { url: original };
  try {
    if (typeof context.getCookie !== 'function') return { url: original };
    // Read once: a changing cookie jar must not split the URL/credentials decision.
    const cookies = context.getCookie();
    if (cookies === '') return { url: readUrl };
    // NYE extends only empty-cookie reads. Keep every cookie-bearing NYE
    // request on the original REST URL with its original credentials.
    if (slug !== 'pub-crawl-28') return { url: original };
    if (typeof cookies !== 'string' || cookies.length > 16384 || /[\u0000-\u001f\u007f]/.test(cookies)) return { url: original };
    const names = cookies.split(';').map(part => {
      const cookie = part.trim(), equals = cookie.indexOf('=');
      return equals > 0 ? cookie.slice(0, equals) : '';
    });
    if (new Set(names).size !== names.length || names.some(name => !PUBLIC_READ_COOKIES.has(name))) return { url: original };
    // Only exact preference/measurement names observed in our staging consent
    // tests may be left out of this public-data read. The cookies themselves,
    // consent state and every booking/attribution request are unchanged.
    // Server/CDN cookie guards stay; no cookie-name patterns are accepted.
    return { url: readUrl, credentials: 'omit' };
  } catch { return { url: original }; }
}

export function productRequestUrl(config, path, options = {}, context = {}) {
  return publicProductRequest(config, path, options, context).url;
}
