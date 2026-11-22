import { Navigate, Outlet, useLocation } from 'react-router';
import { PageLoader } from '../../../shared/ui/PageLoader';
import { useAuth } from '../context/useAuth';
import { redirectTarget } from './redirect';

/**
 * For the sign-in and sign-up pages. Once signed in, the user is sent on to the page they asked
 * for. This is the one place that redirects after sign-in, so the forms never navigate themselves.
 */
export function GuestOnly() {
  const auth = useAuth();
  const location = useLocation();
  if (auth.status === 'restoring') return <PageLoader />;
  if (auth.status === 'authenticated') return <Navigate to={redirectTarget(location.state)} replace />;
  return <Outlet />;
}
