import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getAccessToken, setAccessToken, clearAccessToken } from '../utils/storage';
import { getCurrentUser } from '../services/userService';
import * as authService from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getAccessToken());
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshCurrentUser = useCallback(async () => {
    const activeToken = getAccessToken();
    if (!activeToken) {
      setCurrentUser(null);
      setToken(null);
      setLoading(false);
      return null;
    }

    try {
      const user = await getCurrentUser();
      setCurrentUser(user);
      setToken(activeToken);
      return user;
    } catch {
      clearAccessToken();
      setCurrentUser(null);
      setToken(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      setLoading(true);
      try {
        const user = await refreshCurrentUser();
        if (!cancelled && !user) {
          setCurrentUser(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    if (token) {
      bootstrap();
    } else {
      setCurrentUser(null);
      setLoading(false);
    }

    return () => {
      cancelled = true;
    };
  }, [token, refreshCurrentUser]);

  const login = useCallback((accessToken) => {
    setAccessToken(accessToken);
    setToken(accessToken);
    setLoading(true);
  }, []);

  const logout = useCallback(async () => {
    try {
      if (getAccessToken()) await authService.logout();
    } catch {
      // best-effort: proceed to clear local state regardless of server result
    } finally {
      clearAccessToken();
      setToken(null);
      setCurrentUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      token,
      isAuthenticated: Boolean(token),
      currentUser,
      loading,
      login,
      logout,
      refreshCurrentUser,
    }),
    [token, currentUser, loading, login, logout, refreshCurrentUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
