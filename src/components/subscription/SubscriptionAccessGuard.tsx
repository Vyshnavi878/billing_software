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

  // Paths strictly permitted when a trial or subscription is expired:
  // Login/logout, Subscription Expired, Plans/Checkout/History, and Support.
  const isSubscriptionRoute =
    location.pathname.startsWith('/subscription') ||
    location.pathname.startsWith('/support') ||
    location.pathname.startsWith('/contact-support') ||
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

  // Case 1: Account Suspended
  if (state === 'suspended') {
    if (!isSuspendedAllowedRoute) {
      return <Navigate to={SUBSCRIPTION_SUSPENDED_PATH} replace />;
    }
    return <>{children}</>;
  }

  // Case 2: Free Trial Expired or Paid Plan Expired
  if (isOwnerSubscriptionExpired(ownerSubscription)) {
    const isTrialEnded =
      ownerSubscription.state === 'trial_expired' ||
      ownerSubscription.state === 'trial';

    // When a free trial expires, strictly block all business operations until a paid plan is activated.
    // Business data is preserved safely and never deleted.
    if (isTrialEnded && !isSubscriptionRoute) {
      return <Navigate to={SUBSCRIPTION_REQUIRED_PATH} replace />;
    }

    // Normal business dashboard is strictly restricted after paid plan expires
    if (location.pathname === '/') {
      return <Navigate to={SUBSCRIPTION_REQUIRED_PATH} replace />;
    }

    // Creating invoices or performing billing POS is strictly blocked:
    const isCreationRoute =
      location.pathname === '/billing' ||
      location.pathname.startsWith('/billing/');

    if (isCreationRoute) {
      return <Navigate to={SUBSCRIPTION_REQUIRED_PATH} replace />;
    }

    // If read-only mode is not enabled, block all business operation pages:
    if (!readOnlyAllowed && !isSubscriptionRoute) {
      return <Navigate to={SUBSCRIPTION_REQUIRED_PATH} replace />;
    }
  }

  return <>{children}</>;
};

export default SubscriptionAccessGuard;
