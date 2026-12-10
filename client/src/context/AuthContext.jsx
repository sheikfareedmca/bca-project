import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

const LOGIN_ENDPOINTS = {
  user: '/auth/login',
  admin: '/auth/admin/login',
  superadmin: '/auth/superadmin/login',
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [settings, setSettings] = useState({ siteName: 'Indian Car Booking', logo: '' });
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      if (data.settings) setSettings(data.settings);
    } catch (error) {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const onUnauthorized = () => setUser(null);
    window.addEventListener('icb:unauthorized', onUnauthorized);
    return () => window.removeEventListener('icb:unauthorized', onUnauthorized);
  }, [refresh]);

  const login = async (email, password, role = 'user') => {
    const { data } = await api.post(LOGIN_ENDPOINTS[role] || LOGIN_ENDPOINTS.user, { email, password });
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setUser(null);
    }
  };

  const updateUser = (nextUser) => setUser((current) => ({ ...current, ...nextUser }));

  const value = useMemo(
    () => ({ user, loading, settings, login, register, logout, refresh, updateUser }),
    [user, loading, settings]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
};
