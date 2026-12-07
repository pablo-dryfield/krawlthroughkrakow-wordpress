/** Initial public presentation only. A fresh metadata response still gates booking. */
export function readInitialProduct(doc, location, config) {
  try {
    const url = new URL(location.href);
    if (url.origin !== 'https://krawlthroughkrakow.com'
      || !['/staging/store2/pub-crawl-28', '/staging/store2/pub-crawl-28/'].includes(url.pathname)
      || url.search || url.hash || doc.cookie !== ''
      || config.siteUrl !== 'https://krawlthroughkrakow.com/staging/'
      || config.baseUrl !== 'https://krawlthroughkrakow.com/staging/store2'
      || config.restUrl !== 'https://krawlthroughkrakow.com/staging/wp-json/ktk-storefront/v1'
      || config.path !== 'pub-crawl-28'
      || doc.getElementById('ktk-storefront-root')?.getAttribute('data-ktk-product-hydration') !== '1') return null;
    const element = doc.getElementById('ktk-storefront-product-bootstrap');
    if (!element || element.getAttribute('type') !== 'application/json'
      || typeof element.textContent !== 'string' || element.textContent.length > 1048576) return null;
    const value = JSON.parse(element.textContent);
    const product = value.product;
    if (value.version !== 1 || value.baseUrl !== config.baseUrl || value.path !== config.path
      || !product || product.id !== 28 || product.slug !== config.path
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

/** Match the server tree after known cache-classifier formatting, without edits to business data. */
export function prepareProductHydration(root) {
  if (root?.getAttribute('data-ktk-product-hydration') !== '1') return;
  const walker = root.ownerDocument.createTreeWalker(root, 4), formatting = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (/^[ \t\r\n]*[\r\n][ \t\r\n]*$/.test(node.data)
      && node.parentElement?.children.length
      && !node.parentElement.closest('pre,textarea,script,style')) formatting.push(node);
  }
  for (const node of formatting) node.remove();
}

/** Unknown or storage-denied initial states retain a usable public contact fallback. */
export function prepareProductFallback(root) {
  if (root?.getAttribute('data-ktk-product-hydration') !== '1') return;
  for (const element of root.querySelectorAll('.ktk-cart-link, .ktk-gallery__thumbs, .ktk-gallery__stage > span')) element.remove();
}
