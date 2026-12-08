import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Guards routes based on authentication token and optional role.
 * Note: Client-side route guards improve UX only; the Express backend
 * must still enforce JWT verification and role authorization on every API route.
 */
export default function ProtectedRoute({ children, requiredRole }) {
  const { token, role } = useAuth();

  if (!token) {
    return <Navigate to="/" replace />;
  }

  if (requiredRole && role !== requiredRole) {
    return <Navigate to="/my-parcels" replace />;
  }

  return children;
}
