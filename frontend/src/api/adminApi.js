import axiosClient from './axiosClient';

export const adminApi = {
  getUsers: (params) => axiosClient.get('/admin/users', { params }),
  updateUserRole: (userId, role) => axiosClient.patch(`/admin/users/${userId}/role`, { role }),
  getAdminStats: () => axiosClient.get('/admin/stats'),
};
