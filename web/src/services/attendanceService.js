import api from './api';

export const attendanceService = {
  /**
   * View all attendance records.
   * Admin is strictly read-only for attendance.
   * Filters: guard, site, date, status
   */
  getAttendance: async (params = {}) => {
    // params: { guard, site, date, status }
    const response = await api.get('/attendance/', { params });
    return response.data;
  },

  getAttendanceById: async (id) => {
    const response = await api.get(`/attendance/${id}/`);
    return response.data;
  },

  getAttendanceSummary: async (params = {}) => {
    const response = await api.get('/attendance/summary/', { params });
    return response.data;
  },
};
