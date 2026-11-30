import api from './api';

export const emergencyService = {
  /**
   * Submit one combined Emergency Alert (replacing separate Panic/SOS)
   * @param {Object} data { duty_schedule_id, site_id, latitude, longitude, description }
   */
  triggerEmergencyAlert: async ({ duty_schedule_id, site_id, latitude, longitude, description }) => {
    const response = await api.post('/emergency-alerts/', {
      schedule: duty_schedule_id || null,
      site: site_id || null,
      latitude: latitude || null,
      longitude: longitude || null,
      description: description || 'EMERGENCY DISTRESS TRIGGERED BY GUARD',
    });
    return response.data;
  },

  /**
   * Get guard's submitted emergency alerts
   */
  getMyAlerts: async (params = {}) => {
    const response = await api.get('/emergency-alerts/', { params });
    return response.data;
  },
};
