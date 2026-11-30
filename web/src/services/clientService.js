import api from './api';

export const clientService = {
  getClients: async (params = {}) => {
    const response = await api.get('/clients/', { params });
    return response.data;
  },

  getClientById: async (id) => {
    const response = await api.get(`/clients/${id}/`);
    return response.data;
  },

  createClient: async (clientData) => {
    const response = await api.post('/clients/', clientData);
    return response.data;
  },

  updateClient: async (id, clientData) => {
    const response = await api.patch(`/clients/${id}/`, clientData);
    return response.data;
  },

  deactivateClient: async (id) => {
    const response = await api.post(`/clients/${id}/deactivate/`);
    return response.data;
  },

  // For Client portal to view client's own sites and assigned guards (role-scoped on backend)
  getMySites: async () => {
    const response = await api.get('/sites/');
    return response.data;
  },

  getMyGuards: async () => {
    const response = await api.get('/guards/');
    return response.data;
  },
};
