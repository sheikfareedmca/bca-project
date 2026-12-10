import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Spinner } from '../components/Loader.jsx';

const loginPathFor = (roles = []) => {
  if (roles.length === 1 && roles[0] === 'superadmin') return '/superadmin/login';
  if (roles.length === 1 && roles[0] === 'admin') return '/admin/login';
  if (roles.includes('admin') || roles.includes('superadmin')) return '/admin/login';
  return '/login';
};

export default function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="d-flex align-items-center justify-content-center" style={{ minHeight: '70vh' }}>
        <Spinner label="Verifying session" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to={loginPathFor(roles)} state={{ from: location.pathname }} replace />;
  }

  if (roles && roles.length && !roles.includes(user.role)) {
    const home = user.role === 'superadmin' ? '/superadmin' : user.role === 'admin' ? '/admin' : '/user';
    return <Navigate to={home} replace />;
  }

  return children;
}
