import {
  DEMO_ACCOUNTS,
  findDemoAccountByEmail,
  type DemoAccount,
} from '../data/demoAuthAccounts';

/**
 * MOCK AUTHENTICATION SERVICE (FRONTEND ONLY — DEV)
 * ---------------------------------------------------------------------------
 * Replace these functions with FastAPI REST endpoints (`/auth/login`,
 * `/auth/mfa/verify`, `/auth/logout`) when connecting the backend.
 * Passwords are NEVER persisted in localStorage or sessionStorage.
 */

export interface AuthResult {
  success: boolean;
  account?: DemoAccount;
  requiresMfa?: boolean;
  error?: string;
}

export async function authenticateUser(
  identifier: string,
  password: string
): Promise<AuthResult> {
  await new Promise(resolve => setTimeout(resolve, 450));

  const trimmedId = identifier.trim().toLowerCase();
  if (!trimmedId || !password) {
    return { success: false, error: 'Email/mobile and password are required.' };
  }

  // Exact match against development demo accounts
  const matched = DEMO_ACCOUNTS.find(acc => acc.email.toLowerCase() === trimmedId);
  if (matched) {
    if (password !== matched.password) {
      return { success: false, error: 'Invalid credentials. Please check your password and try again.' };
    }
    if (matched.role === 'super_admin') {
      return { success: true, account: matched, requiresMfa: true };
    }
    return { success: true, account: matched, requiresMfa: false };
  }

  // Strict rejection if a *.billflow.demo email was entered with a typo/unknown account
  if (trimmedId.endsWith('@billflow.demo')) {
    return { success: false, error: 'Invalid credentials. Account not found.' };
  }

  return {
    success: false,
    error: 'Invalid credentials. Please check your email/mobile and password.',
  };
}

export async function verifyAdminMfa(
  email: string,
  codeOrRecovery: string,
  mode: 'totp' | 'recovery'
): Promise<{ success: boolean; account?: DemoAccount; error?: string }> {
  await new Promise(resolve => setTimeout(resolve, 450));

  const account =
    findDemoAccountByEmail(email) ||
    DEMO_ACCOUNTS.find(acc => acc.role === 'super_admin');

  if (!account) {
    return { success: false, error: 'Administrator session expired. Please sign in again.' };
  }

  const cleaned = codeOrRecovery.trim().toUpperCase();

  if (mode === 'totp') {
    if (cleaned.length !== 6 || !/^\d{6}$/.test(cleaned)) {
      return { success: false, error: 'Please enter a valid 6-digit authenticator code.' };
    }
    const expected = account.mfaCode || '123456';
    if (cleaned !== expected) {
      return {
        success: false,
        error: import.meta.env.DEV
          ? `Invalid MFA code. Use development mock code ${expected}.`
          : 'Invalid authenticator code. Please try again.',
      };
    }
    return { success: true, account };
  }

  // Recovery code mode
  if (cleaned.length < 8 || cleaned === '0000-0000') {
    return { success: false, error: 'Invalid or already-used recovery code.' };
  }
  return { success: true, account };
}
