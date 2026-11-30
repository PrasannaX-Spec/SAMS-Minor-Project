import api from './api';

export const emergencyService = {
  /**
   * Unified Emergency Alert service (combining Panic & SOS).
   */
  getAlerts: async (params = {}) => {
    // params: { status, site, guard, date_from, date_to }
    const response = await api.get('/emergency-alerts/', { params });
    return response.data;
  },

  getAlertById: async (id) => {
    const response = await api.get(`/emergency-alerts/${id}/`);
    return response.data;
  },

  /**
   * Admin response to an emergency alert
   * @param {number} id
   * @param {Object} data { admin_response, status: 'ACKNOWLEDGED' | 'RESOLVED' }
   */
  respondToAlert: async (id, data) => {
    const response = await api.post(`/emergency-alerts/${id}/respond/`, data);
    return response.data;
  },
};
