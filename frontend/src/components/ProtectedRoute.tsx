import { Navigate } from 'react-router-dom';
import type { ReactNode } from 'react';

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: string[];
}

function getDashboardForRole(role: string | null): string {
  if (role === 'lecturer') return '/lecturer/dashboard';
  if (role === 'coordinator') return '/coordinator/dashboard';
  return '/student/dashboard';
}

function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const token = localStorage.getItem('access_token');
  const role = localStorage.getItem('user_role');

  if (!token) {
    return <Navigate to="/" replace />;
  }

  if (allowedRoles && role && !allowedRoles.includes(role)) {
    return <Navigate to={getDashboardForRole(role)} replace />;
  }

  return <>{children}</>;
}

export default ProtectedRoute;
