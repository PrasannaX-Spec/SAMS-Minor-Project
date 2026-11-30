import api from './api';

export const notificationService = {
  getNotifications: async (params = {}) => {
    // params: { is_read, notification_type }
    const response = await api.get('/notifications/', { params });
    return response.data;
  },

  markAsRead: async (id) => {
    const response = await api.patch(`/notifications/${id}/read/`);
    return response.data;
  },

  markAllAsRead: async () => {
    const response = await api.post('/notifications/mark-all-read/');
    return response.data;
  },
};
