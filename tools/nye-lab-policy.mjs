const ORIGIN = 'https://krawlthroughkrakow.com';
export const NYE_LAB_ENVIRONMENTS = Object.freeze({
  staging: Object.freeze({home: ORIGIN + '/staging/', nye: ORIGIN + '/staging/new-years-eve/'}),
  production: Object.freeze({home: ORIGIN + '/', nye: ORIGIN + '/new-years-eve/'}),
});
export const NYE_LAB_TARGETS = NYE_LAB_ENVIRONMENTS.staging;
export function nyeLabTargets(environment = 'staging') {
  if (!Object.hasOwn(NYE_LAB_ENVIRONMENTS, environment)) throw new Error('Fixed staging or production environment required');
  return NYE_LAB_ENVIRONMENTS[environment];
}

/** Four fixed public pages, public assets/GET APIs, no collection or mutation. */
export function nyeLabClassification(raw, method, type, target) {
  if (!Object.values(NYE_LAB_ENVIRONMENTS).some(urls => Object.values(urls).includes(target))) throw new Error('Fixed staging or production target required');
  const u = new URL(raw);
  if (!['GET', 'HEAD'].includes(method)) return 'blocked-write';
  if (u.protocol === 'data:' && /^(?:image|font)\//.test(u.pathname)) return 'allowed';
  if (u.origin === ORIGIN && /^\/(?:staging\/)?wp-json\/ktk-storefront\/v1\/(?:config|products(?:\/[a-z0-9-]+)?)\/?$/.test(u.pathname) && ['fetch', 'xhr'].includes(type)) return 'allowed-readonly-api';
  if (u.hostname === 'fonts.googleapis.com' && /^\/css2?$/.test(u.pathname) && type === 'stylesheet' && u.searchParams.size > 0 && [...u.searchParams.keys()].every(k => ['family', 'display', 'ver', 'subset'].includes(k)) && u.searchParams.getAll('family').every(v => /^(?:Passion[+ ]One|Montserrat)(?::|$)/.test(v))) return 'allowed-static-font';
  if (u.origin === ORIGIN && /^\/cf-fonts\/s\/(?:montserrat|passion-one)\/[0-9.]+\/(?:latin|latin-ext)\/[1-9]00\/normal\.woff2$/i.test(u.pathname) && type === 'font') return 'allowed-static-font';
  // Google SDK endpoints61/56 send destination/page/sequence diagnostics as an
  // image. Keep the observed gateway telemetry blocked, not a required asset.
  if (u.origin === ORIGIN && ['/9z78/td', '/9z78/a'].includes(u.pathname) && type === 'image') return 'blocked-collection';
  // The same observed destination diagnostic can use Google's direct endpoint.
  if (u.origin === 'https://www.googletagmanager.com' && u.pathname === '/td' && type === 'image') return 'blocked-collection';
  // Measure the real static SDK, while still blocking its /cdn-cgi/rum writes.
  // This precedes the general beacon/collection deny, which previously hid it.
  if (u.origin === 'https://static.cloudflareinsights.com' && type === 'script'
    && !u.search && !u.hash && /^\/beacon\.min\.js\/v[a-f0-9]{32}[0-9]{13}$/.test(u.pathname)) return 'allowed';
  if (['fetch', 'xhr', 'ping', 'eventsource', 'websocket'].includes(type)) return 'blocked-dynamic';
  if (/(?:collect|conversion|\/tr\/?$|\/rum\/?$|csdata|\/beacon|\/ping\/?$|c\.gif)/i.test(u.pathname)) return 'blocked-collection';
  if (u.href === target && type === 'document') return 'allowed';
  if (['krawlthroughkrakow.com', 'www.krawlthroughkrakow.com', 'media.krawlthroughkrakow.com'].includes(u.hostname)) {
    if ((/^\/(?:staging\/)?wp-(?:content|includes)\//.test(u.pathname) || u.hostname === 'media.krawlthroughkrakow.com') && /\.(?:css|js|svg|png|jpe?g|webp|avif|gif|woff2?|ttf)$/.test(u.pathname)) return 'allowed';
    if (u.pathname === '/cdn-cgi/scripts/5c5dd728/cloudflare-static/email-decode.min.js' || u.pathname === '/9z78/' && type === 'script' && (!u.search || u.search === '?fps=fe')) return 'allowed';
  }
  if (u.hostname === 'www.googletagmanager.com' && ['/gtm.js', '/gtag/js'].includes(u.pathname) && type === 'script') return 'allowed';
  if (['embeds.iubenda.com', 'cdn.iubenda.com'].includes(u.hostname) && type === 'script' && u.pathname.endsWith('.js')) return 'allowed';
  return 'blocked-unknown';
}

const median = values => {
  const sorted = [...values].sort((a,b) => a-b), m = Math.floor(sorted.length/2);
  return sorted.length % 2 ? sorted[m] : (sorted[m-1]+sorted[m])/2;
};
export function assessNyeLab(rows) {
  const medians = {}, checks = [];
  for (const device of ['mobile','desktop']) {
    for (const route of ['home','nye']) {
      const selected = rows.filter(r => r.device === device && r.route === route);
      if (selected.length !== 3 || ![1,2,3].every(run => selected.some(r => r.run === run))) throw new Error('Three unique runs required for every page/device');
      medians[`${device}-${route}`] = Object.fromEntries(['score','LCP','FCP','TBT','CLS','bytes','benchmark'].map(k => {
        if (selected.some(r => !Number.isFinite(r[k]))) throw new Error('Finite native metrics required');
        return [k,median(selected.map(r => r[k]))];
      }));
    }
    const home = medians[`${device}-home`], nye = medians[`${device}-nye`];
    const clsBaseline = device === 'mobile' ? 0 : 0.0486646;
    checks.push({device,metric:'LCP',pass:nye.LCP<=home.LCP+Math.max(200,home.LCP*.1)},
      {device,metric:'TBT',pass:nye.TBT<=home.TBT+50},
      {device,metric:'CLS',pass:nye.CLS<=.1 && nye.CLS<=clsBaseline+1e-9},
      {device,metric:'score',pass:nye.score>=home.score-3});
  }
  return {passed:checks.every(c=>c.pass),medians,checks,absoluteMobileAims:{LCP:medians['mobile-nye'].LCP<=2500,TBT:medians['mobile-nye'].TBT<=200},scope:'Frozen relative parity criteria; original simulated NYE CLS baseline retained. No field or universal score claim.'};
}
