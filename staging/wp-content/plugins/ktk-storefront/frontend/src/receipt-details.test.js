import test from 'node:test';
import assert from 'node:assert/strict';
import { isConfirmedReceipt, receiptBarcode, receiptMeetingPoint } from './receipt-details.js';

test('only confirmed, paid bookings display check-in details', () => {
  assert.equal(isConfirmedReceipt({ status: 'confirmed', paymentStatus: 'paid' }), true);
  for (const order of [null, { status: 'cancelled', paymentStatus: 'paid' },
    { status: 'confirmed', paymentStatus: 'unpaid', total: 0 },
    { status: 'pending_payment', paymentStatus: 'pending' }]) {
    assert.equal(isConfirmedReceipt(order), false);
  }
});

test('the barcode uses a persisted numeric booking reference and inline PNG only', () => {
  const png = 'data:image/png;base64,iVBORw0KGgoAAA==';
  assert.equal(receiptBarcode({ bookingId: 41001, bookingBarcode: png }), png);
  for (const bookingId of [undefined, null, '', 'KTK-ID', 0, -4, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(receiptBarcode({ bookingId, productId: 28, bookingBarcode: png }), null);
  }
  for (const bookingBarcode of [undefined, 'data:image/svg+xml;base64,AAAA', 'https://example.com/41001.png']) {
    assert.equal(receiptBarcode({ bookingId: 41001, bookingBarcode }), null);
  }
});

test('each activity uses its assigned location and photo, independent of gallery and other items', () => {
  const location = { name: 'Monument', instructions: 'Pink umbrella', address: 'Square',
    photoUrl: 'https://example.com/point.jpg', photoAlt: 'Guide', mapUrl: 'https://maps.example.com/one' };
  const gallery = { imageUrl: 'https://example.com/gallery.jpg' };
  assert.deepEqual(receiptMeetingPoint({ ...gallery, meetingPoint: location }), location);
  const second = receiptMeetingPoint({ ...gallery, meetingPoint: { name: '  Entrance  ' } });
  assert.equal(second.name, 'Entrance');
  assert.equal(second.photoUrl, '');
  assert.equal(receiptMeetingPoint(gallery), null);
});

test('invalid resource URLs cannot create a photo or activate a link', () => {
  for (const url of ['javascript:location.reload()', '//example.com', '/path', 'data:text/html,test',
    'file:///path', 'https://a:b@example.com/']) {
    const meetingPoint = { mapUrl: url, photoUrl: url, photoAlt: 'no image' };
    assert.equal(receiptMeetingPoint({ meetingPoint }), null);
    const valid = receiptMeetingPoint({ meetingPoint: { ...meetingPoint, instructions: 'Check the entrance.' } });
    assert.equal(valid.instructions, 'Check the entrance.');
    assert.equal(valid.mapUrl + valid.photoUrl, '');
  }
});
