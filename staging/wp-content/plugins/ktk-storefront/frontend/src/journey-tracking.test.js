import assert from 'node:assert/strict';
import test from 'node:test';

import {
  analyticsConsentGranted,
  initializeJourneyTracking,
  pendingJourneyEvents,
  startJourneyReplay,
  trackJourney,
} from './journey-tracking.js';
import { createJourneyQueue } from './journey-queue.js';
import { randomUUID } from 'node:crypto';

function withWindow(value, callback) {
  const original = global.window;
  global.window = value;
  try {
    callback();
  } finally {
    global.window = original;
  }
}

test('recognizes Iubenda measurement consent', () => {
  withWindow({
    _iub: {
      cs: {
        api: {
          getPreferences: () => ({ purposes: { 4: true } }),
        },
      },
    },
  }, () => assert.equal(analyticsConsentGranted(), true));
});

test('does not treat general consent as measurement consent when Iubenda purpose 4 is denied', () => {
  withWindow({
    _iub: {
      cs: {
        api: {
          getPreferences: () => ({ purposes: { 4: false } }),
        },
      },
    },
    dataLayer: [{ event: 'iubenda_consent_given' }],
  }, () => assert.equal(analyticsConsentGranted(), false));
});

test('does not treat generic Iubenda consent as analytics consent without a purpose decision', () => {
  withWindow({
    dataLayer: [{ event: 'iubenda_consent_given' }],
  }, () => assert.equal(analyticsConsentGranted(), false));
});

test('recognizes Google analytics storage consent as a fallback', () => {
  withWindow({
    dataLayer: [['consent', 'update', { analytics_storage: 'granted' }]],
  }, () => assert.equal(analyticsConsentGranted(), true));
});

test('current denial takes precedence over a previous analytics grant', () => {
  withWindow({ KTK_ANALYTICS_CONSENT: false, dataLayer: [['consent', 'update', { analytics_storage: 'granted' }]] },
    () => assert.equal(analyticsConsentGranted(), false));
  withWindow({ dataLayer: [
    ['consent', 'update', { analytics_storage: 'granted' }],
    ['consent', 'update', { analytics_storage: 'denied' }],
  ] }, () => assert.equal(analyticsConsentGranted(), false));
});

test('homepage events require current consent and the matching environment; cart events are unchanged', () => {
  const values = new Map();
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
  const browserWindow = { localStorage: storage, sessionStorage: storage, crypto: { randomUUID }, location: { pathname: '/store2/' }, KTK_ANALYTICS_CONSENT: true };
  withWindow(browserWindow, () => {
    const queue = createJourneyQueue();
    queue.record('homepage_viewed', { environment: 'production' });
    queue.record('homepage_viewed', { environment: 'staging' });
    queue.record('add_to_cart');
    queue.record('clarity_recording_linked', { environment: 'production' });
    assert.deepEqual(pendingJourneyEvents().map(event => event.type), ['homepage_viewed', 'add_to_cart', 'clarity_recording_linked']);
    browserWindow.KTK_ANALYTICS_CONSENT = false;
    assert.deepEqual(pendingJourneyEvents().map(event => event.type), ['add_to_cart']);
    assert.equal(queue.read().length, 3);
  });
});

test('video events require explicit current analytics consent and a matching site, even without the player', () => {
  const values = new Map(), calls = [];
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
  const browser = Object.assign(new EventTarget(), {
    localStorage: storage, sessionStorage: storage, crypto: { randomUUID },
    location: { pathname: '/staging/store2/' }, dataLayer: [['consent', 'update', { analytics_storage: 'granted' }]],
    clarity: (...args) => calls.push(args),
  });
  withWindow(browser, () => {
    const queue = createJourneyQueue();
    const staging = { environment: 'staging' }, prod = { environment: 'production' };
    queue.record('video_click', staging);
    queue.record('add_to_cart');
    initializeJourneyTracking({});
    assert.deepEqual(queue.read().map(event => event.type), ['add_to_cart']);
    assert.equal(trackJourney('video_start', staging), null);
    browser.KTK_ANALYTICS_CONSENT = true;
    assert.equal(trackJourney('video_start', prod), null);
    trackJourney('video_progress', staging);
    queue.record('video_click', prod);
    queue.record('video_pause');
    assert.deepEqual(pendingJourneyEvents().map(event => event.type), ['add_to_cart', 'video_progress']);
    assert.deepEqual(calls, []);
    browser.KTK_ANALYTICS_CONSENT = false;
    browser.dispatchEvent(new Event('ktk:analytics-consent'));
    assert.deepEqual(queue.read().map(event => event.type), ['add_to_cart']);
    queue.record('video_exit', staging);
    assert.deepEqual(pendingJourneyEvents().map(event => event.type), ['add_to_cart']);
    browser.KTK_ANALYTICS_CONSENT = true;
    assert.deepEqual(pendingJourneyEvents().map(event => event.type), ['add_to_cart']);
  });
});

