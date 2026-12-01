import React, { createContext, useState, useEffect, useCallback } from 'react';
import { setOnAuthFailure } from '../services/api';
import { authService } from '../services/authService';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
  }, []);

  useEffect(() => {
    setOnAuthFailure(() => setUser(null));
    const initAuth = async () => {
      try {
        const storedUser = await authService.getStoredUser();
        if (storedUser) {
          setUser(storedUser);
          // Try to refresh profile in background
          authService.getProfile().then(setUser).catch(() => {});
        }
      } catch (err) {
        console.error('Failed to load stored auth:', err);
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = async (username, password) => {
    const data = await authService.login(username, password);
    setUser(data.user);
    return data;
  };

  const value = {
    user,
    isAuthenticated: !!user,
    isGuard: user?.role === 'GUARD',
    login,
    logout,
    loading,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
