const KEY = 'ktk-storefront-success-referral-v1';
const MAX_AGE = 24 * 60 * 60 * 1000;

export const SUCCESS_CAMPAIGN = {
  utm_source: 'success_page',
  utm_medium: 'internal',
  utm_campaign: 'post_booking',
};

export function isSuccessCampaign(values) {
  return Object.entries(SUCCESS_CAMPAIGN).every(([key, value]) => values?.[key] === value)
    && !values.gclid && !values.gbraid && !values.wbraid && !values.ad_id;
}

// A confirmation email is a separate, measurement-only campaign. Only a
// success-page click can supply the per-tab checkout proof.
export function isPostBookingCampaign(values) {
  return isSuccessCampaign(values) || (
    values?.utm_source === 'email_confirmation' && values.utm_medium === 'email'
    && values.utm_campaign === 'post_booking' && typeof values.utm_content === 'string'
    && /^[a-z0-9]+(?:-[a-z0-9]+)*-[1-9][0-9]*$/.test(values.utm_content)
    && !values.utm_id && !values.utm_term && !values.ad_id
    && !values.gclid && !values.gbraid && !values.wbraid
  );
}

// Return null to capture the incoming campaign as a whole. A newer external
// acquisition (including one in another tab) takes priority over either link.
export function attributionToKeep(incoming, stored, keys) {
  const hasIncoming = Object.keys(incoming).length > 0;
  if (hasIncoming && !isSuccessCampaign(incoming)) clearReferral();
  const measured = window.KTK_ANALYTICS_CONSENT === true;
  const postBooking = isPostBookingCampaign(incoming);
  if (!hasIncoming || (postBooking && !measured)) {
    return !measured && isPostBookingCampaign(stored) ? {} : stored;
  }
  if (postBooking && keys.some(key => stored[key]) && !isPostBookingCampaign(stored)) return stored;
  return null;
}

export function clearReferral() {
  try { window.sessionStorage.removeItem(KEY); } catch { /* Storage is optional. */ }
}

function cancelPending(requestJson, token) {
  if (!/^[a-f0-9]{64}$/.test(token)) return;
  void requestJson('/success-referrals', {
    method: 'POST', keepalive: true, body: { action: 'withdraw', token },
  }).catch(() => {});
}

export function withdrawReferral(requestJson) {
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(KEY) || 'null');
    cancelPending(requestJson, saved?.token);
  } catch { /* Nothing accessible to revoke. */ }
  clearReferral();
}

export function checkoutReferral(attribution) {
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(KEY) || 'null');
    if (window.KTK_ANALYTICS_CONSENT === true && isSuccessCampaign(attribution)
      && saved?.content === attribution.utm_content && saved?.expiresAt > Date.now()
      && /^[a-f0-9]{64}$/.test(saved?.token)) return { successReferralToken: saved.token };
  } catch { /* No attribution on restricted browsers. */ }
  clearReferral();
  return {};
}

// The random click proof stays in this tab, never in the link. It has no order-read authority.
export function observeRecommendation(requestJson, confirmation, groupKey, content = null) {
  if (window.KTK_ANALYTICS_CONSENT !== true || !confirmation?.publicId
    || !confirmation.confirmationToken || !groupKey) return;
  try {
    const body = {
      publicId: confirmation.publicId, confirmationToken: confirmation.confirmationToken,
      action: content ? 'click' : 'view', measurement: true, groupKey,
    };
    if (content) {
      const bytes = window.crypto.getRandomValues(new Uint8Array(32));
      body.token = Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('');
      body.content = content;
      window.sessionStorage.setItem(KEY, JSON.stringify({
        content, token: body.token, expiresAt: Date.now() + MAX_AGE,
      }));
    }
    void requestJson('/success-referrals', { method: 'POST', body })
      .then(() => {
        // A withdrawal can arrive while a click is still in flight.
        if (body.token && window.KTK_ANALYTICS_CONSENT !== true) cancelPending(requestJson, body.token);
      })
      .catch(() => {});
  } catch { /* Continue to the product even if storage or measurement fails. */ }
}
