import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, LoaderCircle, Sparkles } from 'lucide-react';
import { apiRequest } from '../api';
import MovieCard from './MovieCard';

class MovieRecommender extends React.Component {
  static defaultProps = {
    title: 'Не знаете, что посмотреть?',
    subtitle: 'Опишите настроение или любимые жанры — подберём фильм из каталога.',
    onSelect: () => {},
    authenticated: false
  };

  constructor(props) {
    super(props);
    this.state = { preferences: '', recommendations: [], explanation: '', mode: '', loading: false, error: '' };
  }

  componentDidMount() {
    this.setState({ ready: true });
  }

  onPreferenceChange = (event) => {
    this.setState({ preferences: event.target.value });
  };

  onMovieRecommend = async (event) => {
    event?.preventDefault?.();
    this.setState({ loading: true, error: '' });
    try {
      const result = await apiRequest('/ai/recommend', {
        method: 'POST',
        body: { preferences: this.state.preferences }
      });
      this.setState({
        loading: false,
        recommendations: result.recommendations || [],
        explanation: result.explanation || '',
        mode: result.mode || 'demo'
      });
    } catch (error) {
      this.setState({ loading: false, error: error.message });
    }
  };

  render() {
    const { title, subtitle, onSelect, authenticated } = this.props;
    const { preferences, recommendations, explanation, mode, loading, error } = this.state;
    return (
      <section className="ai-panel recommender-panel">
        <div className="ai-panel-heading">
          <div className="ai-icon"><Sparkles size={20} /></div>
          <div><span className="eyebrow">GEMINI MOVIE GUIDE</span><h3>{title}</h3><p>{subtitle}</p></div>
        </div>
        {!authenticated && <div className="notice ai-login-notice">AI-рекомендации доступны после <Link to="/auth">входа в аккаунт</Link>.</div>}
        <form className="recommend-form" onSubmit={this.onMovieRecommend}>
          <input value={preferences} onChange={this.onPreferenceChange} placeholder="Например: атмосферная фантастика, как Интерстеллар…" maxLength={500} disabled={!authenticated} />
          <button className="button button-primary" type="submit" disabled={loading || !authenticated}>
            {loading ? <LoaderCircle size={17} className="spin" /> : <>Подобрать <ArrowRight size={16} /></>}
          </button>
        </form>
        {error && <p className="form-error">{error}</p>}
        {explanation && <div className="recommend-explanation"><span className="mode-tag">{mode === 'gemini' ? 'GEMINI AI' : 'DEMO'}</span>{explanation}</div>}
        {recommendations.length > 0 && (
          <div className="recommendation-grid">
            {recommendations.map((movie) => <MovieCard key={movie._id} movie={movie} compact />)}
          </div>
        )}
        {recommendations.length > 0 && onSelect && <button className="text-button" onClick={() => onSelect(recommendations[0])}>Открыть первый фильм <ArrowRight size={14} /></button>}
      </section>
    );
  }
}

export default MovieRecommender;
