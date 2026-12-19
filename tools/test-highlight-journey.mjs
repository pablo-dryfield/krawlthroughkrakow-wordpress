import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import test from 'node:test';

const script = readFileSync(new URL('../staging/wp-content/mu-plugins/ktk-highlight-video-assets/video-journey.js', import.meta.url), 'utf8');
const assetId = 'ktk-highlights-v1';
const info = { assetId, placement: 'home_cover', quality: '1080p' };

function setup(pathname = '/') {
  const values = new Map();
  const storage = {
    getItem: key => values.get(key) || null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  };
  const window = Object.assign(new EventTarget(), { localStorage: storage, sessionStorage: storage });
  const media = Object.assign(new EventTarget(), { currentTime: 0, paused: false, played: {length: 0} });
  const fire = type => media.dispatchEvent(new Event(type));
  runInNewContext(script, {window, location: {pathname}});
  const allow = flag => {
    window.KTK_ANALYTICS_CONSENT = flag;
    window.dispatchEvent(new Event('ktk:analytics-consent'));
  };
  const events = () => JSON.parse(storage.getItem('ktk-storefront-journey-events-v1') || '[]');
  return { window, values, media, fire, allow, events, journey: window.KTKVideoJourney };
}

test('rejection, withdrawal and a later opt-in do not backfill playback', () => {
  const {media, fire, values, allow, events, journey} = setup();
  for (const decision of [undefined, false]) {
    allow(decision);
    journey.impression(info);
    journey.open(media, info);
    fire('playing');
    journey.close();
    assert.equal(values.size, 0);
  }
  allow(true);
  journey.open(media,info);
  fire('playing');
  assert.equal(events().length,2);
  allow(false);
  assert.deepEqual(events(), []);
  allow(true);
  fire('playing');
  journey.close();
  assert.deepEqual(events(), []);
});

test('positions after seeking are distinct from watched ranges across quality changes', () => {
  const {media, fire, allow, events, journey} = setup('/staging/store2/pub-crawl-28/');
  const product = { ...info, productId: 28, placement: 'pub_booking' };
  allow(true);
  journey.impression(product);
  journey.impression(product);
  journey.open(media, product);
  fire('playing');
  media.played = { length: 1, start: () => 0, end: () => 6 };
  media.currentTime = 52;
  fire('timeupdate');
  media.paused = true;
  fire('pause');
  journey.switchQuality('720p');
  fire('pause');
  media.paused = false;
  media.played = { length: 1, start: () => 52, end: () => 56 };
  media.currentTime = 56;
  fire('playing');
  journey.close();
  assert.deepEqual(events().map(e => e.type), ['video_impression','video_click','video_start','video_progress','video_pause','video_resume','video_exit']);
  assert.ok(events().every(e => e.details.productId === 28 && e.details.environment === 'staging'));
  assert.equal(events()[3].details.milestone, 10);
  assert.deepEqual(events().at(-1).details, {videoId: assetId, placement: 'pub_booking', environment: 'staging', quality: '720p',
    watchedMs: 10000, positionMs: 56000, productId: 28, durationMs: 57408, reason: 'close'});
});

test('completion, replay, page exit and error are distinct', () => {
  const {media, window, fire, allow, events, journey} = setup();
  allow(true);
  journey.open(media, info);
  fire('playing');
  media.currentTime = 57.408;
  media.played = {length: 1, start: () => 0, end: () => 57.408};
  media.ended = true;
  fire('ended');
  fire('ended');
  media.ended = false;
  media.currentTime = 0;
  fire('playing');
  media.currentTime = 1;
  window.dispatchEvent(new Event('pagehide'));
  assert.equal(events().at(-1).details.reason, 'pagehide');
  assert.equal(events().at(-1).details.watchedMs, 1000);
  assert.deepEqual(events().filter(e => e.type === 'video_progress').map(e => e.details.milestone), [10,25,50,75,90]);
  assert.deepEqual(events().slice(-3).map(e => e.type), ['video_complete','video_replay','video_exit']);
  journey.open(media, { ...info, placement: 'product_gallery', productId: 71, quality: 'original',
    assetId: '79f6a388-5f8c-4959-b84e-c13b12719b30', durationMs: 34000 });
  media.error = {};
  fire('error');
  journey.close();
  assert.equal(events().at(-1).type, 'video_error');
  assert.equal(events().at(-1).details.durationMs,34000);
});
