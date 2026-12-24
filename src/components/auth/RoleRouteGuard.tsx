import React from 'react';
import { Navigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import type { OwnerSubscriptionDetails, UserRole } from '../../types';
import { isTrialExpired } from '../../utils/trialUtils';

export const ADMIN_DASHBOARD_PATH = '/admin/dashboard';
export const ADMIN_LOGIN_PATH = '/admin/login';
export const OWNER_DASHBOARD_PATH = '/';
export const OWNER_LOGIN_PATH = '/login';
export const SUBSCRIPTION_REQUIRED_PATH = '/subscription/required';
export const SUBSCRIPTION_SUSPENDED_PATH = '/subscription/suspended';

/**
 * Determine whether a business owner's subscription/trial is expired or restricted.
 * Admin users are never subject to owner subscription checks.
 */
export const isOwnerSubscriptionExpired = (subscription: OwnerSubscriptionDetails): boolean => {
  const { state, trialDaysRemaining = 0, trialExpiryDate, paidThroughDate, expiryDate } = subscription;
  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  if (state === 'cancelled') {
    const accessUntil = (paidThroughDate || expiryDate || '').slice(0, 10);
    // Access stays allowed until the paid expiry date; stops once expired or cancelled immediately.
    return !accessUntil || accessUntil < todayIso;
  }

  if (state === 'trial') {
    return isTrialExpired(trialExpiryDate || expiryDate, trialDaysRemaining, now);
  }

  // No grace period: any paid subscription past its expiry date or flagged grace_period is expired immediately.
  if (state === 'active' || state === 'expiring_soon') {
    const accessUntil = (paidThroughDate || expiryDate || '').slice(0, 10);
    if (accessUntil && /^\d{4}-\d{2}-\d{2}$/.test(accessUntil) && accessUntil < todayIso) {
      return true;
    }
  }

  return (
    state === 'trial_expired' ||
    state === 'expired_restricted' ||
    state === 'grace_period'
  );
};

/**
 * Resolve the landing route for an authenticated Business Owner based on subscription status.
 */
export const getOwnerRedirectPath = (subscription: OwnerSubscriptionDetails): string => {
  if (subscription.state === 'suspended') {
    return SUBSCRIPTION_SUSPENDED_PATH;
  }
  if (isOwnerSubscriptionExpired(subscription)) {
    return SUBSCRIPTION_REQUIRED_PATH;
  }
  return OWNER_DASHBOARD_PATH;
};

/**
 * Resolve the authenticated user's single authoritative role from auth state.
 * Returns null if no user is currently authenticated.
 */
export const getAuthenticatedRole = (
  isAuthenticated: boolean,
  isAdminAuthenticated: boolean,
  currentRole: UserRole
): UserRole | null => {
  if (isAdminAuthenticated && !isAuthenticated) {
    return 'platform_admin';
  }
  if (isAuthenticated && !isAdminAuthenticated) {
    return 'business_owner';
  }
  if (isAdminAuthenticated && isAuthenticated) {
    // Safety fallback if both flags somehow exist simultaneously
    return currentRole === 'platform_admin' ? 'platform_admin' : 'business_owner';
  }
  return null;
};

/**
 * Resolve the dashboard path for an authenticated role.
 */
export const getDashboardPathForRole = (
  role: UserRole,
  ownerSubscription: OwnerSubscriptionDetails
): string => {
  if (role === 'platform_admin') {
    return ADMIN_DASHBOARD_PATH;
  }
  return getOwnerRedirectPath(ownerSubscription);
};

interface RoleProtectedRouteProps {
  allowedRole: UserRole;
  children: React.ReactNode;
}

/**
 * Centralized role-based route guard.
 * - Unauthenticated users are sent to the login page for the requested portal.
 * - Users authenticated with the wrong role are redirected to their own dashboard.
 */
export const RoleProtectedRoute: React.FC<RoleProtectedRouteProps> = ({
  allowedRole,
  children,
}) => {
  const { isAuthenticated, isAdminAuthenticated, currentRole, ownerSubscription } = useApp();
  const activeRole = getAuthenticatedRole(isAuthenticated, isAdminAuthenticated, currentRole);

  if (!activeRole) {
    const loginPath = allowedRole === 'platform_admin' ? ADMIN_LOGIN_PATH : OWNER_LOGIN_PATH;
    return <Navigate to={loginPath} replace />;
  }

  if (activeRole !== allowedRole) {
    return <Navigate to={getDashboardPathForRole(activeRole, ownerSubscription)} replace />;
  }

  return <>{children}</>;
};

/**
 * Guard for public auth routes (login, register, forgot/reset password).
 * Redirects already-authenticated users to the dashboard matching their actual role.
 */
export const PublicOnlyRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isAdminAuthenticated, currentRole, ownerSubscription } = useApp();
  const activeRole = getAuthenticatedRole(isAuthenticated, isAdminAuthenticated, currentRole);

  if (activeRole) {
    return <Navigate to={getDashboardPathForRole(activeRole, ownerSubscription)} replace />;
  }

  return <>{children}</>;
};

/**
 * Catch-all redirect that routes users based on their active authenticated role.
 */
export const CatchAllRedirect: React.FC = () => {
  const { isAuthenticated, isAdminAuthenticated, currentRole, ownerSubscription } = useApp();
  const activeRole = getAuthenticatedRole(isAuthenticated, isAdminAuthenticated, currentRole);

  if (!activeRole) {
    return <Navigate to={OWNER_LOGIN_PATH} replace />;
  }

  return <Navigate to={getDashboardPathForRole(activeRole, ownerSubscription)} replace />;
};
