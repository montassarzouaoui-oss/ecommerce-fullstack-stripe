import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Loading } from './Status';

/**
 * Protects the routes nested inside it. This only guides the visitor:
 * the real protection is the API checking the token.
 */
export default function RequireAuth() {
  const { status, user } = useAuth();
  const { pathname } = useLocation();

  if (status === 'loading') return <Loading />;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(pathname)}`} replace />;

  return <Outlet />;
}
