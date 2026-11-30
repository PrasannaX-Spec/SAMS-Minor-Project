import api from './api';

export const scheduleService = {
  getSchedules: async (params = {}) => {
    // params: { guard, site, client, duty_date, status, start_date, end_date }
    const response = await api.get('/scheduling/', { params });
    return response.data;
  },

  getScheduleById: async (id) => {
    const response = await api.get(`/scheduling/${id}/`);
    return response.data;
  },

  createSchedule: async (scheduleData) => {
    // scheduleData: { guard, client, site, duty_date, scheduled_start_time, scheduled_end_time }
    const response = await api.post('/scheduling/', scheduleData);
    return response.data;
  },

  updateSchedule: async (id, scheduleData) => {
    const response = await api.patch(`/scheduling/${id}/`, scheduleData);
    return response.data;
  },

  cancelSchedule: async (id) => {
    const response = await api.post(`/scheduling/${id}/cancel/`);
    return response.data;
  },
};
