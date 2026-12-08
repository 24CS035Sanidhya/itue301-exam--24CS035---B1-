import parcelEvents from '../events/parcelEvents.js';

let listenersRegistered = false;

export function registerNotificationListeners() {
  if (listenersRegistered) return;
  listenersRegistered = true;

  parcelEvents.on('parcel:booked', (parcel) => {
    console.log(
      `[NOTIFICATION] Parcel booked: ${parcel.trackingId} -> ${parcel.destinationCity} (₹${parcel.charge})`
    );
  });

  parcelEvents.on('parcel:cancelled', (parcel) => {
    console.log(`[NOTIFICATION] Parcel cancelled: ${parcel.trackingId}`);
  });

  parcelEvents.on('parcel:statusUpdated', (parcel) => {
    console.log(
      `[NOTIFICATION] Parcel ${parcel.trackingId} status updated to ${parcel.status}`
    );
  });
}
