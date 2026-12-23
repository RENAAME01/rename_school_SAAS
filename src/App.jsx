import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AcademicProvider } from './context/AcademicContext';
import { SchoolDataProvider } from './context/SchoolDataContext';
import ProtectedRoute from './routes/ProtectedRoute';
import { ROLE_HOME_ROUTE } from './lib/demoData';

import LoginPage from './pages/auth/LoginPage';
import SuperAdminDashboard from './pages/super-admin/SuperAdminDashboard';
import SchoolAdminDashboard from './pages/school-admin/SchoolAdminDashboard';
import AcademicSetupPage from './pages/school-admin/AcademicSetupPage';
import StudentsPage from './pages/school-admin/StudentsPage';
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import AttendancePage from './pages/teacher/AttendancePage';
import StudentDashboard from './pages/student/StudentDashboard';
import ParentDashboard from './pages/parent/ParentDashboard';
import ModulePlaceholderPage from './pages/shared/ModulePlaceholderPage';

function HomeRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={ROLE_HOME_ROUTE[user.role] || '/login'} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <AcademicProvider>
        <SchoolDataProvider>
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
                <ModulePlaceholderPage
                  title="School Onboarding & Approvals"
                  phase="Phase 2 — School Management"
                  description="Approve new school registrations, configure school profiles, and assign initial school admins."
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/super-admin/subscriptions"
            element={
              <ProtectedRoute allowedRoles={['super_admin']}>
                <ModulePlaceholderPage
                  title="Subscription Plans & Expiry"
                  phase="Phase 5 — Finance & Reports"
                  description="Track Basic, Standard, Premium, and Enterprise plans with student caps and renewal dates."
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/super-admin/audit-logs"
            element={
              <ProtectedRoute allowedRoles={['super_admin']}>
                <ModulePlaceholderPage
                  title="Platform Audit Logs"
                  phase="Phase 7 — Production Launch"
                  description="View chronological security and admin activity trails across the platform."
                />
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
                <ModulePlaceholderPage
                  title="Teacher Management"
                  phase="Phase 2 — School Management"
                  description="Add teachers and map them to classes, sections, and subjects."
                />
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
            path="/school-admin/fees"
            element={
              <ProtectedRoute allowedRoles={['school_admin']}>
                <ModulePlaceholderPage
                  title="Fee Management & Receipts"
                  phase="Phase 5 — Finance & Reports"
                  description="Create student fee records, log payments, and generate downloadable fee receipts."
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/school-admin/reports"
            element={
              <ProtectedRoute allowedRoles={['school_admin']}>
                <ModulePlaceholderPage
                  title="School Reports & Analytics"
                  phase="Phase 5 — Finance & Reports"
                  description="Export attendance registers, exam report cards, and fee collection summaries."
                />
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
                <ModulePlaceholderPage
                  title="Exam Marks Entry"
                  phase="Phase 3 — Academic Management"
                  description="Enter subject-wise exam marks and auto-calculate grades for report cards."
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/teacher/assignments"
            element={
              <ProtectedRoute allowedRoles={['teacher']}>
                <ModulePlaceholderPage
                  title="Homework & Assignments"
                  phase="Phase 3 — Academic Management"
                  description="Publish class homework with due dates and review student submissions."
                />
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
                <ModulePlaceholderPage
                  title="Exam Results & Report Cards"
                  phase="Phase 4 — Parent & Student Portal"
                  description="View term-wise subject marks, grades, and downloadable report cards."
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/timetable"
            element={
              <ProtectedRoute allowedRoles={['student']}>
                <ModulePlaceholderPage
                  title="Weekly Class Timetable"
                  phase="Phase 3 — Academic Management"
                  description="Check daily periods, rooms, and assigned subject teachers."
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/homework"
            element={
              <ProtectedRoute allowedRoles={['student']}>
                <ModulePlaceholderPage
                  title="Homework & Submissions"
                  phase="Phase 4 — Parent & Student Portal"
                  description="View upcoming assignments and submit completed homework online."
                />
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
                <ModulePlaceholderPage
                  title="Child Attendance History"
                  phase="Phase 4 — Parent & Student Portal"
                  description="Monitor monthly attendance logs for each linked child."
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/parent/results"
            element={
              <ProtectedRoute allowedRoles={['parent']}>
                <ModulePlaceholderPage
                  title="Child Report Cards"
                  phase="Phase 4 — Parent & Student Portal"
                  description="Access exam scores and academic progress trends for linked children."
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/parent/fees"
            element={
              <ProtectedRoute allowedRoles={['parent']}>
                <ModulePlaceholderPage
                  title="Fee Dues & Payment History"
                  phase="Phase 5 — Finance & Reports"
                  description="Check pending fee installments and download payment receipts."
                />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </SchoolDataProvider>
      </AcademicProvider>
    </AuthProvider>
  );
}
