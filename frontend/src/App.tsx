import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './components/Home';
import Login from './components/Login';
import ProtectedRoute from './components/ProtectedRoute';
import StudentDashboard from './components/StudentDashboard';
import Logbook from './components/Logbook';
import Announcements from './components/Announcements';
import Reports from './components/Reports';
import LecturerDashboard from './components/LecturerDashboard';
import StudentDetail from './components/StudentDetail';
import CoordinatorDashboard from './components/CoordinatorDashboard';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route path="/dev-menu" element={<Home />} />

        <Route
          path="/student/dashboard"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <StudentDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/logbook"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <Logbook />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/announcements"
          element={
            <ProtectedRoute allowedRoles={['student', 'lecturer', 'coordinator']}>
              <Announcements />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/reports"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <Reports />
            </ProtectedRoute>
          }
        />

        <Route
          path="/lecturer/dashboard"
          element={
            <ProtectedRoute allowedRoles={['lecturer', 'coordinator']}>
              <LecturerDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/lecturer/student/:studentId"
          element={
            <ProtectedRoute allowedRoles={['lecturer', 'coordinator']}>
              <StudentDetail />
            </ProtectedRoute>
          }
        />

        <Route
          path="/coordinator/dashboard"
          element={
            <ProtectedRoute allowedRoles={['coordinator']}>
              <CoordinatorDashboard />
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
