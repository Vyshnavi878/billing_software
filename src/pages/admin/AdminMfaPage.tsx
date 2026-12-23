import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, KeyRound, ArrowRight, ArrowLeft, AlertCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  AuthSplitLayout,
  OtpInput,
  AuthAlert,
  ADMIN_DASHBOARD_PATH,
} from '../../components/auth';
import { Button } from '../../components/ui';
import { verifyAdminMfa } from '../../services/mockAuthService';

const loadPendingEmail = (): string => {
  try {
    const raw = sessionStorage.getItem('billing_pending_admin_mfa');
    if (!raw) return 'admin@billflow.demo';
    const parsed = JSON.parse(raw) as { email?: string };
    return parsed.email || 'admin@billflow.demo';
  } catch {
    return 'admin@billflow.demo';
  }
};

export const AdminMfaPage: React.FC = () => {
  const navigate = useNavigate();
  const { completeDemoLogin, showToast } = useApp();
  const adminEmail = loadPendingEmail();

  const [mode, setMode] = useState<'totp' | 'recovery'>('totp');
  const [code, setCode] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const value = mode === 'totp' ? code : recoveryCode;
      const result = await verifyAdminMfa(adminEmail, value, mode);
      if (!result.success || !result.account) {
        setError(result.error || 'Verification failed. Please try again.');
        return;
      }

      sessionStorage.removeItem('billing_pending_admin_mfa');
      completeDemoLogin(result.account);
      showToast('MFA verified. Welcome to Platform Admin.', 'success');
      navigate(ADMIN_DASHBOARD_PATH, { replace: true });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout variant="admin">
      <div className="w-12 h-12 rounded-2xl bg-primary-50 border border-primary-100 text-primary-600 flex items-center justify-center mb-5">
        {mode === 'totp' ? (
          <ShieldCheck className="w-6 h-6" aria-hidden="true" />
        ) : (
          <KeyRound className="w-6 h-6" aria-hidden="true" />
        )}
      </div>

      <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
        {mode === 'totp' ? 'Two-Factor Verification' : 'Use a Recovery Code'}
      </h1>
      <p className="mt-2 text-sm text-slate-500 leading-relaxed">
        {mode === 'totp' ? (
          <>
            Enter the 6-digit verification code from your authenticator app for{' '}
            <span className="font-semibold text-slate-800">{adminEmail}</span>.
          </>
        ) : (
          <>
            Enter a backup recovery code for{' '}
            <span className="font-semibold text-slate-800">{adminEmail}</span>.
          </>
        )}
      </p>

      {import.meta.env.DEV && (
        <AuthAlert variant="info" className="mt-5">
          {mode === 'totp' ? (
            <>
              Development mock MFA code: <span className="font-mono font-bold">123456</span>
            </>
          ) : (
            <>
              Enter any 8+ character recovery code (for example <span className="font-mono font-bold">BF26-9XK4</span>).
            </>
          )}
        </AuthAlert>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
        {mode === 'totp' ? (
          <OtpInput
            value={code}
            onChange={val => {
              setCode(val);
              setError('');
            }}
            error={error}
            disabled={loading}
            label="Authenticator 6-digit code"
          />
        ) : (
          <div>
            <label htmlFor="mfa-recovery-code" className="block text-sm font-semibold text-slate-700 mb-1.5">
              Recovery Code
            </label>
            <input
              id="mfa-recovery-code"
              type="text"
              value={recoveryCode}
              onChange={e => {
                setRecoveryCode(e.target.value.toUpperCase());
                setError('');
              }}
              placeholder="XXXX-XXXX"
              autoComplete="off"
              disabled={loading}
              aria-invalid={!!error || undefined}
              className={`input-base font-mono tracking-widest uppercase text-center text-base ${
                error ? 'input-error' : ''
              }`}
            />
            {error && (
              <p role="alert" className="text-xs text-rose-600 mt-1.5 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> {error}
              </p>
            )}
          </div>
        )}

        <Button
          type="submit"
          size="lg"
          fullWidth
          isLoading={loading}
          loadingText="Verifying..."
          rightIcon={ArrowRight}
        >
          Verify &amp; Access Admin Portal
        </Button>

        <div className="text-center">
          <button
            type="button"
            onClick={() => {
              setMode(m => (m === 'totp' ? 'recovery' : 'totp'));
              setError('');
              setCode('');
              setRecoveryCode('');
            }}
            className="text-xs font-semibold text-primary-600 hover:text-primary-700 hover:underline transition-colors cursor-pointer"
          >
            {mode === 'totp'
              ? 'Lost access to your authenticator? Use a recovery code'
              : 'Use authenticator app code instead'}
          </button>
        </div>
      </form>

      <div className="mt-7 pt-6 border-t border-slate-200/80 text-center">
        <Link
          to="/login"
          onClick={() => sessionStorage.removeItem('billing_pending_admin_mfa')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-primary-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Sign In</span>
        </Link>
      </div>
    </AuthSplitLayout>
  );
};

export default AdminMfaPage;
