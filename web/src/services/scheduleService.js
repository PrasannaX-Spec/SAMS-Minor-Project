import api from './api';

export const scheduleService = {
  getSchedules: async (params = {}) => {
    // params: { guard, site, client, duty_date, status, date_from, date_to }
    const response = await api.get('/schedules/', { params });
    return response.data;
  },

  getScheduleById: async (id) => {
    const response = await api.get(`/schedules/${id}/`);
    return response.data;
  },

  createSchedule: async (scheduleData) => {
    // scheduleData: { guard, client, site, duty_date, start_time, end_time }
    const response = await api.post('/schedules/', scheduleData);
    return response.data;
  },

  updateSchedule: async (id, scheduleData) => {
    const response = await api.patch(`/schedules/${id}/`, scheduleData);
    return response.data;
  },

  cancelSchedule: async (id) => {
    const response = await api.post(`/schedules/${id}/cancel/`);
    return response.data;
  },
};
