import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { clearCsrfToken } from '../services/api';
import { ensureCsrfToken, logout as logoutRequest } from '../services/authService';
import { getCurrentUser } from '../services/userService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshCurrentUser = useCallback(async () => {
    setLoading(true);
    try {
      await ensureCsrfToken();
      const user = await getCurrentUser();
      setCurrentUser(user);
      return user;
    } catch {
      setCurrentUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCurrentUser();
  }, [refreshCurrentUser]);

  const login = useCallback(() => {
    setCurrentUser(null);
    setLoading(true);
  }, []);

  const logout = useCallback(async () => {
    try {
      await ensureCsrfToken();
      await logoutRequest();
    } catch {
      // Clear the visible session even if the server is temporarily unreachable.
      // The server still rejects a revoked/expired cookie on subsequent requests.
    } finally {
      clearCsrfToken();
      setCurrentUser(null);
      setLoading(false);
    }
  }, []);

  const value = useMemo(() => ({
    isAuthenticated: Boolean(currentUser),
    currentUser,
    loading,
    login,
    logout,
    refreshCurrentUser,
  }), [currentUser, loading, login, logout, refreshCurrentUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
