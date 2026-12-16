import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock3, CreditCard, LoaderCircle, LockKeyhole, Ticket, X } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { apiRequest, formatLocalDate } from '../api';
import { useAuth } from '../AuthContext';
import ShowtimeManager from '../components/ShowtimeManager';

export default function Schedule() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedShowtimeId = searchParams.get('showtimeId');
  const requestedMovieId = searchParams.get('movieId');
  const [showtimes, setShowtimes] = useState([]);
  const [selectedShowtime, setSelectedShowtime] = useState(null);
  const [occupiedSeats, setOccupiedSeats] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [loadingSeats, setLoadingSeats] = useState(false);
  const [bookingBusy, setBookingBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [ticket, setTicket] = useState(null);

  useEffect(() => {
    let active = true;
    apiRequest('/showtimes')
      .then(async (result) => {
        if (!active) return;
        setShowtimes(result.showtimes);
        const initial = requestedShowtimeId
          ? result.showtimes.find((item) => item._id === requestedShowtimeId)
          : null;
        if (initial) {
          setSelectedShowtime(initial);
          setSelectedSeats([]);
          setLoadingSeats(true);
          try {
            const seatResult = await apiRequest(`/showtimes/${initial._id}/seats`);
            if (active) setOccupiedSeats(seatResult.occupiedSeats);
          } catch (requestError) {
            if (active) setError(requestError.message);
          } finally {
            if (active) setLoadingSeats(false);
          }
        }
      })
      .catch((requestError) => { if (active) setError(requestError.message); });
    return () => { active = false; };
  }, [requestedShowtimeId]);

  const visibleShowtimes = useMemo(() => {
    if (requestedShowtimeId) return showtimes.filter((item) => item._id === requestedShowtimeId);
    if (requestedMovieId) return showtimes.filter((item) => item.movie?._id === requestedMovieId || item.movie === requestedMovieId);
    return showtimes;
  }, [showtimes, requestedShowtimeId, requestedMovieId]);

  const seats = useMemo(() => {
    if (!selectedShowtime) return [];
    return Array.from({ length: selectedShowtime.seatsTotal }, (_, index) => ({
      id: `${String.fromCharCode(65 + Math.floor(index / 8))}${(index % 8) + 1}`,
      row: Math.floor(index / 8)
    }));
  }, [selectedShowtime]);

  const onShowtimeSelect = async (showtime) => {
    setSelectedShowtime(showtime);
    setSelectedSeats([]);
    setTicket(null);
    setError('');
    setLoadingSeats(true);
    try {
      const result = await apiRequest(`/showtimes/${showtime._id}/seats`);
      setOccupiedSeats(result.occupiedSeats);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoadingSeats(false);
    }
  };

  const onSeatSelect = (seatId) => {
    if (occupiedSeats.includes(seatId)) return;
    setSelectedSeats((current) => current.includes(seatId)
      ? current.filter((seat) => seat !== seatId)
      : current.length < 8 ? [...current, seatId] : current);
  };

  const onTicketBook = () => {
    if (!user) return navigate('/auth');
    if (!selectedShowtime || selectedSeats.length === 0) {
      setError('Сначала выберите сеанс и хотя бы одно место.');
      return;
    }
    setBookingBusy(true);
    setError('');
    setNotice('Проверяем места и резервируем выбранные кресла…');

    // Promise-цепочка варианта 12: выбор → бронь → демо-оплата → создание электронного билета.
    Promise.resolve()
      .then(() => apiRequest('/bookings', {
        method: 'POST',
        body: { showtimeId: selectedShowtime._id, seats: selectedSeats }
      }))
      .then((reservation) => {
        setNotice('Места зарезервированы. Проводим демонстрационную оплату…');
        localStorage.setItem('cinema_booking_timer', JSON.stringify({ bookingId: reservation.booking._id, expiresAt: reservation.booking.expiresAt }));
        return new Promise((resolve) => setTimeout(resolve, 600)).then(() =>
          apiRequest(`/bookings/${reservation.booking._id}/pay`, { method: 'POST' })
        );
      })
      .then((payment) => {
        localStorage.removeItem('cinema_booking_timer');
        setTicket(payment.booking);
        setNotice('Билет готов. Он также сохранён в разделе «Мои билеты».');
        setSelectedSeats([]);
        return apiRequest(`/showtimes/${selectedShowtime._id}/seats`);
      })
      .then((result) => setOccupiedSeats(result.occupiedSeats))
      .catch((requestError) => {
        localStorage.removeItem('cinema_booking_timer');
        setError(requestError.message);
        setNotice('');
      })
      .finally(() => setBookingBusy(false));
  };

  return (
    <main className="page-shell container schedule-page">
      <div className="page-intro">
        <span className="eyebrow">РАСПИСАНИЕ NOIR</span>
        <h1>Ваше место.<br /><em>Ваша история.</em></h1>
        <p>{requestedShowtimeId ? 'Вы выбрали конкретный сеанс. Осталось выбрать места в его зале.' : requestedMovieId ? 'Показаны сеансы выбранного фильма.' : 'Выберите фильм, удобное время и кресла в зале. Неоплаченная бронь автоматически освобождается через две минуты.'}</p>
      </div>
      {error && <div className="notice notice-error"><span>{error}</span><button className="icon-button" onClick={() => setError('')}><X size={15} /></button></div>}
      <div className="schedule-layout">
        <section className="schedule-selection">
          <div className="section-heading compact-heading"><div><span className="eyebrow">ШАГ 01</span><h2>{requestedShowtimeId ? 'Выбранный сеанс' : 'Выберите сеанс'}</h2></div><span className="step-label">РАСПИСАНИЕ</span></div>
          <ShowtimeManager showtimes={visibleShowtimes} onSelect={onShowtimeSelect} selectedId={selectedShowtime?._id} />
        </section>
        <section className="seat-selection-section">
          <div className="section-heading compact-heading"><div><span className="eyebrow">ШАГ 02</span><h2>Выберите места</h2></div><span className="step-label">ЗАЛ</span></div>
          {!selectedShowtime ? (
            <div className="seat-empty"><Ticket size={26} /><b>Сначала выберите сеанс</b><span>После выбора появится схема зала.</span></div>
          ) : (
            <>
              <div className="seat-movie-summary"><b>{selectedShowtime.movie?.title || 'Сеанс'}</b><span>{formatLocalDate(selectedShowtime.startsAt)} · {selectedShowtime.hall} · {selectedShowtime.price} € / место</span></div>
              <div className="screen-line"><span>ЭКРАН</span></div>
              {loadingSeats ? <div className="seat-empty"><LoaderCircle className="spin" size={22} />Загружаем схему…</div> : (
                <div className="seat-map">
                  {seats.map((seat) => {
                    const occupied = occupiedSeats.includes(seat.id);
                    const selected = selectedSeats.includes(seat.id);
                    return (
                      <button key={seat.id} className={`seat ${occupied ? 'occupied' : ''} ${selected ? 'chosen' : ''}`} onClick={() => onSeatSelect(seat.id)} disabled={occupied || bookingBusy} title={`${seat.id}${occupied ? ' — занято' : selected ? ' — выбрано' : ''}`}>
                        {seat.id}
                      </button>
                    );
                  })}
                </div>
              )}
              <div className="seat-legend"><span><i className="seat-dot free" /> Свободно</span><span><i className="seat-dot chosen" /> Выбрано</span><span><i className="seat-dot occupied" /> Занято</span></div>
              <div className="booking-summary">
                <div><small>Выбрано мест: {selectedSeats.length}</small><b>{selectedSeats.length * selectedShowtime.price} €</b></div>
                <button className="button button-primary" onClick={onTicketBook} disabled={bookingBusy || selectedSeats.length === 0}>
                  {bookingBusy ? <LoaderCircle className="spin" size={17} /> : <CreditCard size={17} />}
                  {bookingBusy ? 'Оформляем…' : 'Забронировать и оплатить'}
                </button>
                {!user && <small className="muted-note"><LockKeyhole size={12} /> Для покупки потребуется вход в аккаунт.</small>}
              </div>
            </>
          )}
        </section>
      </div>

      {notice && <div className="notice notice-success"><CheckCircle2 size={17} /> {notice}</div>}
      {ticket && (
        <section className="ticket-receipt">
          <div className="ticket-receipt-icon"><CheckCircle2 size={23} /></div>
          <div className="ticket-receipt-main"><span className="eyebrow">ЭЛЕКТРОННЫЙ БИЛЕТ</span><h2>Вы в списке зрителей.</h2><p>{ticket.showtime?.movie?.title || selectedShowtime?.movie?.title} · {ticket.seats.join(', ')}</p><small>Код билета: <b>{ticket.ticketCode}</b></small></div>
          <Link to="/tickets" className="button button-outline">Мои билеты <ArrowRight size={15} /></Link>
        </section>
      )}
    </main>
  );
}
