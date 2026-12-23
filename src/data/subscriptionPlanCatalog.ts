import type { TenantPlan } from '../types';

export type FixedPlanKey =
  | 'basic_1m'
  | 'standard_3m'
  | 'premium_6m'
  | 'annual_1y'
  | 'three_year_3y';

export interface FixedDurationPlanOption {
  id: FixedPlanKey;
  name: string;
  durationLabel: string;
  durationMonths: number;
  defaultPrice: number;
  displayLabel: string;
  fullLabel: string;
  tenantPlan: TenantPlan;
}

/**
 * Single source of truth for BillFlow Cloud's five fixed-duration paid subscription plans.
 * The 14-day free trial is intentionally handled separately from paid plans.
 */
export const FIXED_DURATION_PLANS: FixedDurationPlanOption[] = [
  {
    id: 'basic_1m',
    name: 'Basic',
    durationLabel: '1 Month',
    durationMonths: 1,
    defaultPrice: 999,
    displayLabel: 'Basic – 1 Month',
    fullLabel: 'Basic – 1 Month – ₹999',
    tenantPlan: 'starter',
  },
  {
    id: 'standard_3m',
    name: 'Standard',
    durationLabel: '3 Months',
    durationMonths: 3,
    defaultPrice: 2799,
    displayLabel: 'Standard – 3 Months',
    fullLabel: 'Standard – 3 Months – ₹2,799',
    tenantPlan: 'growth',
  },
  {
    id: 'premium_6m',
    name: 'Premium',
    durationLabel: '6 Months',
    durationMonths: 6,
    defaultPrice: 5299,
    displayLabel: 'Premium – 6 Months',
    fullLabel: 'Premium – 6 Months – ₹5,299',
    tenantPlan: 'enterprise',
  },
  {
    id: 'annual_1y',
    name: 'Annual',
    durationLabel: '1 Year',
    durationMonths: 12,
    defaultPrice: 9999,
    displayLabel: 'Annual – 1 Year',
    fullLabel: 'Annual – 1 Year – ₹9,999',
    tenantPlan: 'enterprise',
  },
  {
    id: 'three_year_3y',
    name: '3-Year Plan',
    durationLabel: '3 Years',
    durationMonths: 36,
    defaultPrice: 26999,
    displayLabel: '3-Year Plan – 3 Years',
    fullLabel: '3-Year Plan – 3 Years – ₹26,999',
    tenantPlan: 'enterprise',
  },
];

export const getFixedPlanByName = (name: string): FixedDurationPlanOption | undefined => {
  const normalized = name.trim().toLowerCase();
  return FIXED_DURATION_PLANS.find(p => p.name.toLowerCase() === normalized);
};

export const getFixedPlanById = (id: string): FixedDurationPlanOption | undefined => {
  return FIXED_DURATION_PLANS.find(p => p.id === id);
};

export const mapLegacyPlanNameToFixedKey = (name: string): FixedPlanKey => {
  const n = name.trim().toLowerCase();
  if (n.includes('3-year') || n.includes('3 year')) return 'three_year_3y';
  if (n.includes('annual')) return 'annual_1y';
  if (n.includes('premium') || n.includes('enterprise')) return 'premium_6m';
  if (n.includes('standard') || n.includes('growth')) return 'standard_3m';
  return 'basic_1m';
};

export const formatIsoDate = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

/**
 * Adds months safely without end-of-month overflow (e.g., Jan 31 + 1 month -> Feb 28/29).
 */
export const calculateSubscriptionEndDate = (
  startDateIso: string,
  durationMonths: number,
  isTrial = false
): string => {
  const base = startDateIso ? new Date(`${startDateIso}T00:00:00`) : new Date();
  if (isTrial) {
    base.setDate(base.getDate() + 14);
    return formatIsoDate(base);
  }
  const targetDay = base.getDate();
  base.setDate(1);
  base.setMonth(base.getMonth() + durationMonths);
  const lastDayOfTargetMonth = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
  base.setDate(Math.min(targetDay, lastDayOfTargetMonth));
  return formatIsoDate(base);
};
