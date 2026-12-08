import {readInitialProduct as readOriginalProduct} from './initial-product.js';
import {publicProductContextAllowed} from './returning-browser-context.js';
export {prepareProductHydration, prepareProductFallback} from './initial-product.js';
export {publicProductContextAllowed} from './returning-browser-context.js';

/** Optional Pub Crawl module only. The classic client keeps its original reader. */
export function readInitialProduct(doc, location, config) {
  const original = readOriginalProduct(doc, location, config);
  if (original) return original;
  try {
    if (!publicProductContextAllowed(location, doc.cookie)) return null;
    const url = new URL(location.href);
    // Reuse the unchanged source-marked public data decoder after validating the
    // complete original browser context. These local adapter objects never alter
    // document.cookie, window.location, storage, actual requests or attribution.
    return readOriginalProduct({cookie: '', getElementById: id => doc.getElementById(id)},
      {href: url.origin + url.pathname}, config);
  } catch { return null; }
}
