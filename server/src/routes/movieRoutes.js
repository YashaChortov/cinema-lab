import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import Movie from '../models/Movie.js';
import Showtime from '../models/Showtime.js';
import Review from '../models/Review.js';
import Booking from '../models/Booking.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = Router();
const uploadDir = path.resolve('uploads');
fs.mkdirSync(uploadDir, { recursive: true });
const trailerStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80);
    cb(null, `${Date.now()}-${safeName}`);
  }
});
const trailerUpload = multer({
  storage: trailerStorage,
  limits: { fileSize: 200 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => file.mimetype.startsWith('video/') ? cb(null, true) : cb(new Error('Можно загружать только видеофайлы'))
});

router.get('/', async (req, res, next) => {
  try {
    const { search = '', genre = '', sort = 'newest' } = req.query;
    const filter = { isActive: true };
    if (genre) filter.genre = genre;
    if (search.trim()) {
      filter.$or = [
        { title: { $regex: search.trim(), $options: 'i' } },
        { originalTitle: { $regex: search.trim(), $options: 'i' } },
        { genre: { $regex: search.trim(), $options: 'i' } }
      ];
    }
    const sortMap = {
      newest: { createdAt: -1 },
      rating: { rating: -1, title: 1 },
      year: { year: -1 },
      title: { title: 1 },
      duration: { duration: 1 }
    };
    const [movies, totalCount] = await Promise.all([
      Movie.find(filter).sort(sortMap[sort] || sortMap.newest).limit(100),
      Movie.countDocuments(filter)
    ]);
    res.json({ movies, totalCount });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const movie = await Movie.findOne({ _id: req.params.id, isActive: true });
    if (!movie) return res.status(404).json({ message: 'Фильм не найден' });
    const [showtimes, reviews] = await Promise.all([
      Showtime.find({ movie: movie._id, startsAt: { $gte: new Date() } }).sort({ startsAt: 1 }),
      Review.find({ movie: movie._id }).populate('user', 'name').sort({ createdAt: -1 }).limit(50)
    ]);
    res.json({ movie, showtimes, reviews });
  } catch (error) {
    next(error);
  }
});

router.post('/', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const movie = await Movie.create(req.body);
    res.status(201).json({ movie });
  } catch (error) {
    next(error);
  }
});

router.put('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const movie = await Movie.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!movie) return res.status(404).json({ message: 'Фильм не найден' });
    res.json({ movie });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const movie = await Movie.findByIdAndDelete(req.params.id);
    if (!movie) return res.status(404).json({ message: 'Фильм не найден' });
    const showtimes = await Showtime.find({ movie: movie._id }).select('_id');
    const ids = showtimes.map((item) => item._id);
    await Promise.all([
      Showtime.deleteMany({ movie: movie._id }),
      Review.deleteMany({ movie: movie._id }),
      Booking.deleteMany({ showtime: { $in: ids } })
    ]);
    res.json({ message: 'Фильм и связанные записи удалены' });
  } catch (error) {
    next(error);
  }
});

router.post('/:id/trailer', requireAuth, requireAdmin, trailerUpload.single('trailer'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Выберите видеофайл' });
    const movie = await Movie.findByIdAndUpdate(
      req.params.id,
      { trailerUrl: `/uploads/${req.file.filename}` },
      { new: true, runValidators: true }
    );
    if (!movie) return res.status(404).json({ message: 'Фильм не найден' });
    res.json({ movie, message: 'Трейлер загружен' });
  } catch (error) {
    next(error);
  }
});

export default router;
