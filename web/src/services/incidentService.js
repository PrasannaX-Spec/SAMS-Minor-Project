import api from './api';

export const incidentService = {
  getIncidents: async (params = {}) => {
    // params: { status, site, guard, date }
    const response = await api.get('/incidents/', { params });
    return response.data;
  },

  getIncidentById: async (id) => {
    const response = await api.get(`/incidents/${id}/`);
    return response.data;
  },

  /**
   * Admin response to an incident
   * @param {number} id
   * @param {Object} data { admin_response, status: 'RESPONDED' | 'RESOLVED' }
   */
  respondToIncident: async (id, data) => {
    const response = await api.post(`/incidents/${id}/respond/`, data);
    return response.data;
  },
};
