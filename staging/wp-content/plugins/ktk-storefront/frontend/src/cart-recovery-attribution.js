import { isPostBookingCampaign } from './success-referral.js';

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}';

export function isCartRecoveryLink(search) {
  const query = new URLSearchParams(search);
  return new RegExp(`^${UUID}$`, 'i').test(query.get('recover') || '')
    && new RegExp(`^${UUID}(?:\\.[0-9a-f]{64})?$`, 'i').test(query.get('rt') || '');
}

export function cartRecoveryRequestQuery(search) {
  const incoming = new URLSearchParams(search);
  const token = incoming.get('rt');
  if (!token) return '';
  const query = new URLSearchParams({ rt: token });
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content']) {
    const value = incoming.getAll(key).map(item => item.trim()).filter(Boolean).at(-1);
    if (value) query.set(key, value);
  }
  return `?${query}`;
}

// The server verifies the emailed cart token before exposing this marker.
// Restore acquisition across devices using the existing attribution storage;
// email UTMs remain on the URL for consent-controlled analytics to observe.
export function restoreCartRecoveryAttribution(recovered, storage, keys, measured = false) {
  if (!recovered?.recoveryEmailAttribution) return false;
  const attribution = {};
  const source = !measured && isPostBookingCampaign(recovered.attribution) ? null : recovered.attribution;
  for (const key of [...keys, 'capturedAt', 'landingPage']) {
    const value = source?.[key];
    if (typeof value === 'string' && value.trim() && !/[{}]/.test(value)) attribution[key] = value.slice(0, 1000);
  }
  try {
    storage ??= window.localStorage;
    storage.setItem('ktk-storefront-attribution-v1', JSON.stringify(attribution));
    keys.forEach(key => {
      if (attribution[key]) storage.setItem(`trk_${key}`, attribution[key]);
      else storage.removeItem(`trk_${key}`);
    });
  } catch { /* The backend independently preserves acquisition for this cart. */ }
  return true;
}
