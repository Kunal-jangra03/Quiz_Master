import axiosClient from './axiosClient';

export const testApi = {
  getTests: (params) => axiosClient.get('/tests', { params }),
  getTestById: (id) => axiosClient.get(`/tests/${id}`),
  createTest: (data) => axiosClient.post('/tests', data),
  updateTest: (id, data) => axiosClient.put(`/tests/${id}`, data),
  deleteTest: (id) => axiosClient.delete(`/tests/${id}`),
  publishTest: (id) => axiosClient.patch(`/tests/${id}/publish`),
  unpublishTest: (id) => axiosClient.patch(`/tests/${id}/unpublish`),
  getTestAttempts: (id) => axiosClient.get(`/tests/${id}/attempts`),
  getExportCsvUrl: (id) => {
    const base = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    return `${base}/tests/${id}/export.csv`;
  },
};
