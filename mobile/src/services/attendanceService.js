import api from './api';

export const attendanceService = {
  /**
   * Check in for an assigned duty with validated GPS coordinates.
   * @param {Object} data { duty_schedule_id, latitude, longitude }
   */
  checkIn: async ({ duty_schedule_id, latitude, longitude }) => {
    const response = await api.post('/attendance/check-in/', {
      schedule_id: duty_schedule_id,
      latitude,
      longitude,
    });
    return response.data;
  },

  /**
   * Check out from current duty with validated GPS coordinates.
   * @param {Object} data { duty_schedule_id, attendance_id, latitude, longitude }
   */
  checkOut: async ({ duty_schedule_id, attendance_id, latitude, longitude }) => {
    const response = await api.post('/attendance/check-out/', {
      schedule_id: duty_schedule_id,
      attendance_id,
      latitude,
      longitude,
    });
    return response.data;
  },

  /**
   * Get guard's own attendance history
   */
  getMyHistory: async (params = {}) => {
    const response = await api.get('/attendance/', { params });
    return response.data;
  },

  /**
   * Get active attendance record for today (if any)
   */
  getActiveAttendance: async () => {
    const response = await api.get('/attendance/active/');
    return response.data;
  },
};
