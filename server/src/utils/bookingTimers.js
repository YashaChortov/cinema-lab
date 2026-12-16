import Booking from '../models/Booking.js';

export function scheduleBookingExpiry(bookingId, expiresAt) {
  const delay = Math.max(0, new Date(expiresAt).getTime() - Date.now());
  const timer = setTimeout(async () => {
    try {
      await Booking.updateOne(
        { _id: bookingId, status: 'pending', expiresAt: { $lte: new Date() } },
        { $set: { status: 'expired' } }
      );
      console.log(`Booking ${bookingId} expired; seats released`);
    } catch (error) {
      console.error('Booking expiry timer failed:', error.message);
    }
  }, delay);
  timer.unref?.();
}

export async function startBookingExpiryWorker() {
  await Booking.updateMany(
    { status: 'pending', expiresAt: { $lte: new Date() } },
    { $set: { status: 'expired' } }
  );

  const worker = setInterval(async () => {
    try {
      await Booking.updateMany(
        { status: 'pending', expiresAt: { $lte: new Date() } },
        { $set: { status: 'expired' } }
      );
    } catch (error) {
      console.error('Booking expiry worker failed:', error.message);
    }
  }, 15000);
  worker.unref?.();
}
