import { createJourneyQueue, journeyEnvironment } from '../staging/wp-content/plugins/ktk-storefront/frontend/src/journey-queue.js';

// Only site-owned public routes and labels. Do not copy arbitrary link text,
// URL parameters, form contents or private cart paths into the journey.
export function navigationPath(url, environment, routes) {
  if (url.username || url.password || url.origin !== window.location.origin) return null;
  if (journeyEnvironment(url.pathname) !== environment) return null;
  const prefix = environment === 'staging' ? '/staging' : '';
  const path = url.pathname.slice(prefix.length).replace(/\/?$/, '/');
  if (!routes.has(path) && !/^\/store2\/[a-z0-9]+(?:-[a-z0-9]+)*-[1-9]\d*\/$/.test(path)) return null;
  return (prefix + path).length <= 220 ? prefix + path : null;
}

function placementFor(control) {
  if (control.id === 'ktk-cta') return 'Floating booking button';
  if (control.closest('#mobile_menu')) return 'Mobile menu';
  if (control.closest('#main-header')) return 'Header';
  if (control.closest('#main-footer,footer')) return 'Footer';
  if (control.closest('.breadcrumbs,.yoast-breadcrumb,[aria-label="Breadcrumb"]')) return 'Breadcrumbs';
  if (control.closest('#ktk-storefront-root,#ktk-storefront-public-content,.ktk-app')) return 'Storefront';
  return 'Page content';
}

const labels = new Set([
  'How to Join!', 'About Us', 'Krakow Nightlife', 'Group Tours', 'Contact',
  'Store', 'Other Tours', 'City Partners', 'New Years Eve', 'New Year’s Eve', 'Blog', 'Gallery',
  'FAQ’s', 'FAQs', 'Meeting Point', 'Testimonials', 'Pub Crawl Jobs',
  'Pub Crawl Drinking Games', 'Stag Do Activities', 'Hen Do Activities',
  'Stags & Hens', 'Student Trips', 'Book Now', 'Book now', 'BOOK NOW!',
  'BOOK NOW', 'Contact us', 'How to Join', 'Home', 'All experiences',
]);
function labelFor(control, placement) {
  if (control.matches('.ktk-back')) return 'All experiences';
  if (control.closest('.ktk-product-card')) return 'View experience';
  if (control.querySelector('#logo')) return 'Home';
  if (placement === 'Floating booking button') return 'Book now';
  const label = (control.getAttribute('aria-label') || control.textContent || '').replace(/\s+/g,' ').trim();
  return labels.has(label) ? label : placement + ' link';
}

export function installNavigationJourney(publicRoutes) {
  if (window.__ktkNavigationJourney) return;
  window.__ktkNavigationJourney = true;
  // These public routes are served outside the migrated page registry.
  const routes = new Set(['/', '/store/', '/store2/', '/city-partners/', ...publicRoutes]);
  const environment = journeyEnvironment(location.pathname);
  const queue = createJourneyQueue();
  const type = 'navigation_clicked';
  let lastPage;
  let pageId;

  function consentChanged() {
    if (window.KTK_ANALYTICS_CONSENT === false) {
      if (queue.read().some(event => event.type === type)) queue.removeTypes([type]);
      pageId = null;
    }
  }
  window.addEventListener('ktk:analytics-consent', consentChanged);
  window.addEventListener('pageshow', consentChanged);
  consentChanged();

  // Capture before the Store's client-side router changes location. Never
  // cancel an interaction or wait for a request before following a link.
  const record = (control, action, href) => {
    const pagePath = navigationPath(new URL(location.href), environment, routes);
    const home = environment === 'staging' ? '/staging/' : '/';
    if (!pagePath || pagePath === home) return; // Home has its own existing collector.
    const placement = placementFor(control);
    const details = { pagePath, environment, placement, action, buttonLabel: labelFor(control, placement) };
    if (action === 'link') {
      if (!href) return;
      const link = new URL(href, location.href);
      const path = navigationPath(link, environment, routes);
      if (!path || (path === pagePath && link.hash !== '#book')) return;
      details.destination = path + (link.hash === '#book' ? '#book' : '');
    } else if (action !== 'toggle_submenu') {
      details.buttonLabel = action === 'open_menu' ? 'Open menu' : 'Close menu';
    }
    if (!pageId || lastPage !== pagePath) pageId = queue.createId();
    lastPage = pagePath;
    queue.record(type, details, pageId);
  };

  function observe(event) {
    if (!event.isTrusted || window.KTK_ANALYTICS_CONSENT !== true || !(event.target instanceof Element)) return;
    const key = event.type === 'keydown';
    const middle = event.type === 'auxclick';
    if (key ? event.repeat || !['Enter',' ','ArrowDown'].includes(event.key) : event.button !== (middle ? 1 : 0)) return;
    const target = event.target;
    if (target.closest('form,input,select,textarea,[contenteditable],[disabled],[aria-disabled="true"],[download],#wpadminbar,dialog')) return;
    const control = target.closest('#main-header .mobile_menu_bar, #top-menu a, a[href], [data-parity-href]');
    if (!control || (control.id !== 'ktk-cta' &&
      !control.closest('#page-container,#main-header,#main-footer,#ktk-storefront-root,#ktk-storefront-public-content,.ktk-app'))) return;
    if (control.matches('.mobile_menu_bar')) {
      if (middle || (key && control.matches('button') && event.key !== 'ArrowDown')) return;
      const open = control.getAttribute('aria-expanded') === 'true';
      if (open && event.key === 'ArrowDown') return;
      record(control, open ? 'close_menu' : 'open_menu');
      return;
    }
    const href = control.getAttribute('href');
    if (control.matches('#top-menu a[aria-haspopup="true"]')) {
      if (!href || (key && event.key === 'ArrowDown')) {
        if (!middle) record(control, 'toggle_submenu');
        return;
      }
      // A touch on a closed desktop submenu may only expand it.
      if (!key && !middle) return;
    }
    if (key && (href !== null || event.key !== 'Enter')) return;
    if (href === null && (middle || target.closest('a,button'))) return;
    record(control, 'link', href || control.dataset.parityHref);
  }
  const listen = fn => event => {
    try { fn(event); } catch { /* Optional measurement cannot affect navigation. */ }
  };
  // WP Rocket delays normal listeners until the first interaction, then replays
  // it as an untrusted event. Register our passive observer immediately so a
  // returning visitor's first click is observed once, before the Store reroutes.
  const capture = { capture: true, passive: true, isRocket: true };
  for (const name of ['click','auxclick','keydown']) document.addEventListener(name, listen(observe), capture);
  document.addEventListener('click', listen(event => {
    if (!event.isTrusted || event.button !== 0 || window.KTK_ANALYTICS_CONSENT !== true || !(event.target instanceof Element)) return;
    const trigger = event.target.closest('#top-menu a[aria-haspopup="true"][href]');
    if (trigger && !trigger.closest('form,[aria-disabled="true"],[download]')) {
      record(trigger, event.defaultPrevented ? 'toggle_submenu' : 'link', trigger.getAttribute('href'));
    }
  }));
}
