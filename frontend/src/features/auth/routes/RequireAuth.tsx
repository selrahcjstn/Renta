import { Navigate, Outlet, useLocation } from 'react-router';
import { paths } from '../../../shared/routing/paths';
import { PageLoader } from '../../../shared/ui/PageLoader';
import { useAuth } from '../context/useAuth';
import type { FromState } from './redirect';

/**
 * Wraps pages that need a signed-in user (requests, messages, rentals, profile). Browsing stays
 * public (PRD business rule 2). Remembers the requested page for after sign-in.
 */
export function RequireAuth() {
  const auth = useAuth();
  const location = useLocation();
  if (auth.status === 'restoring') return <PageLoader />;
  if (auth.status === 'unauthenticated') {
    // Just signed out here on purpose: go home. Any other protected visit asks to sign in.
    if (auth.signedOutFrom === location.pathname) return <Navigate to={paths.home} replace />;
    const state: FromState = { from: location.pathname + location.search + location.hash };
    return <Navigate to={paths.signIn} replace state={state} />;
  }
  return <Outlet />;
}
