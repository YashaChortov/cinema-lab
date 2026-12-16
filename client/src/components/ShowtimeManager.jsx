import { CalendarDays, Clock3, Languages } from 'lucide-react';
import { formatLocalDate } from '../api';

const ShowtimeManager = ({ showtimes = [], onSelect = () => {}, selectedId = null, compact = false, showMovieTitle = true }) => {
  if (!showtimes.length) return <div className="empty-state">На ближайшее время сеансов нет.</div>;

  return (
    <div className={`showtime-list ${compact ? 'showtime-list-compact' : ''}`}>
      {showtimes.map((showtime) => (
        <button
          key={showtime._id}
          type="button"
          className={`showtime-card ${selectedId === showtime._id ? 'selected' : ''}`}
          onClick={() => onSelect(showtime)}
        >
          <span className="showtime-time"><Clock3 size={14} /> {formatLocalDate(showtime.startsAt, { dateStyle: 'short', timeStyle: 'short' })}</span>
          <span className="showtime-details">{showMovieTitle && <span className="showtime-movie-title">{showtime.movie?.title || showtime.movieTitle || 'Фильм не указан'}</span>}<span>{showtime.hall} · {showtime.format}</span><small><Languages size={12} /> {showtime.language}</small></span>
          <span className="showtime-price">{showtime.price} €</span>
          <span className="showtime-pick"><CalendarDays size={15} /></span>
        </button>
      ))}
    </div>
  );
};

export default ShowtimeManager;
