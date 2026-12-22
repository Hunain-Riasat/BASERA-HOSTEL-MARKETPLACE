import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { authApi, favoriteApi } from '../services/endpoints';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // true until the first /auth/me answer, so a refresh never flashes the login page
  const userRef = useRef(null);
  useEffect(() => { userRef.current = user; }, [user]);

  useEffect(() => {
    authApi.me().then((r) => setUser(r.data)).catch(() => setUser(null)).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const onExpired = (e) => {
      if (!userRef.current) return; // already logged out, nothing to announce
      toast.error(e.detail || 'Your session has expired. Please log in again');
      setUser(null);
    };
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, []);

  const login = useCallback(async (identifier, password) => { const r = await authApi.login({ identifier, password }); setUser(r.data); return r.data; }, []);
  const register = useCallback(async (payload) => { const r = await authApi.register(payload); setUser(r.data); return r.data; }, []);
  // The server clears the cookie first. `beforeClear` (e.g. navigate home) runs in the same tick as clearing the user,
  // so the route guard never sees "logged out on a private page" and bounces to /login.
  const logout = useCallback(async (beforeClear) => { try { await authApi.logout(); } finally { beforeClear?.(); setUser(null); } }, []);

  const toggleFavorite = useCallback(async (hostelId) => {
    const r = await favoriteApi.toggle(hostelId);
    setUser((u) => (u ? { ...u, favorites: r.data.favorites } : u));
    return r.data.saved;
  }, []);

  const value = useMemo(() => ({ user, setUser, loading, login, register, logout, toggleFavorite, isAdmin: user?.role === 'admin', isStudent: user?.role === 'student' }),
    [user, loading, login, register, logout, toggleFavorite]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
