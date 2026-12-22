import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Loader } from './ui/Misc';

export const homeFor = (user) => (user.role === 'admin' ? '/admin' : '/student');

// Guards pages in the browser. The real security is enforced again by the API on every request.
export default function ProtectedRoute({ children, role, guestOnly }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center' }}><Loader label="Loading Basera…" /></div>;
  if (guestOnly) return user ? <Navigate to={location.state?.from || homeFor(user)} replace /> : children;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (role && user.role !== role) return <Navigate to={homeFor(user)} replace />;
  return children;
}
