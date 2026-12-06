const PUBLIC_PRODUCTS = new Set(["airport-transfer-42", "beauty-the-beast-stag-45", "boat-party-41", "bottomless-brunch-29", "brewery-tour-40", "bubble-football-43", "cycle-tour-50", "dwarf-arrest-38", "food-tour-krakow-48", "go-karting-30", "halloween-pub-crawl-51", "kazimierz-pub-crawl-33", "kidnapping-stag-prank-39", "krakow-late-night-bites-polish-street-food-and-drinks-tour-49", "life-drawing-session-37", "morning-wake-up-47", "nye-pub-crawl-32", "paintball-35", "party-bus-46", "polish-vodka-tasting-44", "private-pub-crawl-31", "pub-crawl-28", "shooting-range-34", "strip-club-36"]);
const PUBLIC_READ_COOKIES = new Set([
  'ktk_consent_staging_v1',
  'ktk_consent_staging_choice_v1',
  '_ga',
  '_ga_58KDXF12R8',
  '_fbp',
  '_gcl_au',
]);

/** A validated public initial document may read only its matching current public SPA route. */
export function publicProductRequest(config, path, options = {}, context = {}) {
  const original = `${config.restUrl}${path}`, initialSlug = config.path;
  if (initialSlug !== '' && !PUBLIC_PRODUCTS.has(initialSlug)) return { url: original };
  if (typeof path !== 'string') return { url: original };
  const slug = path === '/products' ? '' : path.startsWith('/products/') ? path.slice(10) : null;
  if (slug !== '' && !PUBLIC_PRODUCTS.has(slug)) return { url: original };
  const initialPage = '/staging/store2' + (initialSlug ? '/' + initialSlug : '');
  const pagePath = '/staging/store2' + (slug ? '/' + slug : '');
  const readUrl = `https://krawlthroughkrakow.com${pagePath}/data.json`;
  if ((options.method ?? 'GET') !== 'GET'
    || config.publicProductReadUrl !== `https://krawlthroughkrakow.com${initialPage}/data.json`
    || config.restUrl !== 'https://krawlthroughkrakow.com/staging/wp-json/ktk-storefront/v1'
    || config.baseUrl !== 'https://krawlthroughkrakow.com/staging/store2'
    || config.siteUrl !== 'https://krawlthroughkrakow.com/staging/'
    || context.origin !== 'https://krawlthroughkrakow.com'
    || ![pagePath + '/', pagePath].includes(context.pathname)
    || Object.keys(options).some(key => !['method', 'signal'].includes(key))) return { url: original };
  try {
    if (typeof context.getCookie !== 'function') return { url: original };
    const cookies = context.getCookie();
    if (cookies === '') return { url: readUrl };
    // Preserve the already reviewed initial Pub Crawl cookie/credentials exception.
    // All newly admitted or SPA cookie-bearing reads keep their original REST request.
    if (slug !== 'pub-crawl-28' || initialSlug !== slug) return { url: original };
    if (typeof cookies !== 'string' || cookies.length > 16384 || /[\u0000-\u001f\u007f]/.test(cookies)) return { url: original };
    const names = cookies.split(';').map(part => {
      const cookie = part.trim(), equals = cookie.indexOf('=');
      return equals > 0 ? cookie.slice(0, equals) : '';
    });
    if (new Set(names).size !== names.length || names.some(name => !PUBLIC_READ_COOKIES.has(name))) return { url: original };
    return { url: readUrl, credentials: 'omit' };
  } catch { return { url: original }; }
}
export function productRequestUrl(config, path, options = {}, context = {}) {
  return publicProductRequest(config, path, options, context).url;
}
