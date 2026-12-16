import { useEffect, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { apiRequest } from '../api';
import MovieCard from '../components/MovieCard';

const genres = ['Все жанры', 'Боевик', 'Драма', 'Детектив', 'Комедия', 'Приключения', 'Фантастика', 'Триллер', 'Анимация', 'История', 'Биография', 'Спорт'];

export default function Catalog() {
  const [movies, setMovies] = useState([]);
  const [search, setSearch] = useState('');
  const [genre, setGenre] = useState('Все жанры');
  const [sort, setSort] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      const params = new URLSearchParams({ search, sort });
      if (genre !== 'Все жанры') params.set('genre', genre);
      apiRequest(`/movies?${params.toString()}`)
        .then((result) => { if (active) { setMovies(result.movies); setError(''); } })
        .catch((requestError) => { if (active) setError(requestError.message); })
        .finally(() => { if (active) setLoading(false); });
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [search, genre, sort]);

  const clearFilters = () => { setSearch(''); setGenre('Все жанры'); setSort('newest'); };

  return (
    <main className="page-shell container">
      <div className="page-intro">
        <span className="eyebrow">КАТАЛОГ NOIR</span>
        <h1>Истории на любой<br /><em>вкус и настроение.</em></h1>
        <p>Исследуйте коллекцию фильмов, находите новые впечатления и выбирайте свой следующий сеанс.</p>
      </div>
      <div className="catalog-toolbar">
        <label className="search-box"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Название фильма или жанр…" /><kbd>⌘ K</kbd></label>
        <div className="filter-control"><SlidersHorizontal size={16} /><select value={genre} onChange={(event) => setGenre(event.target.value)} aria-label="Жанр">{genres.map((item) => <option key={item}>{item}</option>)}</select></div>
        <select className="sort-select" value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Сортировка">
          <option value="newest">Сначала новые</option><option value="rating">По рейтингу</option><option value="year">По году</option><option value="title">По названию</option><option value="duration">По длительности</option>
        </select>
        <button className="icon-button clear-filter" onClick={clearFilters} title="Сбросить фильтры"><X size={17} /></button>
      </div>
      <div className="catalog-results-head"><span>{loading ? 'Загрузка…' : `Найдено фильмов: ${movies.length}`}</span><span className="eyebrow">ПОИСК · ФИЛЬТР · СОРТИРОВКА</span></div>
      {error && <div className="notice notice-error">{error}</div>}
      {loading ? <div className="loading-grid">{Array.from({ length: 8 }).map((_, index) => <div className="skeleton-card" key={index} />)}</div> : movies.length ? (
        <div className="movie-grid catalog-movie-grid">{movies.map((movie) => <MovieCard key={movie._id} movie={movie} />)}</div>
      ) : <div className="empty-state empty-large"><Search size={28} /><h3>Ничего не найдено</h3><p>Измените запрос или сбросьте фильтры.</p><button className="button button-outline" onClick={clearFilters}>Сбросить фильтры</button></div>}
    </main>
  );
}
