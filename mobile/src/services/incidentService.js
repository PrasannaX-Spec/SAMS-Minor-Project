import api from './api';

export const incidentService = {
  submitIncident: async ({ title, description, site_id, duty_schedule_id, latitude, longitude }) => {
    const response = await api.post('/incidents/', {
      title,
      description,
      site: site_id || null,
      schedule: duty_schedule_id || null,
      latitude,
      longitude,
    });
    return response.data;
  },

  getMyIncidents: async (params = {}) => {
    const response = await api.get('/incidents/', { params });
    return response.data;
  },
};
