import api from './api';

export const siteService = {
  getSites: async (params = {}) => {
    const response = await api.get('/sites/', { params });
    return response.data;
  },

  getSiteById: async (id) => {
    const response = await api.get(`/sites/${id}/`);
    return response.data;
  },

  createSite: async (siteData) => {
    // siteData: { client, name, address, latitude, longitude, geofence_radius }
    const response = await api.post('/sites/', siteData);
    return response.data;
  },

  updateSite: async (id, siteData) => {
    const response = await api.patch(`/sites/${id}/`, siteData);
    return response.data;
  },

  deactivateSite: async (id) => {
    const response = await api.post(`/sites/${id}/deactivate/`);
    return response.data;
  },
};
