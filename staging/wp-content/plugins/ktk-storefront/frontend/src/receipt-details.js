// Use only the paid confirmation response. Order references and product IDs
// are not valid booking tickets, even when they happen to contain digits.
export const isConfirmedReceipt = order =>
  order?.status === 'confirmed' && order.paymentStatus === 'paid';

export function receiptBarcode(item) {
  const { bookingId, bookingBarcode } = item;
  return Number.isSafeInteger(bookingId) && bookingId > 0
    && typeof bookingBarcode === 'string'
    && /^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+=*$/.test(bookingBarcode)
    ? bookingBarcode : null;
}

function safeLink(value) {
  try {
    const url = new URL(value);
    if (url.username || url.password) return '';
    return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

export function receiptMeetingPoint(item) {
  const source = item?.meetingPoint;
  if (!source || typeof source !== 'object') return null;
  const text = value => typeof value === 'string' ? value.trim() : '';
  const point = {
    name: text(source.name),
    address: text(source.address),
    instructions: text(source.instructions),
    mapUrl: safeLink(text(source.mapUrl)),
    photoUrl: safeLink(text(source.photoUrl)),
    photoAlt: text(source.photoAlt),
  };
  return point.name || point.address || point.instructions || point.mapUrl || point.photoUrl ? point : null;
}
