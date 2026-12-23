export type TrialReminderTier = 'none' | '7d' | '3d' | '1d' | 'expired';

export const DEFAULT_FREE_TRIAL_DAYS = 14;

/**
 * Returns today's canonical ISO date (YYYY-MM-DD).
 * NOTE: In production, pass the authoritative server date from the FastAPI backend.
 */
export const getTodayIso = (referenceDate: Date = new Date()): string => {
  const y = referenceDate.getFullYear();
  const m = String(referenceDate.getMonth() + 1).padStart(2, '0');
  const d = String(referenceDate.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

/**
 * Calculates whole remaining days between referenceDate (default today) and trialExpiryDate.
 * Returns 0 when expired or past the expiry date.
 */
export const getRemainingTrialDays = (
  trialExpiryDate?: string,
  fallbackDays?: number,
  referenceDate: Date = new Date()
): number => {
  if (!trialExpiryDate) {
    return typeof fallbackDays === 'number' ? Math.max(0, fallbackDays) : 0;
  }
  const iso = trialExpiryDate.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    return typeof fallbackDays === 'number' ? Math.max(0, fallbackDays) : 0;
  }

  const today = new Date(`${getTodayIso(referenceDate)}T00:00:00`);
  const expiry = new Date(`${iso}T00:00:00`);
  const diffDays = Math.ceil((expiry.getTime() - today.getTime()) / 86400000);
  return Math.max(0, diffDays);
};

/**
 * Returns true when a trial has expired according to its expiry date or remaining days.
 */
export const isTrialExpired = (
  trialExpiryDate?: string,
  fallbackDays?: number,
  referenceDate: Date = new Date()
): boolean => {
  if (trialExpiryDate && /^\d{4}-\d{2}-\d{2}/.test(trialExpiryDate.slice(0, 10))) {
    return getRemainingTrialDays(trialExpiryDate, fallbackDays, referenceDate) <= 0;
  }
  return typeof fallbackDays === 'number' ? fallbackDays <= 0 : false;
};

/**
 * Returns the reminder tier for 7, 3, and 1 day remaining thresholds.
 */
export const getTrialReminderTier = (remainingDays: number): TrialReminderTier => {
  if (remainingDays <= 0) return 'expired';
  if (remainingDays === 1) return '1d';
  if (remainingDays <= 3) return '3d';
  if (remainingDays <= 7) return '7d';
  return 'none';
};

export const formatTrialDisplayDate = (isoDate?: string): string => {
  if (!isoDate) return '—';
  const parsed = new Date(`${isoDate.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};
