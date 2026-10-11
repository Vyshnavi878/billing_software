import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useApp } from '../../context/AppContext';

export const SubscriptionAccessGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { ownerSubscription } = useApp();
  const location = useLocation();

  const { state, readOnlyAllowed, trialDaysRemaining = 0 } = ownerSubscription;

  // Paths always permitted regardless of subscription state:
  const isSubscriptionRoute =
    location.pathname.startsWith('/subscription') ||
    location.pathname.startsWith('/support') ||
    location.pathname.startsWith('/contact-support') ||
    location.pathname.startsWith('/settings') ||
    location.pathname.startsWith('/notifications') ||
    location.pathname.startsWith('/admin') ||
    location.pathname.startsWith('/login') ||
    location.pathname.startsWith('/register') ||
    location.pathname.startsWith('/onboarding') ||
    location.pathname.startsWith('/forgot-password') ||
    location.pathname.startsWith('/reset-password');

  // Case 1: Account Suspended
  if (state === 'suspended') {
    if (!location.pathname.startsWith('/subscription/suspended') && !isSubscriptionRoute) {
      return <Navigate to="/subscription/suspended" replace />;
    }
  }

  // Case 2: Free Trial Expired or Paid Plan Expired
  const isExpired =
    state === 'trial_expired' ||
    (state === 'trial' && trialDaysRemaining <= 0) ||
    state === 'expired_restricted';

  if (isExpired) {
    // Normal business dashboard is strictly restricted after trial or plan expires
    if (location.pathname === '/') {
      return <Navigate to="/subscription/required" replace />;
    }

    // Creating invoices or performing billing POS is strictly blocked:
    const isCreationRoute =
      location.pathname === '/billing' ||
      location.pathname.startsWith('/billing/');

    if (isCreationRoute) {
      return <Navigate to="/subscription/required" replace />;
    }

    // If read-only mode is not enabled, block all business operation pages:
    if (!readOnlyAllowed && !isSubscriptionRoute) {
      return <Navigate to="/subscription/required" replace />;
    }
  }

  return <>{children}</>;
};

export default SubscriptionAccessGuard;
