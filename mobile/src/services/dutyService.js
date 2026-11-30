import api from './api';

export const dutyService = {
  /**
   * Get guard's assigned duties
   */
  getMyDuties: async (params = {}) => {
    // Backend filters to logged-in guard automatically or via params
    const response = await api.get('/scheduling/', { params });
    return response.data;
  },

  getDutyById: async (id) => {
    const response = await api.get(`/scheduling/${id}/`);
    return response.data;
  },
};
