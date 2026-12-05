import { startPublicRead } from './public-product-early';

// Replaced only by the source-bound PHP producer in its one eligible document.
try { startPublicRead(__KTK_PUBLIC_READ_CONFIG__, {
  target: window,
  origin: location.origin,
  pathname: location.pathname,
  getCookie: () => document.cookie,
  fetch: window.fetch.bind(window),
  now: () => performance.now(),
  AbortController: window.AbortController,
  setTimeout: window.setTimeout,
  clearTimeout: window.clearTimeout,
}); } catch { /* Optional preparation must never replace the ordinary read. */ }
