import React from 'react';
import { Navigate, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { UserRoleType } from '../../types';
import { UnauthorizedPage } from '../../pages/common/UnauthorizedPage';

interface ProtectedRouteProps {
  allowedRoles?: UserRoleType[];
  requireFranchise?: boolean;
  children?: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  allowedRoles,
  requireFranchise,
  children
}) => {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();

  // If auth status is currently being checked via API, show non-blocking loader
  if (isLoading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-3">
        <div className="w-10 h-10 border-4 border-amber-500/20 border-t-amber-500 rounded-full animate-spin" />
        <span className="text-xs text-slate-400 font-mono tracking-wider">Verifying Security Session...</span>
      </div>
    );
  }

  // If not logged in at all, redirect to Login
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If specific roles are required, verify against user's roleType
  if (allowedRoles && allowedRoles.length > 0) {
    if (!allowedRoles.includes(user.roleType)) {
      return (
        <UnauthorizedPage
          requiredRoles={allowedRoles}
          customMessage={`Access Restricted: You are logged in with role "${user.roleType}". This page requires elevated administrative or specific functional privileges.`}
        />
      );
    }
  }

  // If route specifically requires an assigned franchise team
  if (requireFranchise) {
    const isSuperOrAdmin = user.roleType === UserRoleType.SuperAdmin || user.roleType === UserRoleType.Admin;
    const hasAssignedTeam = Boolean(user.teamId && Number(user.teamId) > 0);
    if (!isSuperOrAdmin && !hasAssignedTeam) {
      return (
        <UnauthorizedPage
          customMessage="Franchise Not Linked: Your account is not currently assigned to an approved franchise team in this league."
        />
      );
    }
  }

  // Authorized
  return children ? <>{children}</> : <Outlet />;
};

export default ProtectedRoute;