for (const environment of ['production', 'staging']) {
  test(`navigation delivery in ${environment} requires explicit measurement, preserves cart events and respects withdrawal`, () => {
    const values = new Map(), calls = [];
    const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
    const browser = Object.assign(new EventTarget(), {
      localStorage: storage, sessionStorage: storage, crypto: { randomUUID },
      location: { pathname: environment === 'production' ? '/store2/' : '/staging/store2/' },
      dataLayer: [['consent', 'update', { analytics_storage: 'granted' }]],
      clarity: (...args) => calls.push(args),
    });
    withWindow(browser, () => {
      const queue = createJourneyQueue();
      const local = { environment }, other = { environment: environment === 'production' ? 'staging' : 'production' };
      const cart = queue.record('add_to_cart');
      queue.record('navigation_clicked', local);
      initializeJourneyTracking({});
      assert.equal(analyticsConsentGranted(), true);
      assert.deepEqual(queue.read(), [cart]);
      for (const decision of [undefined, false, 'true', 1]) {
        browser.KTK_ANALYTICS_CONSENT = decision;
        assert.equal(trackJourney('navigation_clicked', local), null);
        assert.deepEqual(queue.read(), [cart]);
      }
      browser.KTK_ANALYTICS_CONSENT = true;
      assert.equal(trackJourney('navigation_clicked', other), null);
      assert.equal(trackJourney('navigation_clicked'), null);
      const click = trackJourney('navigation_clicked', local);
      assert.equal(click.type, 'navigation_clicked');
      const video = queue.record('video_start', local);
      queue.record('navigation_clicked', other);
      queue.record('navigation_clicked');
      assert.deepEqual(pendingJourneyEvents(), [cart, click, video]);
      assert.deepEqual(calls, []);
      browser.KTK_ANALYTICS_CONSENT = false;
      browser.dispatchEvent(new Event('ktk:analytics-consent'));
      assert.deepEqual(queue.read(), [cart]);
      // Another tab can have queued a stale event after the withdrawal notification.
      queue.record('navigation_clicked', local);
      assert.deepEqual(pendingJourneyEvents(), [cart]);
      browser.KTK_ANALYTICS_CONSENT = true;
      assert.deepEqual(pendingJourneyEvents(), [cart]);
    });
  });
}

test('starts replay before cart creation and attaches the cart identity later', () => {
  const calls = [];
  const storage = new Map();
  const browserWindow = {
    KTK_ANALYTICS_CONSENT: true,
    crypto: { randomUUID: () => 'visit-early-replay' },
    localStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key),
    },
    sessionStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key),
    },
    addEventListener: () => {},
    removeEventListener: () => {},
    requestIdleCallback: (callback) => callback(),
    setTimeout,
    setInterval,
    clearInterval,
    clarity: (...args) => calls.push(args),
  };
  const originalNavigator = global.navigator;
  const originalDocument = global.document;
  global.window = browserWindow;
  Object.defineProperty(global, 'navigator', {
    configurable: true,
    value: { connection: { effectiveType: '4g', saveData: false } },
  });
  global.document = {
    querySelector: () => ({ src: 'https://www.clarity.ms/tag/ufswk29c79' }),
    addEventListener: () => {},
    removeEventListener: () => {},
  };

  try {
    initializeJourneyTracking({
      browserId: 'browser-1',
      pageId: 'page-1',
      area: 'product',
      productSlug: 'pub-crawl-28',
    });
    const replayConfig = {
      enabled: true,
      projectId: 'ufswk29c79',
      samplePercent: 100,
      requireAnalyticsConsent: true,
    };

    assert.equal(startJourneyReplay(replayConfig, null, { area: 'product' }), true);
    assert.equal(startJourneyReplay(replayConfig, 'cart-1', { area: 'cart' }), true);
    assert.ok(calls.some((args) => args[0] === 'identify' && args[1] === 'browser-1'));
    assert.ok(calls.some((args) => args[0] === 'set' && args[1] === 'product_slug'));
    assert.ok(calls.some((args) => args[0] === 'set' && args[1] === 'ongoing_cart_id' && args[2] === 'cart-1'));
  } finally {
    global.window = undefined;
    Object.defineProperty(global, 'navigator', {
      configurable: true,
      value: originalNavigator,
    });
    global.document = originalDocument;
  }
});
