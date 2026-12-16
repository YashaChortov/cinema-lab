import { useEffect, useState } from 'react';
import { ArrowRight, Clapperboard, Eye, EyeOff, KeyRound, Mail, UserRound } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { apiRequest } from '../api';
import { useAuth } from '../AuthContext';

export default function AuthPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, register, user } = useAuth();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(searchParams.get('google') === 'failed' ? 'Не удалось войти через Google. Попробуйте ещё раз.' : '');

  useEffect(() => {
    apiRequest('/auth/config').then((result) => setGoogleEnabled(result.googleAuthEnabled)).catch(() => setGoogleEnabled(false));
  }, []);

  useEffect(() => { if (user) navigate('/'); }, [user, navigate]);

  const onSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (mode === 'register') await register(name, email, password);
      else await login(email, password);
      navigate('/');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-visual"><div className="auth-visual-overlay" /><div className="auth-visual-copy"><span className="eyebrow">WELCOME TO NOIR</span><h1>Каждая история<br /><em>начинается здесь.</em></h1><p>Создайте аккаунт, чтобы сохранять билеты, оставлять отзывы и бронировать любимые места.</p><div className="auth-visual-mark"><Clapperboard size={20} /> NOIR CINEMA CLUB</div></div></div>
      <div className="auth-form-side">
        <div className="auth-form-wrap">
          <Link to="/" className="back-link">← На главную</Link>
          <span className="eyebrow">ВАШ АККАУНТ</span>
          <h2>{mode === 'login' ? 'С возвращением.' : 'Присоединяйтесь.'}</h2>
          <p className="auth-subtitle">{mode === 'login' ? 'Войдите, чтобы продолжить.' : 'Заполните данные, чтобы создать аккаунт.'}</p>
          <div className="auth-tabs"><button className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>Вход</button><button className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>Регистрация</button></div>
          <form onSubmit={onSubmit} className="auth-form">
            {mode === 'register' && <label className="form-field"><span>Имя</span><div className="input-with-icon"><UserRound size={17} /><input value={name} onChange={(event) => setName(event.target.value)} placeholder="Как к вам обращаться" minLength={2} maxLength={80} required /></div></label>}
            <label className="form-field"><span>Email</span><div className="input-with-icon"><Mail size={17} /><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" autoComplete="email" required /></div></label>
            <label className="form-field"><span>Пароль</span><div className="input-with-icon"><KeyRound size={17} /><input type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Минимум 8 символов" minLength={8} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required /><button type="button" className="password-toggle" onClick={() => setShowPassword((value) => !value)} aria-label="Показать пароль">{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>
            {error && <div className="form-error">{error}</div>}
            <button type="submit" className="button button-primary auth-submit" disabled={busy}>{busy ? 'Проверяем…' : mode === 'login' ? 'Войти в аккаунт' : 'Создать аккаунт'} <ArrowRight size={16} /></button>
          </form>
          {googleEnabled && <><div className="auth-divider"><span>или</span></div><a className="button button-google" href="/api/auth/google"><span className="google-g">G</span> Продолжить с Google</a></>}
          <p className="auth-terms">Продолжая, вы соглашаетесь с учебным характером этого демонстрационного проекта.</p>
        </div>
      </div>
    </main>
  );
}
