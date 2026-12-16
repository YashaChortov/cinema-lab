import {useEffect, useRef, useState} from 'react';
import {Link, useLocation, useNavigate, useNavigationType, useParams} from 'react-router-dom';
import {ArrowLeft, ArrowRight, CalendarDays, Check, Clock3, Play, Send, Star, Video} from 'lucide-react';
import {apiRequest, formatLocalDate} from '../api';
import {useAuth} from '../AuthContext';
import ShowtimeManager from '../components/ShowtimeManager';


function MovieOpeningCurtain() {
    const [progress, setProgress] = useState(0);
    const progressRef = useRef(0);
    const [finished, setFinished] = useState(false);
    const touchY = useRef(null);

    useEffect(() => {
        if (finished) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setFinished(true);
            return;
        }
        window.scrollTo(0, 0);
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const update = (delta) => {
            // Открытие только в одну сторону: прокрутка вверх не закрывает занавес.
            if (delta <= 0) return;
            const next = Math.min(1, progressRef.current + delta / 620);
            progressRef.current = next;
            setProgress(next);
            if (next >= 1) setFinished(true);
        };
        const onWheel = (event) => {
            if (finished) return;
            event.preventDefault();
            update(event.deltaY);
        };
        const onTouchStart = (event) => {
            touchY.current = event.touches[0]?.clientY ?? null;
        };
        const onTouchMove = (event) => {
            if (finished || touchY.current === null) return;
            event.preventDefault();
            const nextY = event.touches[0]?.clientY ?? touchY.current;
            update(touchY.current - nextY);
            touchY.current = nextY;
        };
        window.addEventListener('wheel', onWheel, {passive: false});
        window.addEventListener('touchstart', onTouchStart, {passive: true});
        window.addEventListener('touchmove', onTouchMove, {passive: false});
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('wheel', onWheel);
            window.removeEventListener('touchstart', onTouchStart);
            window.removeEventListener('touchmove', onTouchMove);
        };
    }, [finished]);

    if (finished) return null;
    return (
        <div className="movie-opening-stage"
             style={{'--reveal-progress': progress, '--light-size': `${18 + progress * 190}%`}}>
            <div className="movie-opening-backlight"/>
            <div className="movie-opening-spotlight"/>
            <img className="movie-opening-curtain movie-opening-curtain-left" src="/images/left_certian.png" alt=""/>
            <img className="movie-opening-curtain movie-opening-curtain-right" src="/images/right_certian.png" alt=""/>
            <div className="movie-opening-fallback movie-opening-fallback-left"/>
            <div className="movie-opening-fallback movie-opening-fallback-right"/>
            <div className="movie-opening-vignette"/>
            <div className="movie-opening-prompt" style={{opacity: Math.max(0, 1 - progress * 2.4)}}>
                <span className="movie-opening-kicker">NOIR CINEMA</span>
                <strong>Промотай вниз</strong>
                <span className="movie-opening-line"/>
            </div>
        </div>
    );
}

