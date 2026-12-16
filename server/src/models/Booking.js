import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    showtime: { type: mongoose.Schema.Types.ObjectId, ref: 'Showtime', required: true },
    seats: {
      type: [String],
      required: true,
      validate: [(v) => v.length > 0 && v.length <= 8 && new Set(v).size === v.length, 'Выберите от 1 до 8 разных мест']
    },
    amount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['pending', 'paid', 'cancelled', 'expired'], default: 'pending' },
    expiresAt: { type: Date, default: null },
    ticketCode: { type: String, default: '' }
  },
  { timestamps: true }
);

bookingSchema.index({ showtime: 1, status: 1, expiresAt: 1 });

export default mongoose.model('Booking', bookingSchema);
