import { Router } from 'express';
import Showtime from '../models/Showtime.js';
import Booking from '../models/Booking.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const filter = { startsAt: { $gte: new Date() } };
    if (req.query.movie) filter.movie = req.query.movie;
    const showtimes = await Showtime.find(filter)
      .populate('movie', 'title posterUrl genre duration ageLimit rating')
      .sort({ startsAt: 1 })
      .limit(100);
    res.json({ showtimes });
  } catch (error) {
    next(error);
  }
});

router.get('/:id/seats', async (req, res, next) => {
  try {
    const showtime = await Showtime.findById(req.params.id);
    if (!showtime) return res.status(404).json({ message: 'Сеанс не найден' });
    const bookings = await Booking.find({
      showtime: showtime._id,
      $or: [
        { status: 'paid' },
        { status: 'pending', expiresAt: { $gt: new Date() } }
      ]
    }).select('seats');
    const occupiedSeats = [...new Set(bookings.flatMap((booking) => booking.seats))];
    res.json({ occupiedSeats, seatsTotal: showtime.seatsTotal });
  } catch (error) {
    next(error);
  }
});

router.post('/', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const showtime = await Showtime.create(req.body);
    res.status(201).json({ showtime });
  } catch (error) {
    next(error);
  }
});

router.put('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const showtime = await Showtime.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!showtime) return res.status(404).json({ message: 'Сеанс не найден' });
    res.json({ showtime });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const showtime = await Showtime.findByIdAndDelete(req.params.id);
    if (!showtime) return res.status(404).json({ message: 'Сеанс не найден' });
    await Booking.deleteMany({ showtime: showtime._id, status: { $in: ['pending', 'expired', 'cancelled'] } });
    res.json({ message: 'Сеанс удалён' });
  } catch (error) {
    next(error);
  }
});

export default router;
