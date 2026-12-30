import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import LoadingSpinner from '../common/LoadingSpinner.jsx';

export function getHomeRouteForRole(role) {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'worker') return '/worker/dashboard';
  return '/customer/dashboard';
}

export default function ProtectedRoute({ allowedRoles = [], loginPath = '/customer/login', children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner fullScreen />;
  }

  if (!user) {
    return <Navigate to={loginPath} replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <Navigate to={getHomeRouteForRole(user.role)} replace />;
  }

  return children;
}

export function AdminProtectedRoute({ children }) {
  return <ProtectedRoute allowedRoles={['admin']} loginPath="/admin/login">{children}</ProtectedRoute>;
}

export function WorkerProtectedRoute({ children }) {
  return <ProtectedRoute allowedRoles={['worker']} loginPath="/worker/login">{children}</ProtectedRoute>;
}

export function CustomerProtectedRoute({ children }) {
  return <ProtectedRoute allowedRoles={['customer']} loginPath="/customer/login">{children}</ProtectedRoute>;
}

export function getLoginRouteForRole(role) {
  if (role === 'admin') return '/admin/login';
  if (role === 'worker') return '/worker/login';
  return '/customer/login';
}
