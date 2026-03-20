import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';

// ── Auth Pages ────────────────────────────────────────────────────────────────
import Login from './pages/auth/Login';

// ── Dashboard Pages ───────────────────────────────────────────────────────────
import MunicipalityDashboard from './pages/dashboard/MunicipalityDashboard';
import SchoolDashboard from './pages/dashboard/SchoolDashboard';
import WardDashboard from './pages/dashboard/WardDashboard';
import SmcDashboard from './pages/dashboard/SmcDashboard';
import TeacherDashboard from './pages/dashboard/TeacherDashboard';
import ParentDashboard from './pages/dashboard/ParentDashboard';

// ── Admin Pages ───────────────────────────────────────────────────────────────
import ManageUsers from './pages/users/ManageUsers';
import ManageStudents from './pages/students/ManageStudents';
import ManageClasses from './pages/classes/ManageClasses';
import HolidayManagement from './pages/admin/HolidayManagement';
import LeaveManagement from './pages/admin/LeaveManagement';

// ── Attendance Pages ──────────────────────────────────────────────────────────
import MarkAttendance from './pages/attendance/MarkAttendance';

const App = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster position="top-right" />
        <Routes>

          {/* ── PUBLIC ROUTES ────────────────────────────────────────────────────────── */}
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Navigate to="/login" replace />} />

          {/* ── MUNICIPALITY ADMIN ROUTES ────────────────────────────────────────────── */}
          <Route 
            path="/municipality/dashboard" 
            element={
              <ProtectedRoute allowedRoles={['municipality_admin']}>
                <MunicipalityDashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/municipality/users" 
            element={
              <ProtectedRoute allowedRoles={['municipality_admin']}>
                <ManageUsers />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/municipality/holidays" 
            element={
              <ProtectedRoute allowedRoles={['municipality_admin']}>
                <HolidayManagement />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/municipality/leaves" 
            element={
              <ProtectedRoute allowedRoles={['municipality_admin']}>
                <LeaveManagement />
              </ProtectedRoute>
            } 
          />

          {/* ── WARD CHAIRPERSON ROUTES ──────────────────────────────────────────────── */}
          <Route 
            path="/ward/dashboard" 
            element={
              <ProtectedRoute allowedRoles={['ward_chairperson']}>
                <WardDashboard />
              </ProtectedRoute>
            } 
          />

          {/* ── SCHOOL ADMIN ROUTES ──────────────────────────────────────────────────── */}
          <Route 
            path="/school/dashboard" 
            element={
              <ProtectedRoute allowedRoles={['school_admin']}>
                <SchoolDashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/school/users" 
            element={
              <ProtectedRoute allowedRoles={['school_admin']}>
                <ManageUsers />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/school/students" 
            element={
              <ProtectedRoute allowedRoles={['school_admin']}>
                <ManageStudents />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/school/classes" 
            element={
              <ProtectedRoute allowedRoles={['school_admin']}>
                <ManageClasses />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/school/holidays" 
            element={
              <ProtectedRoute allowedRoles={['school_admin']}>
                <HolidayManagement />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/school/leaves" 
            element={
              <ProtectedRoute allowedRoles={['school_admin', 'class_teacher']}>
                <LeaveManagement />
              </ProtectedRoute>
            } 
          />

          {/* ── SMC MEMBER ROUTES ────────────────────────────────────────────────────── */}
          <Route 
            path="/smc/dashboard" 
            element={
              <ProtectedRoute allowedRoles={['smc_member']}>
                <SmcDashboard />
              </ProtectedRoute>
            } 
          />

          {/* ── CLASS TEACHER ROUTES ─────────────────────────────────────────────────── */}
          <Route 
            path="/teacher/dashboard" 
            element={
              <ProtectedRoute allowedRoles={['class_teacher']}>
                <TeacherDashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/teacher/attendance" 
            element={
              <ProtectedRoute allowedRoles={['class_teacher']}>
                <MarkAttendance />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/teacher/leaves" 
            element={
              <ProtectedRoute allowedRoles={['class_teacher']}>
                <LeaveManagement />
              </ProtectedRoute>
            } 
          />

          {/* ── PARENT ROUTES ────────────────────────────────────────────────────────── */}
          <Route 
            path="/parent/dashboard" 
            element={
              <ProtectedRoute allowedRoles={['parent']}>
                <ParentDashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/parent/requests" 
            element={
              <ProtectedRoute allowedRoles={['parent']}>
                <LeaveManagement />
              </ProtectedRoute>
            } 
          />

          {/* ── ERROR ROUTES ─────────────────────────────────────────────────────────── */}
          <Route 
            path="/unauthorized" 
            element={
              <div className="flex items-center justify-center min-h-screen bg-gray-100">
                <div className="text-center">
                  <h1 className="text-6xl font-bold text-red-500">403</h1>
                  <p className="text-gray-600 mt-4 text-lg">Access Denied</p>
                  <p className="text-gray-500 mt-2">You are not authorized to view this page.</p>
                </div>
              </div>
            } 
          />
          <Route 
            path="*" 
            element={
              <div className="flex items-center justify-center min-h-screen bg-gray-100">
                <div className="text-center">
                  <h1 className="text-6xl font-bold text-gray-400">404</h1>
                  <p className="text-gray-600 mt-4 text-lg">Page Not Found</p>
                  <p className="text-gray-500 mt-2">The page you're looking for doesn't exist.</p>
                </div>
              </div>
            } 
          />

        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;