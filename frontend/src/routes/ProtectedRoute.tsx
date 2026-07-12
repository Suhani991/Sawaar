import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import type { UserRole } from '@/types/auth.types';
import { ROUTES } from '@constants/routes.constants';

interface ProtectedRouteProps {
  children: ReactNode;
  roles?: UserRole[];
}

/**
 * Route guard per docs/ARCHITECTURE.md § 11.1. Redirects to /login (preserving
 * the attempted location) when unauthenticated, or to home when the user's
 * role isn't in the allowed list — role-gating mirrors the backend's
 * roleGuard/permissionGuard but is purely a UX convenience here; the API is
 * the real enforcement boundary.
 */
export function ProtectedRoute({ children, roles }: ProtectedRouteProps) {
  const { user, isLoading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-ivory-400">Loading…</div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to={ROUTES.LOGIN} state={{ from: location }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to={ROUTES.HOME} replace />;
  }

  return <>{children}</>;
}
