export function publicStorefrontHref(baseUrl, path = '') {
  const base = String(baseUrl).replace(/\/+$/, '');
  return `${base}/${path ? `${encodeURIComponent(path)}/` : ''}`;
}

export function followPublicLink(event, navigate, path) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  navigate(path);
}

export function completePublicContentHandoff(doc) {
  const fallback = doc.getElementById('ktk-storefront-public-content');
  const root = doc.getElementById('ktk-storefront-root');
  root?.removeAttribute?.('data-ktk-catalog-hydration');
  root?.removeAttribute?.('data-ktk-product-hydration');
  if (!fallback || !root) return;
  root.hidden = false;
  fallback.remove();
}

/** Restore React's source tree after HTML classifiers add formatting whitespace. */
export function prepareCatalogHydration(root) {
  if (root?.getAttribute('data-ktk-catalog-hydration') !== '1') return;
  const walker = root.ownerDocument.createTreeWalker(root, 4), formatting = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (/^[ \t\r\n]*[\r\n][ \t\r\n]*$/.test(node.data)
      && node.parentElement?.children.length
      && !node.parentElement.closest('pre,textarea,script,style')) formatting.push(node);
  }
  for (const node of formatting) node.remove();
  // The host may adjust these hints. Keep the existing catalogue image policy
  // consistent on both sides of hydration without changing image URLs or data.
  [...root.querySelectorAll('.ktk-product-card__media img')].forEach((image, index) => {
    image.setAttribute('loading', index === 0 ? 'eager' : 'lazy');
    if (index === 0) image.setAttribute('fetchpriority', 'high');
    else image.removeAttribute('fetchpriority');
  });
}

/** Only the initial staging catalogue may reuse its already-public server data. */
export function readInitialCatalog(doc, location, config) {
  try {
    const current = new URL(location.href);
    const base = new URL(config.baseUrl, current);
    if (current.origin !== base.origin || base.pathname.replace(/\/$/, '') !== '/staging/store2'
      || current.pathname.replace(/\/$/, '') !== base.pathname.replace(/\/$/, '')
      || current.search || current.hash || config.path) return null;
    const fallback = doc.getElementById('ktk-storefront-public-content');
    const hydration = doc.getElementById('ktk-storefront-root')?.getAttribute?.('data-ktk-catalog-hydration') === '1';
    if (!fallback && !hydration) return null;
    const element = doc.getElementById('ktk-storefront-catalog-bootstrap');
    if (!element || element.getAttribute('type') !== 'application/json' || element.textContent.length > 1048576) return null;
    const data = JSON.parse(element.textContent);
    if (data.version !== 1 || data.baseUrl !== `${base.origin}/staging/store2/`
      || !Array.isArray(data.products) || !data.products.length || data.products.length > 200) return null;
    const ids = new Set(), slugs = new Set();
    for (const product of data.products) {
      if (!product || !Number.isSafeInteger(product.id) || product.id <= 0 || ids.has(product.id)
        || typeof product.slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(product.slug) || slugs.has(product.slug)
        || typeof product.name !== 'string' || !product.name.trim() || product.name.length > 500
        || typeof product.price?.amount !== 'number' || !Number.isFinite(product.price.amount) || product.price.amount < 0
        || typeof product.price?.currency !== 'string' || !/^[A-Z]{3}$/.test(product.price.currency)) return null;
      ids.add(product.id); slugs.add(product.slug);
    }
    return data.products;
  } catch { return null; }
}

/** A fresh, unchanged JSON response need not reconcile the whole catalogue. */
export function resolveCatalogRefresh(current, products) {
  if (!current.loading && !current.error && Array.isArray(current.products) && Array.isArray(products)) {
    try {
      if (JSON.stringify(current.products) === JSON.stringify(products)) return current;
    } catch { /* Unknown data keeps the ordinary replacement path. */ }
  }
  return { loading: false, products, error: '' };
}
