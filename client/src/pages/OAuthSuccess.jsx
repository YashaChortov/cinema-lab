import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { LoaderCircle } from 'lucide-react';
import { useAuth } from '../AuthContext';

export default function OAuthSuccess() {
  const [params] = useSearchParams();
  const { acceptSession } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  useEffect(() => {
    const token = params.get('token');
    if (!token) { setError('Google не вернул токен авторизации.'); return; }
    acceptSession(token).then(() => navigate('/')).catch((requestError) => setError(requestError.message));
  }, [params, acceptSession, navigate]);

  return <main className="oauth-page"><div>{error ? <p className="form-error">{error}</p> : <><LoaderCircle className="spin" size={26} /><p>Завершаем вход…</p></>}</div></main>;
}
