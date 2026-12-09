import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Permission, UserRole } from '../data/types';
import { UnauthorizedPage } from '../pages/auth/UnauthorizedPage';
import { useProcurement } from '../services/ProcurementContext';

interface ProtectedRoleRouteProps {
  role: UserRole;
  requiredPermission?: Permission;
  children: React.ReactNode;
}

export const ProtectedRoleRoute: React.FC<ProtectedRoleRouteProps> = ({
  role,
  requiredPermission,
  children,
}) => {
  const { user, isAuthenticated, hasPermission } = useProcurement();
  const location = useLocation();

  // Unauthenticated or expired session -> redirect to login preserving intended destination
  if (!isAuthenticated || !user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location.pathname,
          authRequired: true,
        }}
      />
    );
  }

  // Authenticated but wrong portal role or missing page permission -> 403 Unauthorized screen
  if (user.role !== role || (requiredPermission && !hasPermission(requiredPermission))) {
    return (
      <UnauthorizedPage
        requiredRole={role}
        attemptedPath={location.pathname}
      />
    );
  }

  return <>{children}</>;
};
