import mongoose from 'mongoose';

const showtimeSchema = new mongoose.Schema(
  {
    movie: { type: mongoose.Schema.Types.ObjectId, ref: 'Movie', required: true },
    startsAt: { type: Date, required: true },
    hall: { type: String, required: true, trim: true, maxlength: 40 },
    price: { type: Number, required: true, min: 0 },
    seatsTotal: { type: Number, required: true, min: 1, max: 200, default: 40 },
    format: { type: String, enum: ['2D', '3D', 'IMAX', '4DX'], default: '2D' },
    language: { type: String, trim: true, default: 'Русский' }
  },
  { timestamps: true }
);

showtimeSchema.index({ startsAt: 1, movie: 1 });

export default mongoose.model('Showtime', showtimeSchema);
