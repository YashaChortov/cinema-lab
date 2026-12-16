import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const acceptSession = useCallback(async (token) => {
    localStorage.setItem('cinema_token', token);
    const result = await apiRequest('/auth/me');
    setUser(result.user);
    return result.user;
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('cinema_token');
    if (!token) {
      setLoading(false);
      return;
    }
    apiRequest('/auth/me')
      .then((result) => setUser(result.user))
      .catch(() => {
        localStorage.removeItem('cinema_token');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email, password) => {
    const result = await apiRequest('/auth/login', { method: 'POST', body: { email, password } });
    localStorage.setItem('cinema_token', result.token);
    setUser(result.user);
    return result.user;
  }, []);

  const register = useCallback(async (name, email, password) => {
    const result = await apiRequest('/auth/register', { method: 'POST', body: { name, email, password } });
    localStorage.setItem('cinema_token', result.token);
    setUser(result.user);
    return result.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('cinema_token');
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, loading, login, register, logout, acceptSession }), [user, loading, login, register, logout, acceptSession]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth должен вызываться внутри AuthProvider');
  return context;
}
