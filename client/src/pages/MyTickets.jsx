import { useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, Clock3, Film, Ticket, Trash2, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiRequest, formatLocalDate } from '../api';

const statusLabels = { pending: 'Ожидает оплаты', paid: 'Оплачен', cancelled: 'Отменён', expired: 'Истёк' };

export default function MyTickets() {
  const [bookings, setBookings] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadBookings = () => apiRequest('/bookings/mine').then((result) => setBookings(result.bookings));
  useEffect(() => { loadBookings().catch((requestError) => setError(requestError.message)).finally(() => setLoading(false)); }, []);

  const onCancel = async (id) => {
    try { await apiRequest(`/bookings/${id}/cancel`, { method: 'PATCH' }); await loadBookings(); }
    catch (requestError) { setError(requestError.message); }
  };

  const onDelete = async (id) => {
    try { await apiRequest(`/bookings/${id}`, { method: 'DELETE' }); await loadBookings(); }
    catch (requestError) { setError(requestError.message); }
  };

  return (
    <main className="page-shell container tickets-page">
      <div className="page-intro"><span className="eyebrow">ЛИЧНЫЙ КАБИНЕТ</span><h1>Ваши билеты<span className="accent-dot">.</span></h1><p>Все ваши бронирования и электронные билеты в одном месте.</p></div>
      {error && <div className="notice notice-error">{error}</div>}
      {loading ? <div className="loading-panel" /> : bookings.length ? (
        <div className="ticket-list">
          {bookings.map((booking) => {
            const movie = booking.showtime?.movie;
            const showtime = booking.showtime;
            return (
              <article className="ticket-card" key={booking._id}>
                <div className="ticket-card-poster">{movie?.posterUrl ? <img src={movie.posterUrl} alt={movie.title} /> : <Film size={25} />}</div>
                <div className="ticket-card-main">
                  <div className="ticket-status-row"><span className={`status-pill status-${booking.status}`}>{booking.status === 'paid' ? <CheckCircle2 size={13} /> : booking.status === 'expired' ? <Clock3 size={13} /> : <Ticket size={13} />}{statusLabels[booking.status] || booking.status}</span><small>{booking.ticketCode || `Бронь ${booking._id.slice(-7).toUpperCase()}`}</small></div>
                  <h3>{movie?.title || 'Фильм удалён из каталога'}</h3>
                  <div className="ticket-details"><span><CalendarDays size={14} /> {showtime ? formatLocalDate(showtime.startsAt) : 'Сеанс недоступен'}</span><span>{showtime?.hall || 'Зал'} · {showtime?.format || '2D'}</span></div>
                  <div className="ticket-bottom"><span>Места: <b>{booking.seats.join(', ')}</b></span><strong>{booking.amount} €</strong></div>
                </div>
                <div className="ticket-card-actions">
                  {booking.status === 'pending' && <button className="button button-outline button-small" onClick={() => onCancel(booking._id)}><XCircle size={14} /> Отменить</button>}
                  {['expired', 'cancelled'].includes(booking.status) && <button className="icon-button danger-icon" onClick={() => onDelete(booking._id)} title="Удалить запись"><Trash2 size={16} /></button>}
                </div>
              </article>
            );
          })}
        </div>
      ) : <div className="empty-state empty-large"><Ticket size={30} /><h3>Пока нет билетов</h3><p>Выберите фильм и забронируйте места на ближайший сеанс.</p><Link to="/schedule" className="button button-primary">Выбрать сеанс</Link></div>}
    </main>
  );
}
