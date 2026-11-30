import api from './api';

export const guardService = {
  getGuards: async (params = {}) => {
    const response = await api.get('/guards/', { params });
    return response.data;
  },

  getGuardById: async (id) => {
    const response = await api.get(`/guards/${id}/`);
    return response.data;
  },

  createGuard: async (guardData) => {
    const response = await api.post('/guards/', guardData);
    return response.data;
  },

  updateGuard: async (id, guardData) => {
    const response = await api.patch(`/guards/${id}/`, guardData);
    return response.data;
  },

  deactivateGuard: async (id) => {
    const response = await api.post(`/guards/${id}/deactivate/`);
    return response.data;
  },
};
