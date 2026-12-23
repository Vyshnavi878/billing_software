import type { OwnerSubscriptionState } from '../types';

/**
 * DEVELOPMENT-ONLY MOCK DEMO ACCOUNTS
 * ---------------------------------------------------------------------------
 * WARNING: Frontend mock authentication is NOT secure for production.
 * - Never ship real credentials in client-side code.
 * - Demo UI cards are automatically hidden when `import.meta.env.DEV` is false.
 * - Passwords are NEVER stored in localStorage or sessionStorage.
 * - Replace `src/services/mockAuthService.ts` with FastAPI REST calls later.
 */

export type DemoAccountRole = 'super_admin' | 'business_owner' | 'cashier';

export interface DemoAccount {
  id: string;
  cardTitle: string;
  badgeLabel: string;
  email: string;
  password: string;
  role: DemoAccountRole;
  displayName: string;
  businessName: string;
  subscriptionState: OwnerSubscriptionState;
  trialDaysRemaining?: number;
  graceDaysRemaining?: number;
  mfaCode?: string;
  redirectPath: string;
  accent: 'purple' | 'primary' | 'amber' | 'rose' | 'orange' | 'emerald';
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    id: 'demo-admin',
    cardTitle: 'Platform Admin',
    badgeLabel: 'Super Admin · MFA',
    email: 'admin@billflow.demo',
    password: 'Admin@123',
    role: 'super_admin',
    displayName: 'Aarav Mehta',
    businessName: 'BillFlow Cloud',
    subscriptionState: 'active',
    mfaCode: '123456',
    redirectPath: '/admin/dashboard',
    accent: 'purple',
  },
  {
    id: 'demo-owner',
    cardTitle: 'Store Owner',
    badgeLabel: 'Active Paid',
    email: 'owner@billflow.demo',
    password: 'Owner@123',
    role: 'business_owner',
    displayName: 'Rajesh Kumar',
    businessName: 'Kumar Enterprises',
    subscriptionState: 'active',
    redirectPath: '/business/dashboard',
    accent: 'primary',
  },
  {
    id: 'demo-trial',
    cardTitle: 'Trial Account',
    badgeLabel: 'Trial Active (14d)',
    email: 'trial@billflow.demo',
    password: 'Trial@123',
    role: 'business_owner',
    displayName: 'Arjun Singhania',
    businessName: 'Trial Enterprises',
    subscriptionState: 'trial',
    trialDaysRemaining: 14,
    redirectPath: '/business/dashboard',
    accent: 'amber',
  },
  {
    id: 'demo-expired',
    cardTitle: 'Expired Account',
    badgeLabel: 'Trial Expired',
    email: 'expired@billflow.demo',
    password: 'Expired@123',
    role: 'business_owner',
    displayName: 'Deepak Sharma',
    businessName: 'Demo Expired Store',
    subscriptionState: 'trial_expired',
    trialDaysRemaining: 0,
    redirectPath: '/subscription/required',
    accent: 'rose',
  },
  {
    id: 'demo-grace',
    cardTitle: 'Grace Period',
    badgeLabel: 'Grace Period (4d)',
    email: 'grace@billflow.demo',
    password: 'Grace@123',
    role: 'business_owner',
    displayName: 'Sneha Deshmukh',
    businessName: 'Grace Enterprises',
    subscriptionState: 'grace_period',
    graceDaysRemaining: 4,
    redirectPath: '/business/dashboard',
    accent: 'orange',
  },
  {
    id: 'demo-cashier',
    cardTitle: 'Cashier Account',
    badgeLabel: 'Cashier Role',
    email: 'cashier@billflow.demo',
    password: 'Cashier@123',
    role: 'cashier',
    displayName: 'Anjali Verma',
    businessName: 'Kumar Enterprises',
    subscriptionState: 'active',
    redirectPath: '/business/dashboard',
    accent: 'emerald',
  },
];

export const findDemoAccountByEmail = (email: string): DemoAccount | undefined => {
  const normalized = email.trim().toLowerCase();
  return DEMO_ACCOUNTS.find(acc => acc.email.toLowerCase() === normalized);
};
