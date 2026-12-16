import { Link } from 'react-router-dom';
import { ArrowUpRight, Clock3, Star, Users } from 'lucide-react';

const MovieCard = ({ movie = {}, compact = false }) => (
  <article className={`movie-card ${compact ? 'movie-card-compact' : ''}`}>
    <Link to={`/movies/${movie._id}`} state={{ cinemaCurtain: true }} className="movie-poster-wrap" aria-label={`Открыть фильм ${movie.title}`}>
      {movie.posterUrl ? <img src={movie.posterUrl} alt={movie.title} className="movie-poster" loading="lazy" /> : <div className="poster-fallback">{movie.title?.slice(0, 1) || 'N'}</div>}
      <span className="poster-age">{movie.ageLimit || '12+'}</span>
      <span className="poster-action"><ArrowUpRight size={19} /></span>
    </Link>
    <div className="movie-card-info">
      <div className="movie-card-heading">
        <Link to={`/movies/${movie._id}`} state={{ cinemaCurtain: true }} className="movie-title">{movie.title || 'Без названия'}</Link>
        <div className="movie-card-ratings">
          <span className="movie-rating" title="Рейтинг агрегаторов и выбор редакции"><Star size={13} fill="currentColor" /> {(movie.rating ?? 0).toFixed(1)}</span>
          {movie.audienceRating != null && movie.audienceRatingCount > 0 && (
            <span className="movie-audience-rating" title={`Рейтинг зрителей, отзывов: ${movie.audienceRatingCount}`}><Users size={12} /> {movie.audienceRating.toFixed(1)}/5</span>
          )}
        </div>
      </div>
      <div className="movie-card-meta">
        <span>{movie.year || '—'}</span>
        <span className="meta-separator">·</span>
        <span className="movie-card-genres">{movie.genre?.length ? movie.genre.join(', ') : 'Кино'}</span>
      </div>
      <div className="movie-card-duration"><Clock3 size={13} /> {movie.duration || '—'} мин.</div>
    </div>
  </article>
);

export default MovieCard;
