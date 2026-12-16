import axiosClient from './axiosClient';

export const questionApi = {
  getQuestions: (params) => axiosClient.get('/questions', { params }),
  getQuestionById: (id) => axiosClient.get(`/questions/${id}`),
  createQuestion: (data) => axiosClient.post('/questions', data),
  updateQuestion: (id, data) => axiosClient.put(`/questions/${id}`, data),
  deleteQuestion: (id) => axiosClient.delete(`/questions/${id}`),
  importQuestions: (formData, preview = false) =>
    axiosClient.post(`/questions/import?preview=${preview}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  getSampleCsvUrl: () => {
    const base = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    return `${base}/questions/sample-csv`;
  },
};
