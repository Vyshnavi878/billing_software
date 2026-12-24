import type { OwnerSubscriptionState } from '../types';

/**
 * DEVELOPMENT-ONLY DEMO LOGIN ACCOUNTS
 * ---------------------------------------------------------------------------
 * WARNING: Frontend mock authentication is NOT secure for production.
 * - Never ship real credentials in client-side code.
 * - Demo UI cards are automatically hidden when `import.meta.env.DEV` is false.
 * - Passwords are NEVER stored in localStorage or sessionStorage.
 * - Replace `src/services/mockAuthService.ts` with FastAPI REST calls + DB seed
 *   when connecting the backend.
 */

export type DemoAccountRole = 'admin' | 'owner';

export interface DemoAccount {
  id: string;
  userId: string;
  tenantId: string;
  cardTitle: string;
  badgeLabel: string;
  email: string;
  password: string;
  role: DemoAccountRole;
  displayName: string;
  businessName: string;
  planId?: string;
  planName?: string;
  subscriptionState: OwnerSubscriptionState;
  trialDaysRemaining?: number;
  suspensionReason?: string;
  mfaCode?: string;
  redirectPath: string;
  accent: 'purple' | 'indigo' | 'primary' | 'amber' | 'rose' | 'orange' | 'emerald' | 'slate';
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  // ── Admin Role ────────────────────────────────────────────────────────────
  {
    id: 'demo-admin',
    userId: 'USR-ADM-001',
    tenantId: 'PLATFORM-ROOT',
    cardTitle: 'Admin',
    badgeLabel: 'Platform Admin',
    email: 'admin@billflow.demo',
    password: 'Admin@123',
    role: 'admin',
    displayName: 'Aarav Mehta',
    businessName: 'BillFlow Cloud',
    subscriptionState: 'active',
    redirectPath: '/admin/dashboard',
    accent: 'purple',
  },

  // ── 8 Separate Owner Demo Accounts ────────────────────────────────────────
  {
    id: 'demo-owner-trial-14',
    userId: 'USR-OWN-001',
    tenantId: 'TENANT-TRIAL14',
    cardTitle: 'Owner Trial 14',
    badgeLabel: 'Free Trial · 14 Days Left',
    email: 'owner.trial14@billflow.demo',
    password: 'Trial14@123',
    role: 'owner',
    displayName: 'Arjun Singhania',
    businessName: 'Singhania Fresh Mart',
    planId: 'plan-trial',
    planName: '14-Day Free Trial',
    subscriptionState: 'trial',
    trialDaysRemaining: 14,
    redirectPath: '/business/dashboard',
    accent: 'primary',
  },
  {
    id: 'demo-owner-trial-7',
    userId: 'USR-OWN-002',
    tenantId: 'TENANT-TRIAL7',
    cardTitle: 'Owner Trial 7',
    badgeLabel: 'Free Trial · 7 Days Left',
    email: 'owner.trial7@billflow.demo',
    password: 'Trial7@123',
    role: 'owner',
    displayName: 'Meera Nair',
    businessName: 'Nair Home Needs',
    planId: 'plan-trial',
    planName: '14-Day Free Trial',
    subscriptionState: 'trial',
    trialDaysRemaining: 7,
    redirectPath: '/business/dashboard',
    accent: 'amber',
  },
  {
    id: 'demo-owner-trial-3',
    userId: 'USR-OWN-003',
    tenantId: 'TENANT-TRIAL3',
    cardTitle: 'Owner Trial 3',
    badgeLabel: 'Free Trial · 3 Days Left',
    email: 'owner.trial3@billflow.demo',
    password: 'Trial3@123',
    role: 'owner',
    displayName: 'Karan Malhotra',
    businessName: 'Malhotra Electronics',
    planId: 'plan-trial',
    planName: '14-Day Free Trial',
    subscriptionState: 'trial',
    trialDaysRemaining: 3,
    redirectPath: '/business/dashboard',
    accent: 'orange',
  },
  {
    id: 'demo-owner-trial-1',
    userId: 'USR-OWN-004',
    tenantId: 'TENANT-TRIAL1',
    cardTitle: 'Owner Trial 1',
    badgeLabel: 'Free Trial · 1 Day Left',
    email: 'owner.trial1@billflow.demo',
    password: 'Trial1@123',
    role: 'owner',
    displayName: 'Priya Iyer',
    businessName: 'Iyer Pharma Care',
    planId: 'plan-trial',
    planName: '14-Day Free Trial',
    subscriptionState: 'trial',
    trialDaysRemaining: 1,
    redirectPath: '/business/dashboard',
    accent: 'rose',
  },
  {
    id: 'demo-owner-trial-expired',
    userId: 'USR-OWN-005',
    tenantId: 'TENANT-TRIALEXP',
    cardTitle: 'Owner Trial Expired',
    badgeLabel: 'Trial Expired',
    email: 'owner.trialexp@billflow.demo',
    password: 'TrialExp@123',
    role: 'owner',
    displayName: 'Deepak Sharma',
    businessName: 'Sharma General Store',
    planId: 'plan-trial',
    planName: '14-Day Free Trial',
    subscriptionState: 'trial_expired',
    trialDaysRemaining: 0,
    redirectPath: '/subscription/required',
    accent: 'rose',
  },
  {
    id: 'demo-owner-active',
    userId: 'USR-OWN-006',
    tenantId: 'TENANT-ACTIVE',
    cardTitle: 'Owner Active',
    badgeLabel: 'Paid · Standard (Active)',
    email: 'owner.active@billflow.demo',
    password: 'Active@123',
    role: 'owner',
    displayName: 'Rajesh Kumar',
    businessName: 'Kumar Enterprises',
    planId: 'standard_3m',
    planName: 'Standard',
    subscriptionState: 'active',
    redirectPath: '/business/dashboard',
    accent: 'emerald',
  },
  {
    id: 'demo-owner-paid-expired',
    userId: 'USR-OWN-007',
    tenantId: 'TENANT-PAIDEXP',
    cardTitle: 'Owner Paid Expired',
    badgeLabel: 'Paid · Basic (Expired)',
    email: 'owner.paidexp@billflow.demo',
    password: 'PaidExp@123',
    role: 'owner',
    displayName: 'Sneha Deshmukh',
    businessName: 'Deshmukh Textiles',
    planId: 'basic_1m',
    planName: 'Basic',
    subscriptionState: 'expired_restricted',
    redirectPath: '/subscription/required',
    accent: 'slate',
  },
  {
    id: 'demo-owner-suspended',
    userId: 'USR-OWN-008',
    tenantId: 'TENANT-SUSP',
    cardTitle: 'Owner Suspended',
    badgeLabel: 'Account Suspended',
    email: 'owner.suspended@billflow.demo',
    password: 'Suspend@123',
    role: 'owner',
    displayName: 'Vikram Joshi',
    businessName: 'Joshi Hardware Mart',
    planId: 'basic_1m',
    planName: 'Basic',
    subscriptionState: 'suspended',
    suspensionReason: 'Demo suspension',
    redirectPath: '/subscription/suspended',
    accent: 'rose',
  },
];

export const findDemoAccountByEmail = (email: string): DemoAccount | undefined => {
  const normalized = email.trim().toLowerCase();
  return DEMO_ACCOUNTS.find(acc => acc.email.toLowerCase() === normalized);
};
