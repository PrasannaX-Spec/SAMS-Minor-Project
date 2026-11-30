import api from './api';
import { storage } from '../utils/storage';

export const authService = {
  login: async (username, password) => {
    const response = await api.post('/auth/login/', { username, password });
    const { access, refresh, user } = response.data;
    if (access) {
      await storage.setItem('access_token', access);
    }
    if (refresh) {
      await storage.setItem('refresh_token', refresh);
    }
    if (user) {
      await storage.setItem('guard_user', JSON.stringify(user));
    }
    return response.data;
  },

  logout: async () => {
    try {
      const refresh = await storage.getItem('refresh_token');
      if (refresh) {
        await api.post('/auth/logout/', { refresh });
      }
    } catch {
      // Best-effort server logout
    } finally {
      await storage.removeItem('access_token');
      await storage.removeItem('refresh_token');
      await storage.removeItem('guard_user');
    }
  },

  getStoredUser: async () => {
    const userStr = await storage.getItem('guard_user');
    try {
      return userStr ? JSON.parse(userStr) : null;
    } catch {
      return null;
    }
  },

  getProfile: async () => {
    const response = await api.get('/auth/me/');
    if (response.data) {
      await storage.setItem('guard_user', JSON.stringify(response.data));
    }
    return response.data;
  },

  isAuthenticated: async () => {
    const token = await storage.getItem('access_token');
    return !!token;
  },
};
