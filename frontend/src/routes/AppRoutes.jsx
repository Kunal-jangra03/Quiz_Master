import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

// Layouts
import MainLayout from '../layouts/MainLayout';
import DashboardLayout from '../layouts/DashboardLayout';
import ProtectedRoute from './ProtectedRoute';

// Public Pages
import LandingPage from '../pages/public/LandingPage';
import LoginPage from '../pages/public/LoginPage';
import RegisterPage from '../pages/public/RegisterPage';
import AboutPage from '../pages/public/AboutPage';
import ContactPage from '../pages/public/ContactPage';

// Student Pages
import StudentDashboard from '../pages/student/StudentDashboard';
import TestInstructionsPage from '../pages/student/TestInstructionsPage';
import TestTakingPage from '../pages/student/TestTakingPage';
import ResultsPage from '../pages/student/ResultsPage';
import LeaderboardPage from '../pages/student/LeaderboardPage';
import ProfilePage from '../pages/student/ProfilePage';

// Instructor Pages
import InstructorDashboard from '../pages/instructor/InstructorDashboard';
import QuestionBankPage from '../pages/instructor/QuestionBankPage';
import CSVImportPage from '../pages/instructor/CSVImportPage';
import TestManagementPage from '../pages/instructor/TestManagementPage';
import CreateEditTestPage from '../pages/instructor/CreateEditTestPage';
import TestAttemptsPage from '../pages/instructor/TestAttemptsPage';

// Admin Pages
import AdminDashboard from '../pages/admin/AdminDashboard';
import UserManagementPage from '../pages/admin/UserManagementPage';

const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Pages wrapped in MainLayout */}
      <Route element={<MainLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      {/* Fullscreen Exam Taking Mode (No Sidebar or Topbar) */}
      <Route
        path="/student/test/:id/take"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <TestTakingPage />
          </ProtectedRoute>
        }
      />

      {/* Student Protected Routes wrapped in DashboardLayout */}
      <Route
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/student" element={<StudentDashboard />} />
        <Route path="/student/test/:id/instructions" element={<TestInstructionsPage />} />
        <Route path="/student/test/:id/leaderboard" element={<LeaderboardPage />} />
        <Route path="/student/result/:id" element={<ResultsPage />} />
        <Route path="/student/profile" element={<ProfilePage />} />
      </Route>

      {/* Instructor Protected Routes wrapped in DashboardLayout */}
      <Route
        element={
          <ProtectedRoute allowedRoles={['instructor', 'admin']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/instructor" element={<InstructorDashboard />} />
        <Route path="/instructor/questions" element={<QuestionBankPage />} />
        <Route path="/instructor/import" element={<CSVImportPage />} />
        <Route path="/instructor/tests" element={<TestManagementPage />} />
        <Route path="/instructor/tests/new" element={<CreateEditTestPage />} />
        <Route path="/instructor/tests/:id/edit" element={<CreateEditTestPage />} />
        <Route path="/instructor/tests/:id/attempts" element={<TestAttemptsPage />} />
      </Route>

      {/* Admin Protected Routes wrapped in DashboardLayout */}
      <Route
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/users" element={<UserManagementPage />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRoutes;
