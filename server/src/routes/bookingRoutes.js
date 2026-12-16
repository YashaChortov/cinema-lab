import { Router } from 'express';
import crypto from 'crypto';
import Booking from '../models/Booking.js';
import Showtime from '../models/Showtime.js';
import { requireAuth } from '../middleware/auth.js';
import { scheduleBookingExpiry } from '../utils/bookingTimers.js';

const router = Router();
router.use(requireAuth);

router.get('/mine', async (req, res, next) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate({ path: 'showtime', populate: { path: 'movie', select: 'title posterUrl ageLimit' } })
      .sort({ createdAt: -1 });
    res.json({ bookings });
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { showtimeId, seats } = req.body;
    if (!showtimeId || !Array.isArray(seats) || seats.length < 1 || seats.length > 8) {
      return res.status(400).json({ message: 'Выберите от 1 до 8 мест' });
    }
    if (new Set(seats).size !== seats.length) return res.status(400).json({ message: 'Повторяющиеся места недопустимы' });

    const showtime = await Showtime.findById(showtimeId).populate('movie', 'title');
    if (!showtime || showtime.startsAt <= new Date()) return res.status(404).json({ message: 'Сеанс не найден или уже начался' });

    const allSeats = new Set();
    for (let row = 0; row < Math.ceil(showtime.seatsTotal / 8); row += 1) {
      for (let number = 1; number <= 8 && row * 8 + number <= showtime.seatsTotal; number += 1) {
        allSeats.add(`${String.fromCharCode(65 + row)}${number}`);
      }
    }
    if (seats.some((seat) => !allSeats.has(seat))) return res.status(400).json({ message: 'В списке есть несуществующее место' });

    const occupied = await Booking.find({
      showtime: showtime._id,
      $or: [
        { status: 'paid' },
        { status: 'pending', expiresAt: { $gt: new Date() } }
      ]
    }).select('seats');
    const occupiedSeats = new Set(occupied.flatMap((booking) => booking.seats));
    const conflict = seats.find((seat) => occupiedSeats.has(seat));
    if (conflict) return res.status(409).json({ message: `Место ${conflict} уже занято. Обновите схему зала.` });

    const holdMinutes = Math.max(1, Number(process.env.BOOKING_HOLD_MINUTES) || 2);
    const expiresAt = new Date(Date.now() + holdMinutes * 60 * 1000);
    const booking = await Booking.create({
      user: req.user._id,
      showtime: showtime._id,
      seats,
      amount: seats.length * showtime.price,
      status: 'pending',
      expiresAt
    });
    scheduleBookingExpiry(booking._id, expiresAt);
    res.status(201).json({ booking, movieTitle: showtime.movie?.title, holdMinutes });
  } catch (error) {
    next(error);
  }
});

router.post('/:id/pay', async (req, res, next) => {
  try {
    const booking = await Booking.findOne({ _id: req.params.id, user: req.user._id });
    if (!booking) return res.status(404).json({ message: 'Бронирование не найдено' });
    if (booking.status !== 'pending' || !booking.expiresAt || booking.expiresAt <= new Date()) {
      return res.status(409).json({ message: 'Время бронирования истекло. Выберите места заново.' });
    }
    booking.status = 'paid';
    booking.ticketCode = `CIN-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    booking.expiresAt = null;
    await booking.save();
    await booking.populate({ path: 'showtime', populate: { path: 'movie', select: 'title posterUrl' } });
    res.json({ booking, message: 'Оплата прошла в демонстрационном режиме. Билет создан.' });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id/cancel', async (req, res, next) => {
  try {
    const booking = await Booking.findOne({ _id: req.params.id, user: req.user._id });
    if (!booking) return res.status(404).json({ message: 'Бронирование не найдено' });
    if (booking.status === 'paid') return res.status(400).json({ message: 'Оплаченный билет нельзя отменить в демо-версии' });
    booking.status = 'cancelled';
    booking.expiresAt = null;
    await booking.save();
    res.json({ booking, message: 'Бронирование отменено, места освобождены' });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const booking = await Booking.findOneAndDelete({ _id: req.params.id, user: req.user._id, status: { $in: ['cancelled', 'expired'] } });
    if (!booking) return res.status(404).json({ message: 'Удалить можно только отменённое или истёкшее бронирование' });
    res.json({ message: 'Запись удалена' });
  } catch (error) {
    next(error);
  }
});

export default router;
