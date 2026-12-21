import React, { useState } from 'react';
import { receiptBarcode, receiptMeetingPoint } from './receipt-details';

export function BookingBarcode({ item }) {
  const image = receiptBarcode(item);
  if (!image) return null;
  return (
    <img className="ktk-success__barcode" src={image} alt={`Barcode for booking ${item.bookingId}`}
      onError={event => { event.currentTarget.hidden = true; }} />
  );
}

export function MeetingPoint({ item }) {
  const [unavailable, setUnavailable] = useState('');
  const point = receiptMeetingPoint(item);
  if (!point) return null;
  const { name, address, instructions, mapUrl, photoUrl, photoAlt } = point;
  const showPhoto = photoUrl && unavailable !== photoUrl;
  if (!showPhoto && !name && !address && !instructions && !mapUrl) return null;
  return (
    <section className="ktk-arrival">
      <div className="ktk-arrival__details">
        <h4 className="ktk-eyebrow">Meeting point</h4>
        {name && <p className="ktk-arrival__name">{name}</p>}
        {address && <p>{address}</p>}
        {instructions && <p className="ktk-arrival__instructions">{instructions}</p>}
        {mapUrl && (
          <a href={mapUrl} target="_blank" rel="noopener noreferrer">
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
              <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0Z" />
              <circle cx="12" cy="10" r="2.6" />
            </svg>
            Open in Google Maps
          </a>
        )}
      </div>
      {showPhoto && (
        <img key={photoUrl} src={photoUrl} alt={photoAlt || name || 'Meeting point'}
          loading="lazy" decoding="async" referrerPolicy="no-referrer"
          onError={() => setUnavailable(photoUrl)} />
      )}
    </section>
  );
}
