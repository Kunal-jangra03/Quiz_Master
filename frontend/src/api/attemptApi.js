import axiosClient from './axiosClient';

export const attemptApi = {
  startTest: (testId) => axiosClient.post(`/tests/${testId}/start`),
  getActiveAttempt: (testId) => axiosClient.get(`/attempts/active/${testId}`),
  saveAnswers: (attemptId, answers) => axiosClient.put(`/attempts/${attemptId}/answers`, { answers }),
  logIntegrity: (attemptId, reason, answers) => axiosClient.post(`/attempts/${attemptId}/integrity`, { reason, answers }),
  submitTest: (attemptId, payload) => axiosClient.post(`/attempts/${attemptId}/submit`, payload || {}),
  getAttemptResult: (attemptId) => axiosClient.get(`/attempts/${attemptId}/result`),
  getScorecardDownloadUrl: (attemptId) => {
    const base = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    return `${base}/attempts/${attemptId}/scorecard.pdf`;
  },
};
