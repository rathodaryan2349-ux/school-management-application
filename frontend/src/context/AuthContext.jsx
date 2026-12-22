import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import apiClient, { tokenStorage } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => tokenStorage.getUser());
  const [loading, setLoading] = useState(Boolean(tokenStorage.getAccess()));

  const refreshMe = useCallback(async () => {
    if (!tokenStorage.getAccess()) {
      setLoading(false);
      return;
    }
    try {
      const res = await apiClient.get('/auth/me');
      if (res.data?.data) {
        setUser(res.data.data);
        localStorage.setItem('aia_user', JSON.stringify(res.data.data));
      }
    } catch {
      tokenStorage.clear();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
    const onExpired = () => setUser(null);
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, [refreshMe]);

  const login = async (loginInput, password) => {
    const res = await apiClient.post('/auth/login', { login: loginInput, password });
    const session = res.data.data;
    tokenStorage.setSession(session);
    setUser(session.user);
    return session.user;
  };

  const logout = async () => {
    try {
      await apiClient.post('/auth/logout', { refreshToken: tokenStorage.getRefresh() });
    } catch {
      // Clear local session regardless of server network error
    } finally {
      tokenStorage.clear();
      setUser(null);
    }
  };

  const hasAnyRole = (...roles) => {
    if (!user?.roles) return false;
    return roles.some((r) => user.roles.includes(r));
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, hasAnyRole, refreshMe }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
