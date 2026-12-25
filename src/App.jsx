import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AcademicProvider } from './context/AcademicContext';
import { SchoolDataProvider } from './context/SchoolDataContext';
import { OperationsProvider } from './context/OperationsContext';
import { BackupProvider } from './context/BackupContext';
import ProtectedRoute from './routes/ProtectedRoute';
import { ROLE_HOME_ROUTE } from './lib/demoData';

import LoginPage from './pages/auth/LoginPage';
import SuperAdminDashboard from './pages/super-admin/SuperAdminDashboard';
import {
  AuditLogsPage,
  SchoolsOnboardingPage,
  SubscriptionsPage,
} from './pages/super-admin/SuperAdminPages';

import SchoolAdminDashboard from './pages/school-admin/SchoolAdminDashboard';
import AcademicSetupPage from './pages/school-admin/AcademicSetupPage';
import StudentsPage from './pages/school-admin/StudentsPage';
import TeachersPage from './pages/school-admin/TeachersPage';
import TimetablePage from './pages/school-admin/TimetablePage';
import ParentsNoticesPage from './pages/school-admin/ParentsNoticesPage';
import FeesPage from './pages/school-admin/FeesPage';
import ReportsPage from './pages/school-admin/ReportsPage';

import TeacherDashboard from './pages/teacher/TeacherDashboard';
import AttendancePage from './pages/teacher/AttendancePage';
import MarksEntryPage from './pages/teacher/MarksEntryPage';
import AssignmentsPage from './pages/teacher/AssignmentsPage';

import StudentDashboard from './pages/student/StudentDashboard';
import StudentResultsPage from './pages/student/StudentResultsPage';
import StudentTimetablePage from './pages/student/StudentTimetablePage';
import StudentHomeworkPage from './pages/student/StudentHomeworkPage';

import ParentDashboard from './pages/parent/ParentDashboard';
import {
  ParentAttendancePage,
  ParentFeesPage,
  ParentResultsPage,
} from './pages/parent/ParentPortalPages';

function HomeRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={ROLE_HOME_ROUTE[user.role] || '/login'} replace />;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AcademicProvider>
          <SchoolDataProvider>
            <OperationsProvider>
              <BackupProvider>
              <BrowserRouter>
                <Routes>
                  <Route path="/" element={<HomeRedirect />} />
                  <Route path="/login" element={<LoginPage />} />

                {/* Super Admin Routes */}
                <Route
                  path="/super-admin"
                  element={
                    <ProtectedRoute allowedRoles={['super_admin']}>
                      <SuperAdminDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/super-admin/schools"
                  element={
                    <ProtectedRoute allowedRoles={['super_admin']}>
                      <SchoolsOnboardingPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/super-admin/subscriptions"
                  element={
                    <ProtectedRoute allowedRoles={['super_admin']}>
                      <SubscriptionsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/super-admin/audit-logs"
                  element={
                    <ProtectedRoute allowedRoles={['super_admin']}>
                      <AuditLogsPage />
                    </ProtectedRoute>
                  }
                />

                {/* School Admin Routes */}
                <Route
                  path="/school-admin"
                  element={
                    <ProtectedRoute allowedRoles={['school_admin']}>
                      <SchoolAdminDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/school-admin/classes"
                  element={
                    <ProtectedRoute allowedRoles={['school_admin']}>
                      <AcademicSetupPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/school-admin/students"
                  element={
                    <ProtectedRoute allowedRoles={['school_admin']}>
                      <StudentsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/school-admin/attendance"
                  element={
                    <ProtectedRoute allowedRoles={['school_admin']}>
                      <AttendancePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/school-admin/teachers"
                  element={
                    <ProtectedRoute allowedRoles={['school_admin']}>
                      <TeachersPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/school-admin/timetable"
                  element={
                    <ProtectedRoute allowedRoles={['school_admin']}>
                      <TimetablePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/school-admin/exams"
                  element={
                    <ProtectedRoute allowedRoles={['school_admin']}>
                      <MarksEntryPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/school-admin/parents"
                  element={
                    <ProtectedRoute allowedRoles={['school_admin']}>
                      <ParentsNoticesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/school-admin/fees"
                  element={
                    <ProtectedRoute allowedRoles={['school_admin']}>
                      <FeesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/school-admin/reports"
                  element={
                    <ProtectedRoute allowedRoles={['school_admin']}>
                      <ReportsPage />
                    </ProtectedRoute>
                  }
                />

                {/* Teacher Routes */}
                <Route
                  path="/teacher"
                  element={
                    <ProtectedRoute allowedRoles={['teacher']}>
                      <TeacherDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/teacher/attendance"
                  element={
                    <ProtectedRoute allowedRoles={['teacher']}>
                      <AttendancePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/teacher/marks"
                  element={
                    <ProtectedRoute allowedRoles={['teacher']}>
                      <MarksEntryPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/teacher/assignments"
                  element={
                    <ProtectedRoute allowedRoles={['teacher']}>
                      <AssignmentsPage />
                    </ProtectedRoute>
                  }
                />

                {/* Student Routes */}
                <Route
                  path="/student"
                  element={
                    <ProtectedRoute allowedRoles={['student']}>
                      <StudentDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/student/results"
                  element={
                    <ProtectedRoute allowedRoles={['student']}>
                      <StudentResultsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/student/timetable"
                  element={
                    <ProtectedRoute allowedRoles={['student']}>
                      <StudentTimetablePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/student/homework"
                  element={
                    <ProtectedRoute allowedRoles={['student']}>
                      <StudentHomeworkPage />
                    </ProtectedRoute>
                  }
                />

                {/* Parent Routes */}
                <Route
                  path="/parent"
                  element={
                    <ProtectedRoute allowedRoles={['parent']}>
                      <ParentDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/parent/attendance"
                  element={
                    <ProtectedRoute allowedRoles={['parent']}>
                      <ParentAttendancePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/parent/results"
                  element={
                    <ProtectedRoute allowedRoles={['parent']}>
                      <ParentResultsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/parent/fees"
                  element={
                    <ProtectedRoute allowedRoles={['parent']}>
                      <ParentFeesPage />
                    </ProtectedRoute>
                  }
                />

                <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </BrowserRouter>
              </BackupProvider>
            </OperationsProvider>
          </SchoolDataProvider>
        </AcademicProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
