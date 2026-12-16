import { useEffect, useState } from 'react';
import { ArrowDown, ArrowRight, Clapperboard, Play, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api';
import MovieCard from '../components/MovieCard';
import { useAuth } from '../AuthContext';
import MovieRecommender from '../components/MovieRecommender';
import EmotionAnalyzer from '../components/EmotionAnalyzer';

export default function Home() {
  const [movies, setMovies] = useState([]);
  const [movieCount, setMovieCount] = useState(0);
  const [error, setError] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    apiRequest('/movies?sort=rating')
      .then((result) => {
        setMovies(result.movies.slice(0, 4));
        setMovieCount(result.totalCount ?? result.movies.length);
      })
      .catch((requestError) => setError(requestError.message));
  }, []);

  return (
    <>
      <section className="hero-section">
        <div className="hero-backdrop" />
        <div className="container hero-content">
          <div className="hero-copy">
            <span className="eyebrow hero-eyebrow"><span className="live-dot" /> КИНОТЕАТР НОВОГО ВПЕЧАТЛЕНИЯ</span>
            <h1>Больше, чем<br /><em>просто кино.</em></h1>
            <p>Выбирайте истории, которые остаются с вами. Бронируйте лучшие места и открывайте новые фильмы вместе с NOIR.</p>
            <div className="hero-actions">
              <Link to="/catalog" className="button button-primary button-large">Выбрать фильм <ArrowRight size={17} /></Link>
              <Link to="/schedule" className="button button-outline button-large"><Play size={15} /> Расписание</Link>
            </div>
            <div className="hero-facts">
              <div><b>{movieCount}+</b><span>фильмов в каталоге</span></div>
              <div><b>4K</b><span>качество изображения</span></div>
              <div><b>∞</b><span>историй для вас</span></div>
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
            <div className="hero-poster hero-poster-back"><img src="https://images-s.kinorium.com/movie/poster/26616/w1500_3476146.jpg" alt="" /></div>
            <div className="hero-poster hero-poster-front"><img src="https://i.pinimg.com/736x/8a/52/74/8a5274610d707145dd654090a5d6a85c.jpg" alt="" /></div>
            <div className="hero-art-label"><Clapperboard size={17} /> THE NOIR EXPERIENCE</div>
          </div>
        </div>
        <a href="#now-showing" className="scroll-hint"><ArrowDown size={16} /> Листайте вниз</a>
      </section>

      <section className="section-block container" id="now-showing">
        <div className="section-heading">
          <div><span className="eyebrow">НА БОЛЬШОМ ЭКРАНЕ</span><h2>Выбор редакции<span className="accent-dot">.</span></h2></div>
          <Link to="/catalog" className="text-button">Весь каталог <ArrowRight size={15} /></Link>
        </div>
        {error && <div className="notice notice-error">{error}. Проверьте, запущен ли сервер и подключена ли MongoDB.</div>}
        <div className="movie-grid home-movie-grid">
          {movies.map((movie) => <MovieCard key={movie._id} movie={movie} />)}
        </div>
      </section>

      <section className="ai-section">
        <div className="container">
          <div className="section-heading section-heading-ai">
            <div><span className="eyebrow">УМНЫЕ ВОЗМОЖНОСТИ</span><h2>Кино с интеллектом<span className="accent-dot">.</span></h2></div>
            <p>Два экспериментальных AI-инструмента для исследования эмоций и подбора следующего фильма.</p>
          </div>
          <div className="ai-grid">
            <MovieRecommender authenticated={Boolean(user)} onSelect={(movie) => navigate(`/movies/${movie._id}`)} />
            <EmotionAnalyzer />
          </div>
        </div>
      </section>

      <section className="closing-cta container">
        <div className="closing-cta-icon"><Sparkles size={21} /></div>
        <div><span className="eyebrow">ВАШ СЛЕДУЮЩИЙ ВЕЧЕР</span><h2>Встретимся в темноте зала.</h2><p>Хорошая история начинается с одного нажатия.</p></div>
        <Link to="/schedule" className="button button-primary">Выбрать сеанс <ArrowRight size={16} /></Link>
      </section>
    </>
  );
}
