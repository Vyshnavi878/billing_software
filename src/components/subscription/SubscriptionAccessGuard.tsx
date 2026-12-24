import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import {
  isOwnerSubscriptionExpired,
  SUBSCRIPTION_REQUIRED_PATH,
  SUBSCRIPTION_SUSPENDED_PATH,
} from '../auth/RoleRouteGuard';

export const SubscriptionAccessGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { ownerSubscription, isAdminAuthenticated, isAuthenticated } = useApp();
  const location = useLocation();

  // Admin accounts are never subject to owner subscription checks
  if ((isAdminAuthenticated && !isAuthenticated) || location.pathname.startsWith('/admin')) {
    return <>{children}</>;
  }

  const { state, readOnlyAllowed } = ownerSubscription;

  // Paths strictly permitted when a trial or paid subscription is expired:
  // Subscription Expired page, Plans, Checkout, Payment/Billing History,
  // Contact Support, Basic Profile Details, and Auth/Logout routes.
  const isExpiredAllowedRoute =
    location.pathname.startsWith('/subscription') ||
    location.pathname.startsWith('/support') ||
    location.pathname.startsWith('/contact-support') ||
    location.pathname.startsWith('/profile') ||
    location.pathname.startsWith('/admin') ||
    location.pathname.startsWith('/login') ||
    location.pathname.startsWith('/register') ||
    location.pathname.startsWith('/onboarding') ||
    location.pathname.startsWith('/forgot-password') ||
    location.pathname.startsWith('/reset-password');

  // Paths strictly permitted when an account is manually suspended:
  // ONLY Account Suspended page, Contact Support, and auth/logout routes.
  // Payment/subscription checkout is blocked so payment cannot bypass manual suspension.
  const isSuspendedAllowedRoute =
    location.pathname.startsWith(SUBSCRIPTION_SUSPENDED_PATH) ||
    location.pathname.startsWith('/support') ||
    location.pathname.startsWith('/contact-support') ||
    location.pathname.startsWith('/admin') ||
    location.pathname.startsWith('/login') ||
    location.pathname.startsWith('/register') ||
    location.pathname.startsWith('/forgot-password') ||
    location.pathname.startsWith('/reset-password');

  // Case 1: Manual Account Suspension (always overrides subscription access)
  if (state === 'suspended') {
    if (!isSuspendedAllowedRoute) {
      return <Navigate to={SUBSCRIPTION_SUSPENDED_PATH} replace />;
    }
    return <>{children}</>;
  }

  // Case 2: Free Trial Expired or Paid Subscription Expired (no grace period)
  // Immediately restrict all business operations while preserving saved business data.
  if (isOwnerSubscriptionExpired(ownerSubscription)) {
    if (!isExpiredAllowedRoute) {
      return <Navigate to={SUBSCRIPTION_REQUIRED_PATH} replace />;
    }
  }

  return <>{children}</>;
};

export default SubscriptionAccessGuard;
