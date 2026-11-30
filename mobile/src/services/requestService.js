import api from './api';

export const requestService = {
  submitRequest: async ({ title, description, site_id }) => {
    const response = await api.post('/requests/', {
      title,
      description,
      site: site_id || null,
    });
    return response.data;
  },

  getMyRequests: async (params = {}) => {
    const response = await api.get('/requests/', { params });
    return response.data;
  },
};
