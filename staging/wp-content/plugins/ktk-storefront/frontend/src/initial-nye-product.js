/** NYE public presentation only; fresh metadata still authorises all booking. */
export { prepareProductHydration, prepareProductFallback } from './initial-product.js';

// NYE retains its original full-navigation fallback for query/cookie contexts.
// This module does not extend the separately approved Pub Crawl cache pilot.
export function publicProductContextAllowed() { return false; }

export function readInitialProduct(doc, location, config) {
  try {
    const url = new URL(location.href);
    if (url.origin !== 'https://krawlthroughkrakow.com'
      || !['/staging/store2/nye-pub-crawl-32', '/staging/store2/nye-pub-crawl-32/'].includes(url.pathname)
      || url.search || url.hash || doc.cookie !== ''
      || config.siteUrl !== 'https://krawlthroughkrakow.com/staging/'
      || config.baseUrl !== 'https://krawlthroughkrakow.com/staging/store2'
      || config.restUrl !== 'https://krawlthroughkrakow.com/staging/wp-json/ktk-storefront/v1'
      || config.path !== 'nye-pub-crawl-32'
      || doc.getElementById('ktk-storefront-root')?.getAttribute('data-ktk-product-hydration') !== '1') return null;
    const element = doc.getElementById('ktk-storefront-product-bootstrap');
    if (!element || element.getAttribute('type') !== 'application/json'
      || typeof element.textContent !== 'string' || element.textContent.length > 1048576) return null;
    const value = JSON.parse(element.textContent);
    const product = value.product;
    if (value.version !== 1 || value.baseUrl !== config.baseUrl || value.path !== config.path
      || !product || product.id !== 32 || product.slug !== config.path
      || typeof product.name !== 'string' || !product.name.trim() || product.name.length > 500
      || typeof product.price?.amount !== 'number' || !Number.isFinite(product.price.amount) || product.price.amount < 0
      || product.price.currency !== 'PLN'
      || !product.config || typeof product.config !== 'object' || Array.isArray(product.config)
      || !Array.isArray(product.addons) || product.addons.length > 200
      || !Array.isArray(product.images) || product.images.length > 200
      || value.cancellationPolicy !== null && (typeof value.cancellationPolicy !== 'object' || Array.isArray(value.cancellationPolicy))) return null;
    function safe(node, depth = 0) {
      if (depth > 20) return false;
      if (node && typeof node === 'object') {
        return Object.keys(node).every(key => !['__proto__', 'constructor', 'prototype'].includes(key) && safe(node[key], depth + 1));
      }
      return true;
    }
    return safe(value) ? { product, cancellationPolicy: value.cancellationPolicy } : null;
  } catch { return null; }
}
