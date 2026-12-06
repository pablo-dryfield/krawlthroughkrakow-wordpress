/** Public staging asset observations only. Never retain cookies or raw HTML. */
const ORIGIN = 'https://krawlthroughkrakow.com';
const EXPECTED = {
  script: /(?:javascript|ecmascript)/i,
  stylesheet: /^text\/css\b/i,
  image: /^image\//i,
  font: /^(?:font\/|application\/(?:font|x-font|octet-stream))/i,
};
export function staticAssetFailure(raw, type, status, headers = {}, requestHeaders = {}) {
  let url;
  try { url = new URL(raw); } catch { return null; }
  if (url.origin !== ORIGIN || !url.pathname.startsWith('/staging/wp-content/plugins/ktk-storefront/assets/')
      || !EXPECTED[type] || url.username || url.password) return null;
  const normalized = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), String(v)]));
  const mime = normalized['content-type'] || '';
  if (status === 200 && EXPECTED[type].test(mime)) return null;
  const publicHeaders = {};
  for (const key of ['content-type', 'content-length', 'cache-control', 'cf-cache-status', 'cf-ray', 'age', 'server', 'x-cache']) {
    if (normalized[key]) publicHeaders[key] = normalized[key].slice(0, 512);
  }
  const publicRequestHeaders = {};
  for (const [key, value] of Object.entries(requestHeaders)) {
    if (['accept', 'accept-encoding', 'user-agent'].includes(key.toLowerCase())) publicRequestHeaders[key.toLowerCase()] = String(value).slice(0, 512);
  }
  return {url: url.origin + url.pathname, type, status, headers: publicHeaders, requestHeaders: publicRequestHeaders};
}
export function publicAssetBodyMarkers(body) {
  // Return only this fixed vocabulary. Challenge HTML can contain opaque tokens;
  // never record its arbitrary title, text, script URLs or raw response body.
  return ['Imunify360', 'imunify', 'captcha', 'cloudflare', 'Access denied', 'Unsupported Media Type', 'Bot verification',
    '<!doctype html', '<html', '<title', 'One moment, please', 'Just a moment',
    'Checking your browser', 'Enable JavaScript', 'JavaScript is required',
    'Making sure you', 'not a bot', 'DDoS-Guard', 'BitNinja', 'BotGuard', 'Sucuri', 'LiteSpeed']
    .filter(marker => body.toLowerCase().includes(marker.toLowerCase()));
}
