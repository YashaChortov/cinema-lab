import { useReducer } from 'react';
import { Activity, Camera, CheckCircle2, ImagePlus, LoaderCircle, Sparkles } from 'lucide-react';
import { apiRequest } from '../api';
import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';

const initialState = { file: null, preview: '', loading: false, result: null, error: '' };

function emotionReducer(state, action) {
  switch (action.type) {
    case 'FILE': return { ...state, file: action.file, preview: action.preview, result: null, error: '' };
    case 'START': return { ...state, loading: true, error: '', result: null };
    case 'SUCCESS': return { ...state, loading: false, result: action.result };
    case 'ERROR': return { ...state, loading: false, error: action.message };
    default: return state;
  }
}

const emotionLabels = { joy: 'Радость', sorrow: 'Грусть', anger: 'Злость', surprise: 'Удивление' };

export default function EmotionAnalyzer({ title = 'Считайте настроение зала', subtitle = 'Загрузите фото лица, чтобы увидеть демонстрационный анализ выражения.' }) {
  const [state, dispatch] = useReducer(emotionReducer, initialState);
  const { user } = useAuth();

  const onFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      dispatch({ type: 'ERROR', message: 'Выберите файл изображения.' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      dispatch({ type: 'ERROR', message: 'Размер изображения не должен превышать 5 МБ.' });
      return;
    }
    dispatch({ type: 'FILE', file, preview: URL.createObjectURL(file) });
  };

  const onEmotionDetect = async (event) => {
    event.preventDefault();
    if (!state.file) {
      dispatch({ type: 'ERROR', message: 'Сначала выберите фотографию.' });
      return;
    }
    dispatch({ type: 'START' });
    try {
      const formData = new FormData();
      formData.append('image', state.file);
      const result = await apiRequest('/ai/emotions', { method: 'POST', body: formData });
      dispatch({ type: 'SUCCESS', result });
    } catch (error) {
      dispatch({ type: 'ERROR', message: error.message });
    }
  };

  return (
    <section className="ai-panel emotion-panel">
      <div className="ai-panel-heading">
        <div className="ai-icon"><Activity size={20} /></div>
        <div><span className="eyebrow">GOOGLE VISION AI</span><h3>{title}</h3><p>{subtitle}</p></div>
      </div>
      <form className="emotion-form" onSubmit={onEmotionDetect}>
        <label className="upload-zone">
          {state.preview ? <img src={state.preview} alt="Предпросмотр фотографии" /> : <span className="upload-placeholder"><ImagePlus size={27} /><b>Выберите фото</b><small>JPG, PNG или WEBP · до 5 МБ</small></span>}
          <input type="file" accept="image/*" onChange={onFileChange} hidden disabled={!user} />
        </label>
        <button className="button button-primary" type="submit" disabled={state.loading || !state.file}>
          {state.loading ? <LoaderCircle className="spin" size={17} /> : <Camera size={17} />}
          {state.loading ? 'Анализируем…' : 'Анализировать выражение'}
        </button>
      </form>
      {!user && <div className="notice ai-login-notice">Для работы AI-инструмента <Link to="/auth">войдите в аккаунт</Link>.</div>}
      {state.error && <p className="form-error">{state.error}</p>}
      {state.result && (
        <div className="emotion-result">
          <div className="result-mode"><CheckCircle2 size={15} /> {state.result.mode?.includes('google-vision') ? 'Google Vision AI' : state.result.mode?.includes('gemini-vision') ? 'Gemini Vision' : 'Демонстрационный режим'}</div>
          {state.result.faceDetected && state.result.emotions ? (
            <>
              <div className="dominant-emotion"><Sparkles size={16} /> Видимое выражение: <b>{emotionLabels[state.result.dominantEmotion] || state.result.dominantEmotion}</b></div>
              <div className="emotion-bars">
                {Object.entries(state.result.emotions).map(([key, value]) => (
                  <div className="emotion-line" key={key}>
                    <span>{emotionLabels[key] || key}</span>
                    <div className="progress-track"><i style={{ width: value == null ? '0%' : `${Math.round(value * 100)}%` }} /></div>
                    <b>{value == null ? '—' : `${Math.round(value * 100)}%`}</b>
                  </div>
                ))}
              </div>
            </>
          ) : <p className="emotion-unavailable">{state.result.message || 'Распознавание выражения недоступно для этого изображения.'}</p>}
          {state.result.mode?.includes('gemini-vision') && <small className="muted-note">Оценка Gemini основана на видимых признаках и не является определением реального эмоционального состояния.</small>}
        </div>
      )}
      <p className="ai-disclaimer">Анализ оценивает видимые выражения лица и не устанавливает реальное эмоциональное состояние человека.</p>
    </section>
  );
}
