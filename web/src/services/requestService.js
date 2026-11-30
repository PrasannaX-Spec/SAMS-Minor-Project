import api from './api';

export const requestService = {
  getRequests: async (params = {}) => {
    // params: { status, site, guard, date }
    const response = await api.get('/requests/', { params });
    return response.data;
  },

  getRequestById: async (id) => {
    const response = await api.get(`/requests/${id}/`);
    return response.data;
  },

  /**
   * Admin response to a request
   * @param {number} id
   * @param {Object} data { admin_response, status: 'RESPONDED' | 'RESOLVED' }
   */
  respondToRequest: async (id, data) => {
    const response = await api.post(`/requests/${id}/respond/`, data);
    return response.data;
  },
};
