const AVAILABILITY_STATUSES = new Set([502, 503, 504]);
const IMUNIFY_BOT_PROTECTION_MESSAGE = /access denied by imunify360 bot-protection/i;

export function isOmniAvailabilityFailure(error) {
  if (!error || error.name === 'AbortError') return false;
  return error.isNetworkError === true
    || error.isInvalidResponse === true
    || AVAILABILITY_STATUSES.has(Number(error.status))
    || (
      Number(error.status) === 403
      && IMUNIFY_BOT_PROTECTION_MESSAGE.test(String(error.message || ''))
    );
}
