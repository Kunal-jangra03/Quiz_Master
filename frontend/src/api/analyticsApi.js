import axiosClient from './axiosClient';

export const analyticsApi = {
  getStudentAnalytics: () => axiosClient.get('/analytics/student'),
  getInstructorAnalytics: () => axiosClient.get('/analytics/instructor'),
  getTestLeaderboard: (testId) => axiosClient.get(`/tests/${testId}/leaderboard`),
};
