import api from './api';

export const requestService = {
  submitRequest: async ({ title, description, site_id, duty_schedule_id, latitude, longitude }) => {
    const response = await api.post('/requests/', {
      title,
      description,
      site: site_id || null,
      schedule: duty_schedule_id || null,
      latitude,
      longitude,
    });
    return response.data;
  },

  getMyRequests: async (params = {}) => {
    const response = await api.get('/requests/', { params });
    return response.data;
  },
};
