import { useEffect, useState } from 'react';
import { CalendarPlus, Edit3, Film, LoaderCircle, Plus, Save, Trash2, UploadCloud, X } from 'lucide-react';
import { apiRequest, formatLocalDate, formatUtcDate, uploadTrailer } from '../api';

const emptyMovie = {
  title: '', originalTitle: '', description: '', genre: ['Драма'], year: new Date().getFullYear(),
  duration: 100, rating: 7, ageLimit: '12+', posterUrl: '', trailerUrl: '', cast: ''
};

export default function Admin() {
  const [movies, setMovies] = useState([]);
  const [genreOptions, setGenreOptions] = useState([]);
  const [showtimes, setShowtimes] = useState([]);
  const [form, setForm] = useState(emptyMovie);
  const [editingId, setEditingId] = useState(null);
  const [showtimeForm, setShowtimeForm] = useState({ movie: '', startsAt: '', hall: 'Зал 1', price: 14, seatsTotal: 40, format: '2D', language: 'Русский' });
  const [uploadMovieId, setUploadMovieId] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = async () => {
    const [movieResult, showtimeResult] = await Promise.all([apiRequest('/movies?sort=title'), apiRequest('/showtimes')]);
    setMovies(movieResult.movies);
    setGenreOptions([...new Set(movieResult.movies.flatMap((movie) => movie.genre || []))].sort((a, b) => a.localeCompare(b, 'ru')));
    setShowtimes(showtimeResult.showtimes);
    if (!showtimeForm.movie && movieResult.movies[0]) setShowtimeForm((current) => ({ ...current, movie: movieResult.movies[0]._id }));
  };

  useEffect(() => { loadData().catch((requestError) => setError(requestError.message)); }, []);

  const onMovieFieldChange = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const onMovieSubmit = async (event) => {
    event.preventDefault();
    setBusy(true); setError(''); setSuccess('');
    const payload = {
      ...form,
      year: Number(form.year), duration: Number(form.duration), rating: Number(form.rating),
      genre: form.genre,
      cast: form.cast.split(',').map((item) => item.trim()).filter(Boolean)
    };
    try {
      if (editingId) await apiRequest(`/movies/${editingId}`, { method: 'PUT', body: payload });
      else await apiRequest('/movies', { method: 'POST', body: payload });
      setSuccess(editingId ? 'Фильм обновлён.' : 'Фильм добавлен.');
      setForm(emptyMovie); setEditingId(null);
      await loadData();
    } catch (requestError) { setError(requestError.message); }
    finally { setBusy(false); }
  };

  const onEditMovie = (movie) => {
    setEditingId(movie._id);
    setForm({
      title: movie.title, originalTitle: movie.originalTitle || '', description: movie.description,
      genre: [...movie.genre], year: movie.year, duration: movie.duration, rating: movie.rating,
      ageLimit: movie.ageLimit, posterUrl: movie.posterUrl || '', trailerUrl: movie.trailerUrl || '',
      cast: (movie.cast || []).join(', ')
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const onDeleteMovie = async (id) => {
    if (!window.confirm('Удалить фильм, его сеансы, отзывы и связанные бронирования?')) return;
    try { await apiRequest(`/movies/${id}`, { method: 'DELETE' }); setSuccess('Фильм удалён.'); await loadData(); }
    catch (requestError) { setError(requestError.message); }
  };

  const onCancelEdit = () => { setEditingId(null); setForm(emptyMovie); };

  const onShowtimeSubmit = async (event) => {
    event.preventDefault(); setError(''); setSuccess('');
    try {
      await apiRequest('/showtimes', {
        method: 'POST',
        body: { ...showtimeForm, startsAt: new Date(showtimeForm.startsAt).toISOString(), price: Number(showtimeForm.price), seatsTotal: Number(showtimeForm.seatsTotal) }
      });
      setSuccess('Сеанс добавлен.'); await loadData();
    } catch (requestError) { setError(requestError.message); }
  };

  const onDeleteShowtime = async (id) => {
    if (!window.confirm('Удалить этот сеанс?')) return;
    try { await apiRequest(`/showtimes/${id}`, { method: 'DELETE' }); setSuccess('Сеанс удалён.'); await loadData(); }
    catch (requestError) { setError(requestError.message); }
  };

  const onTrailerUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file || !uploadMovieId) { setError('Сначала выберите фильм для загрузки трейлера.'); return; }
    setUploadBusy(true); setUploadProgress(0); setError(''); setSuccess('');
    try {
      await uploadTrailer(uploadMovieId, file, setUploadProgress);
      setSuccess('Трейлер загружен. Прогресс XMLHttpRequest завершён.');
      await loadData();
    } catch (requestError) { setError(requestError.message); }
    finally { setUploadBusy(false); event.target.value = ''; }
  };

  return (
    <main className="page-shell container admin-page">
      <div className="page-intro"><span className="eyebrow">ПАНЕЛЬ УПРАВЛЕНИЯ</span><h1>За кулисами<br /><em>NOIR Cinema.</em></h1><p>Управление каталогом фильмов, расписанием и медиаматериалами.</p></div>
      {error && <div className="notice notice-error"><span>{error}</span><button className="icon-button" onClick={() => setError('')}><X size={15} /></button></div>}
      {success && <div className="notice notice-success"><span>{success}</span><button className="icon-button" onClick={() => setSuccess('')}><X size={15} /></button></div>}

      <section className="admin-card">
        <div className="section-heading compact-heading"><div><span className="eyebrow">CRUD · MOVIES</span><h2>{editingId ? 'Редактировать фильм' : 'Добавить фильм'}</h2></div><span className="admin-count"><Film size={15} /> {movies.length} фильмов</span></div>
        <form className="admin-movie-form" onSubmit={onMovieSubmit}>
          <label className="form-field"><span>Название *</span><input name="title" value={form.title} onChange={onMovieFieldChange} required minLength={2} maxLength={120} /></label>
          <label className="form-field"><span>Оригинальное название</span><input name="originalTitle" value={form.originalTitle} onChange={onMovieFieldChange} /></label>
          <label className="form-field field-wide"><span>Описание *</span><textarea name="description" value={form.description} onChange={onMovieFieldChange} required minLength={10} maxLength={3000} /></label>
          <fieldset className="form-field genre-picker field-wide"><legend>Жанры * (выберите из существующих)</legend><div className="genre-options">{genreOptions.map((genre) => <label key={genre} className="genre-option"><input type="checkbox" checked={form.genre.includes(genre)} onChange={(event) => setForm((current) => ({ ...current, genre: event.target.checked ? [...current.genre, genre] : current.genre.filter((item) => item !== genre) }))} /><span>{genre}</span></label>)}</div>{genreOptions.length === 0 && <small>Сначала добавьте демонстрационные фильмы или выполните npm run seed.</small>}</fieldset>
          <label className="form-field"><span>Актёры через запятую</span><input name="cast" value={form.cast} onChange={onMovieFieldChange} /></label>
          <label className="form-field"><span>Год *</span><input name="year" type="number" min="1888" max="2100" value={form.year} onChange={onMovieFieldChange} required /></label>
          <label className="form-field"><span>Длительность, мин. *</span><input name="duration" type="number" min="1" max="500" value={form.duration} onChange={onMovieFieldChange} required /></label>
          <label className="form-field"><span>Рейтинг (0–10)</span><input name="rating" type="number" min="0" max="10" step="0.1" value={form.rating} onChange={onMovieFieldChange} /></label>
          <label className="form-field"><span>Возраст</span><select name="ageLimit" value={form.ageLimit} onChange={onMovieFieldChange}><option>0+</option><option>6+</option><option>12+</option><option>16+</option><option>18+</option></select></label>
          <label className="form-field field-wide"><span>URL постера</span><input name="posterUrl" type="url" value={form.posterUrl} onChange={onMovieFieldChange} placeholder="https://…" /></label>
          <div className="form-actions field-wide"><button className="button button-primary" type="submit" disabled={busy || form.genre.length === 0}>{busy ? <LoaderCircle className="spin" size={16} /> : <Save size={16} />}{editingId ? 'Сохранить изменения' : 'Добавить фильм'}</button>{editingId && <button type="button" className="button button-ghost" onClick={onCancelEdit}>Отмена</button>}</div>
        </form>
      </section>

      <section className="admin-card">
        <div className="section-heading compact-heading"><div><span className="eyebrow">MEDIA UPLOAD · XMLHttpRequest</span><h2>Загрузка трейлера</h2></div><UploadCloud size={21} /></div>
        <div className="upload-admin-row">
          <label className="form-field"><span>Фильм</span><select value={uploadMovieId} onChange={(event) => setUploadMovieId(event.target.value)}><option value="">Выберите фильм…</option>{movies.map((movie) => <option key={movie._id} value={movie._id}>{movie.title}</option>)}</select></label>
          <label className="button button-outline upload-file-button"><UploadCloud size={16} /> Выбрать видео<input type="file" accept="video/*" onChange={onTrailerUpload} disabled={uploadBusy} hidden /></label>
        </div>
        {uploadBusy && <div className="upload-progress"><div className="progress-track"><i style={{ width: `${uploadProgress}%` }} /></div><b>{uploadProgress}%</b></div>}
        <p className="muted-note">Форматы видео поддерживаются браузером. Максимальный размер файла — 200 МБ.</p>
      </section>

      <section className="admin-card">
        <div className="section-heading compact-heading"><div><span className="eyebrow">READ · UPDATE · DELETE</span><h2>Каталог фильмов</h2></div><span className="admin-count">{movies.length} записей</span></div>
        <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Фильм</th><th>Год / жанр</th><th>Создано</th><th>Изменено</th><th>Действия</th></tr></thead><tbody>
          {movies.map((movie) => <tr key={movie._id}>
            <td><b>{movie.title}</b><small>{movie.originalTitle}</small></td>
            <td>{movie.year}<small>{movie.genre.join(', ')}</small></td>
            <td><span>{formatLocalDate(movie.createdAt)}</span><small>{formatUtcDate(movie.createdAt)}</small></td>
            <td><span>{formatLocalDate(movie.updatedAt)}</span><small>{formatUtcDate(movie.updatedAt)}</small></td>
            <td><div className="table-actions"><button className="icon-button" title="Редактировать" onClick={() => onEditMovie(movie)}><Edit3 size={15} /></button><button className="icon-button danger-icon" title="Удалить" onClick={() => onDeleteMovie(movie._id)}><Trash2 size={15} /></button></div></td>
          </tr>)}
        </tbody></table></div>
      </section>

      <section className="admin-card">
        <div className="section-heading compact-heading"><div><span className="eyebrow">CRUD · SHOWTIMES</span><h2>Добавить сеанс</h2></div><CalendarPlus size={21} /></div>
        <form className="showtime-admin-form" onSubmit={onShowtimeSubmit}>
          <label className="form-field"><span>Фильм</span><select value={showtimeForm.movie} onChange={(event) => setShowtimeForm((current) => ({ ...current, movie: event.target.value }))} required><option value="">Выберите фильм</option>{movies.map((movie) => <option key={movie._id} value={movie._id}>{movie.title}</option>)}</select></label>
          <label className="form-field"><span>Дата и время</span><input type="datetime-local" value={showtimeForm.startsAt} onChange={(event) => setShowtimeForm((current) => ({ ...current, startsAt: event.target.value }))} required /></label>
          <label className="form-field"><span>Зал</span><input value={showtimeForm.hall} onChange={(event) => setShowtimeForm((current) => ({ ...current, hall: event.target.value }))} required /></label>
          <label className="form-field"><span>Цена, €</span><input type="number" min="0" value={showtimeForm.price} onChange={(event) => setShowtimeForm((current) => ({ ...current, price: event.target.value }))} required /></label>
          <label className="form-field"><span>Мест</span><input type="number" min="1" max="200" value={showtimeForm.seatsTotal} onChange={(event) => setShowtimeForm((current) => ({ ...current, seatsTotal: event.target.value }))} required /></label>
          <label className="form-field"><span>Формат</span><select value={showtimeForm.format} onChange={(event) => setShowtimeForm((current) => ({ ...current, format: event.target.value }))}><option>2D</option><option>3D</option><option>IMAX</option><option>4DX</option></select></label>
          <button type="submit" className="button button-primary"><Plus size={16} /> Добавить сеанс</button>
        </form>
        <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Фильм</th><th>Дата и время</th><th>Зал</th><th>Цена</th><th>Действия</th></tr></thead><tbody>
          {showtimes.map((item) => <tr key={item._id}><td><b>{item.movie?.title || 'Фильм'}</b></td><td>{formatLocalDate(item.startsAt)}</td><td>{item.hall} · {item.format}</td><td>{item.price} €</td><td><button className="icon-button danger-icon" title="Удалить сеанс" onClick={() => onDeleteShowtime(item._id)}><Trash2 size={15} /></button></td></tr>)}
        </tbody></table></div>
      </section>
    </main>
  );
}
