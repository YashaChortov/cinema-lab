import {Router} from 'express';
import Review from '../models/Review.js';
import Movie from '../models/Movie.js';
import {requireAuth} from '../middleware/auth.js';

const router = Router();

router.post('/', requireAuth, async (req, res, next) => {
    try {
        const {movieId, rating, text} = req.body;
        if (!movieId || !Number.isInteger(Number(rating)) || Number(rating) < 1 || Number(rating) > 5 || !text || text.trim().length < 3) {
            return res.status(400).json({message: 'Укажите фильм, оценку от 1 до 5 и отзыв минимум из 3 символов'});
        }
        const movie = await Movie.findById(movieId);
        if (!movie) return res.status(404).json({message: 'Фильм не найден'});
        const review = await Review.create({
            user: req.user._id,
            movie: movieId,
            rating: Number(rating),
            text: text.trim()
        });
        await review.populate('user', 'name');
        const stats = await Review.aggregate([
            {$match: {movie: movie._id}},
            {$group: {_id: '$movie', average: {$avg: '$rating'}}}
        ]);
        if (stats[0]) await Movie.updateOne({_id: movie._id}, {$set: {rating: Number((stats[0].average * 2).toFixed(1))}});
        res.status(201).json({review});
    } catch (error) {
        next(error);
    }
});

router.patch('/:id', requireAuth, async (req, res, next) => {
    try {
        const review = await Review.findOne({_id: req.params.id, user: req.user._id});
        if (!review) return res.status(404).json({message: 'Отзыв не найден или принадлежит другому пользователю'});
        if (req.body.rating !== undefined) review.rating = Number(req.body.rating);
        if (req.body.text !== undefined) review.text = String(req.body.text).trim();
        await review.save();
        await review.populate('user', 'name');
        res.json({review});
    } catch (error) {
        next(error);
    }
});

router.delete('/:id', requireAuth, async (req, res, next) => {
    try {
        const review = await Review.findOneAndDelete({_id: req.params.id, user: req.user._id});
        if (!review) return res.status(404).json({message: 'Отзыв не найден или принадлежит другому пользователю'});
        res.json({message: 'Отзыв удалён'});
    } catch (error) {
        next(error);
    }
});

export default router;
