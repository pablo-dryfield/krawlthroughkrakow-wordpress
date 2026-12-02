import { legacyProductSlugs } from './legacy-product-map.js';

// Old Ecwid #!/product fragments never reach WordPress. Resolve only incoming
// links on the staging catalog; cart, payment and confirmation routes stay exact.
export function legacyIncomingDestination(href, baseUrl) {
  let url;
  let base;
  try { url = new URL(href); base = new URL(baseUrl, url.origin); } catch { return null; }
  if (url.origin !== 'https://krawlthroughkrakow.com'
    || base.origin !== url.origin || base.pathname.replace(/\/+$/, '') !== '/staging/store2'
    || url.pathname.replace(/\/+$/, '') !== '/staging/store2'
    || !url.hash.startsWith('#!')) return null;
  const fragment = url.hash.slice(2);
  const id = fragment.match(/(?:^|[-/])p\/?(\d+)(?:\/|$)/)?.[1];
  const slug = id ? legacyProductSlugs[id] : null;
  url.pathname = `${base.pathname.replace(/\/+$/, '')}/${slug ? `${slug}/` : ''}`;
  url.hash = slug ? 'book' : '';
  return { href: url.href, path: slug || '' };
}

export function resolveLegacyIncoming(config, win = window) {
  const destination = legacyIncomingDestination(win.location.href, config.baseUrl);
  if (destination) win.history.replaceState(win.history.state, '', destination.href);
  return destination?.path ?? null;
}
