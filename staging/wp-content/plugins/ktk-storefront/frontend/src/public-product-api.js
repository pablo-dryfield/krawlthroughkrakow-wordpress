const PRODUCT_PATH = '/products/pub-crawl-28';
const READ_URL = 'https://krawlthroughkrakow.com/staging/store2/pub-crawl-28/data.json';

/** Only this public GET in its initial staging product document can use the pilot. */
export function productRequestUrl(config, path, options = {}, context = {}) {
  const original = `${config.restUrl}${path}`;
  if (path !== PRODUCT_PATH || (options.method ?? 'GET') !== 'GET'
    || config.publicProductReadUrl !== READ_URL || config.path !== 'pub-crawl-28'
    || config.restUrl !== 'https://krawlthroughkrakow.com/staging/wp-json/ktk-storefront/v1'
    || config.baseUrl !== 'https://krawlthroughkrakow.com/staging/store2'
    || config.siteUrl !== 'https://krawlthroughkrakow.com/staging/'
    || context.origin !== 'https://krawlthroughkrakow.com'
    || !['/staging/store2/pub-crawl-28/', '/staging/store2/pub-crawl-28'].includes(context.pathname)) return original;
  try {
    if (typeof context.getCookie !== 'function' || context.getCookie() !== '') return original;
  } catch { return original; }
  return READ_URL;
}