export default function MovieDetails() {
    const {id} = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const navigationType = useNavigationType();
    // При перезагрузке браузер восстанавливает history.state, но navigationType будет POP.
    const showCurtain = navigationType === 'PUSH' && location.state?.cinemaCurtain === true;
    const {user} = useAuth();
    const [data, setData] = useState(null);
    const [error, setError] = useState('');
    const [playing, setPlaying] = useState(false);
    const [bufferProgress, setBufferProgress] = useState(0);
    const [rating, setRating] = useState('5');
    const [reviewText, setReviewText] = useState('');
    const [reviewBusy, setReviewBusy] = useState(false);
    const [editingReviewId, setEditingReviewId] = useState(null);
    const [editingReviewText, setEditingReviewText] = useState('');
    const [editingReviewRating, setEditingReviewRating] = useState('5');

    const loadMovie = () => apiRequest(`/movies/${id}`).then(setData).catch((requestError) => setError(requestError.message));
    useEffect(() => {
        loadMovie();
    }, [id]);

    const onTrailerPlay = () => {
        if (!data?.movie?.trailerUrl) return;
        setPlaying((current) => !current);
    };

    const onRating = (event) => setRating(event.target.value);

    const onReviewSubmit = async (event) => {
        event.preventDefault();
        if (!user) return navigate('/auth');
        setReviewBusy(true);
        try {
            await apiRequest('/reviews', {
                method: 'POST',
                body: {movieId: id, rating: Number(rating), text: reviewText}
            });
            setReviewText('');
            setRating('5');
            await loadMovie();
        } catch (requestError) {
            setError(requestError.message);
        } finally {
            setReviewBusy(false);
        }
    };

    const onReviewDelete = async (reviewId) => {
        try {
            await apiRequest(`/reviews/${reviewId}`, {method: 'DELETE'});
            await loadMovie();
        } catch (requestError) {
            setError(requestError.message);
        }
    };

    const onReviewUpdate = async (event, reviewId) => {
        event.preventDefault();
        try {
            await apiRequest(`/reviews/${reviewId}`, {
                method: 'PATCH',
                body: {text: editingReviewText, rating: Number(editingReviewRating)}
            });
            setEditingReviewId(null);
            await loadMovie();
        } catch (requestError) {
            setError(requestError.message);
        }
    };

    if (error && !data) return <main className="page-shell container">
        <div className="notice notice-error">{error}</div>
        <Link className="text-button" to="/catalog"><ArrowLeft size={15}/> Назад в каталог</Link></main>;
    if (!data) return <main className="page-shell container">
        <div className="loading-panel"/>
    </main>;
    const {movie, showtimes, reviews} = data;

    return (
        <>
            {showCurtain && <MovieOpeningCurtain/>}
            <main className="page-shell container movie-detail-page">
                <Link to="/catalog" className="back-link"><ArrowLeft size={15}/> Все фильмы</Link>
                {error && <div className="notice notice-error">{error}</div>}
                <section className="movie-detail-hero">
                    <div className="detail-poster-wrap"><img src={movie.posterUrl} alt={movie.title}
                                                             className="detail-poster"/></div>
                    <div className="detail-copy">
                        <div className="detail-tags">
                            <span>{movie.ageLimit}</span><span>{movie.year}</span><span>{movie.genre.join(' / ')}</span>
                        </div>
                        <span className="eyebrow">ФИЛЬМ В КОЛЛЕКЦИИ NOIR</span>
                        <h1>{movie.title}</h1>
                        {movie.originalTitle && <p className="original-title">{movie.originalTitle}</p>}
                        <div className="detail-stats">
                            <span title="Рейтинг агрегаторов и выбор редакции"><Star size={16}
                                                                                     fill="currentColor"/> {movie.rating.toFixed(1)} / 10 <small>агрегаторы</small></span>
                            {movie.audienceRating != null && movie.audienceRatingCount > 0 &&
                                <span title={`По ${movie.audienceRatingCount} отзывам зрителей`}><Star
                                    size={16}/> {movie.audienceRating.toFixed(1)} / 5 <small>зрители</small></span>}
                            <span><Clock3 size={16}/> {movie.duration} минут</span><span><CalendarDays
                            size={16}/> {movie.year}</span>
                        </div>
                        <p className="detail-description">{movie.description}</p>
                        {movie.cast?.length > 0 &&
                            <p className="detail-cast"><b>В ролях:</b> {movie.cast.join(', ')}</p>}
                        <div className="detail-actions">
                            <Link to={`/schedule?movieId=${movie._id}`} className="button button-primary button-large">Выбрать
                                сеанс <ArrowRight size={16}/></Link>
                            {movie.trailerUrl &&
                                <button className="button button-outline button-large" onClick={onTrailerPlay}><Play
                                    size={15}/> {playing ? 'Скрыть трейлер' : 'Смотреть трейлер'}</button>}
                        </div>
                    </div>
                </section>

                {playing && movie.trailerUrl && <section className="trailer-section">
                    <div className="section-heading">
                        <div><span className="eyebrow">ТРЕЙЛЕР</span><h2>Почувствуйте атмосферу.</h2></div>
                        <span className="buffer-label"><Video size={14}/> Буферизация: {bufferProgress}%</span></div>
                    <video controls autoPlay src={movie.trailerUrl} onProgress={(event) => {
                        const video = event.currentTarget;
                        if (video.duration && video.buffered.length) setBufferProgress(Math.min(100, Math.round((video.buffered.end(video.buffered.length - 1) / video.duration) * 100)));
                    }} className="trailer-video"/>
                </section>}

                <section className="detail-showtimes">
                    <div className="section-heading">
                        <div><span className="eyebrow">БЛИЖАЙШИЕ СЕАНСЫ</span><h2>Выберите время<span
                            className="accent-dot">.</span></h2></div>
                        <Link to="/schedule" className="text-button">Все сеансы <ArrowRight size={15}/></Link></div>
                    <ShowtimeManager showtimes={showtimes.slice(0, 5)}
                                     onSelect={(showtime) => navigate(`/schedule?showtimeId=${showtime._id}`)} compact
                                     showMovieTitle={false}/>
                </section>

                <section className="reviews-section">
                    <div className="section-heading">
                        <div><span className="eyebrow">МНЕНИЯ ЗРИТЕЛЕЙ</span><h2>Отзывы<span
                            className="accent-dot">.</span></h2></div>
                        <span className="reviews-count">{reviews.length} отзывов</span></div>
                    {user ? (
                        <form className="review-form" onSubmit={onReviewSubmit}>
                            <div className="review-form-top"><b>Поделитесь впечатлением</b><label>Оценка <select
                                value={rating} onChange={onRating}>{[5, 4, 3, 2, 1].map((n) => <option key={n}
                                                                                                       value={n}>{n} /
                                5</option>)}</select></label></div>
                            <textarea value={reviewText} onChange={(event) => setReviewText(event.target.value)}
                                      placeholder="Что вам понравилось в фильме?" minLength={3} maxLength={1200}
                                      required/>
                            <button type="submit" className="button button-primary" disabled={reviewBusy}><Send
                                size={15}/> {reviewBusy ? 'Отправляем…' : 'Опубликовать отзыв'}</button>
                        </form>
                    ) : <div className="notice">Чтобы оставить отзыв, <Link to="/auth">войдите в аккаунт</Link>.</div>}
                    <div className="review-list">
                        {reviews.length ? reviews.map((review) => (
                            <article className="review-card" key={review._id}>
                                <div
                                    className="review-avatar">{review.user?.name?.slice(0, 1).toUpperCase() || 'З'}</div>
                                <div className="review-body">
                                    <div className="review-head"><b>{review.user?.name || 'Зритель'}</b><span
                                        className="review-rating"><Star size={13} fill="currentColor"/> {review.rating}/5</span>
                                    </div>
                                    {editingReviewId === review._id ? (
                                        <form className="review-edit-form"
                                              onSubmit={(event) => onReviewUpdate(event, review._id)}>
                                            <select value={editingReviewRating}
                                                    onChange={(event) => setEditingReviewRating(event.target.value)}>{[5, 4, 3, 2, 1].map((n) =>
                                                <option key={n} value={n}>{n} / 5</option>)}</select>
                                            <textarea value={editingReviewText}
                                                      onChange={(event) => setEditingReviewText(event.target.value)}
                                                      minLength={3} maxLength={1200} required/>
                                            <button className="button button-primary button-small"
                                                    type="submit">Сохранить
                                            </button>
                                            <button className="button button-ghost button-small" type="button"
                                                    onClick={() => setEditingReviewId(null)}>Отмена
                                            </button>
                                        </form>
                                    ) : <p>{review.text}</p>}
                                    <small>{formatLocalDate(review.createdAt)}</small>
                                </div>
                                {user && review.user?._id === user.id && editingReviewId !== review._id &&
                                    <div className="review-actions">
                                        <button className="text-button" onClick={() => {
                                            setEditingReviewId(review._id);
                                            setEditingReviewText(review.text);
                                            setEditingReviewRating(String(review.rating));
                                        }}>Изменить
                                        </button>
                                        <button className="text-button danger-text"
                                                onClick={() => onReviewDelete(review._id)}>Удалить
                                        </button>
                                    </div>}
                            </article>
                        )) : <div className="empty-state">Пока нет отзывов. Станьте первым зрителем, который поделится
                            впечатлением.</div>}
                    </div>
                </section>
            </main>
        </>
    );
}
