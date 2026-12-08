import parcelEvents from '../events/parcelEvents.js';

let listenersRegistered = false;

export function registerNotificationListeners() {
  if (listenersRegistered) return;
  listenersRegistered = true;

  parcelEvents.on('parcel-booked', async (payload) => {
    try {
      const { trackingId, destinationCity, customerEmail } = payload || {};
      console.log(
        `[NOTIFY] start ${new Date().toISOString()} — SMS for ${trackingId} to ${customerEmail} (${destinationCity})`
      );

      await new Promise((resolve) => setTimeout(resolve, 2000));

      console.log(
        `[NOTIFY] done ${new Date().toISOString()} — SMS delivered for ${trackingId}`
      );
    } catch (err) {
      console.error('[NOTIFY] error:', err.message);
    }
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
