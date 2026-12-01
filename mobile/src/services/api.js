import axios from 'axios';
import { storage } from '../utils/storage';
import { DEFAULT_API_BASE_URL } from '../utils/constants';

let baseURL = DEFAULT_API_BASE_URL;

const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

export const setApiBaseUrl = (url) => {
  if (url) {
    baseURL = url;
    api.defaults.baseURL = url;
  }
};

let isRefreshing = false;
let failedQueue = [];
let onAuthFailure = null;

export const setOnAuthFailure = (callback) => {
  onAuthFailure = callback;
};

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Request Interceptor
api.interceptors.request.use(
  async (config) => {
    const token = await storage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: unwrap backend { success, message, data } envelope and handle 401 token refresh
api.interceptors.response.use(
  (response) => {
    if (
      response?.data &&
      typeof response.data === 'object' &&
      'success' in response.data &&
      'data' in response.data
    ) {
      response.data = response.data.data;
    }
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/login/') &&
      !originalRequest.url?.includes('/auth/refresh/')
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken = await storage.getItem('refresh_token');
      if (!refreshToken) {
        await storage.removeItem('access_token');
        await storage.removeItem('refresh_token');
        await storage.removeItem('guard_user');
        if (onAuthFailure) onAuthFailure();
        return Promise.reject(error);
      }

      try {
        const response = await axios.post(`${api.defaults.baseURL}/auth/refresh/`, {
          refresh: refreshToken,
        });
        const payload = response.data?.data ?? response.data;
        const newAccessToken = payload.access;
        if (payload.refresh) {
          await storage.setItem('refresh_token', payload.refresh);
        }
        await storage.setItem('access_token', newAccessToken);

        api.defaults.headers.common.Authorization = `Bearer ${newAccessToken}`;
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        processQueue(null, newAccessToken);
        return api(originalRequest);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        await storage.removeItem('access_token');
        await storage.removeItem('refresh_token');
        await storage.removeItem('guard_user');
        if (onAuthFailure) onAuthFailure();
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default api;
