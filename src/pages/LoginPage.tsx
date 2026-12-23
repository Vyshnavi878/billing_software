import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Mail, ArrowRight, AlertCircle, Sparkles, ShieldCheck, Store,
  Clock, AlertTriangle, UserCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AuthSplitLayout, PasswordInput, AuthAlert } from '../components/auth';
import { Button } from '../components/ui';
import { DEMO_ACCOUNTS, type DemoAccount } from '../data/demoAuthAccounts';
import { authenticateUser } from '../services/mockAuthService';

const accentStyles: Record<DemoAccount['accent'], { active: string; text: string; badge: string }> = {
  purple: { active: 'bg-purple-50 border-purple-300 ring-2 ring-purple-100', text: 'text-purple-700', badge: 'text-purple-600' },
  primary: { active: 'bg-primary-50 border-primary-300 ring-2 ring-primary-100', text: 'text-primary-700', badge: 'text-primary-600' },
  amber: { active: 'bg-amber-50 border-amber-300 ring-2 ring-amber-100', text: 'text-amber-700', badge: 'text-amber-600' },
  rose: { active: 'bg-rose-50 border-rose-300 ring-2 ring-rose-100', text: 'text-rose-700', badge: 'text-rose-600' },
  orange: { active: 'bg-orange-50 border-orange-300 ring-2 ring-orange-100', text: 'text-orange-700', badge: 'text-orange-600' },
  emerald: { active: 'bg-emerald-50 border-emerald-300 ring-2 ring-emerald-100', text: 'text-emerald-700', badge: 'text-emerald-600' },
};

const getCardIcon = (role: DemoAccount['role'], state: DemoAccount['subscriptionState']) => {
  if (role === 'super_admin') return ShieldCheck;
  if (role === 'cashier') return UserCheck;
  if (state === 'trial') return Clock;
  if (state === 'trial_expired' || state === 'grace_period') return AlertTriangle;
  return Store;
};

const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [selectedDemo, setSelectedDemo] = useState<DemoAccount | null>(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; general?: string }>({});

  const { completeDemoLogin } = useApp();
  const navigate = useNavigate();

  const handleAutofill = (acc: DemoAccount) => {
    setEmail(acc.email);
    setPassword(acc.password);
    setSelectedDemo(acc);
    setErrors({});
  };

  const validate = () => {
    const newErrors: typeof errors = {};
    if (!email.trim()) {
      newErrors.email = 'Email or mobile number is required';
    } else if (
      !/^[\w.+-]+@[\w-]+\.[a-z]{2,}$/i.test(email.trim()) &&
      !/^\+?[\d\s-]{10,}$/.test(email.trim())
    ) {
      newErrors.email = 'Enter a valid email or mobile number';
    }
    if (!password) {
      newErrors.password = 'Password is required';
    }
    return newErrors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }

    setErrors({});
    setLoading(true);
    try {
      const result = await authenticateUser(email, password);
      if (!result.success || !result.account) {
        setErrors({ general: result.error || 'Invalid credentials. Please try again.' });
        return;
      }

      if (result.requiresMfa) {
        // Store only non-sensitive metadata (NEVER passwords) in sessionStorage
        sessionStorage.setItem(
          'billing_pending_admin_mfa',
          JSON.stringify({ email: result.account.email, role: result.account.role })
        );
        navigate('/admin/mfa', { replace: true });
        return;
      }

      if (rememberMe) {
        localStorage.setItem('billing_remember_email', result.account.email);
      } else {
        localStorage.removeItem('billing_remember_email');
      }

      completeDemoLogin(result.account);
      navigate(result.account.redirectPath, { replace: true });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout>
      {/* Header */}
      <div className="mb-7">
        <h1 className="text-3xl font-black text-slate-900">Welcome back</h1>
        <p className="mt-1.5 text-slate-500">Sign in to your store dashboard</p>
      </div>

      {/* General error */}
      {errors.general && (
        <AuthAlert variant="error" className="mb-5">
          {errors.general}
        </AuthAlert>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {/* Email / Mobile */}
        <div>
          <label htmlFor="login-email" className="block text-sm font-semibold text-slate-700 mb-1.5">
            Email or Mobile Number
          </label>
          <div className="relative">
            <Mail
              className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="login-email"
              type="text"
              value={email}
              onChange={e => {
                setEmail(e.target.value);
                setSelectedDemo(null);
                setErrors(prev => ({ ...prev, email: undefined, general: undefined }));
              }}
              placeholder="name@company.com or +91 98765 43210"
              className={`input-base pl-10 ${errors.email ? 'input-error' : ''}`}
              autoComplete="username"
              disabled={loading}
              aria-invalid={!!errors.email || undefined}
            />
          </div>
          {errors.email && (
            <p role="alert" className="mt-1.5 text-xs text-rose-600 flex items-center gap-1 font-medium">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{errors.email}</span>
            </p>
          )}
        </div>

        {/* Password */}
        <PasswordInput
          id="login-password"
          value={password}
          onChange={e => {
            setPassword(e.target.value);
            setErrors(prev => ({ ...prev, password: undefined, general: undefined }));
          }}
          placeholder="Enter your password"
          autoComplete="current-password"
          disabled={loading}
          error={errors.password}
          labelRight={
            <Link
              to="/forgot-password"
              className="text-xs font-semibold text-primary-600 hover:text-primary-700 transition-colors"
            >
              Forgot password?
            </Link>
          }
        />

        {/* Remember me */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            role="checkbox"
            aria-checked={rememberMe}
            id="remember-me"
            onClick={() => setRememberMe(r => !r)}
            className={`w-5 h-5 rounded flex items-center justify-center border-2 transition-all duration-200 flex-shrink-0 cursor-pointer
              focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40
              ${rememberMe ? 'bg-primary-600 border-primary-600' : 'border-slate-300 bg-white hover:border-primary-400'}`}
          >
            {rememberMe && (
              <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            )}
          </button>
          <label
            htmlFor="remember-me"
            className="text-sm text-slate-600 cursor-pointer select-none"
            onClick={() => setRememberMe(r => !r)}
          >
            Remember me
          </label>
        </div>

        {/* Submit */}
        <Button
          type="submit"
          id="login-submit"
          size="lg"
          fullWidth
          isLoading={loading}
          loadingText="Signing in..."
          rightIcon={ArrowRight}
          className="mt-2"
        >
          Sign In
        </Button>
      </form>

      {/* DEVELOPMENT-ONLY Demo Credentials Section (hidden in production builds) */}
      {import.meta.env.DEV && (
        <div className="mt-6 p-4 bg-slate-50 border border-slate-200/90 rounded-2xl space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-primary-600" aria-hidden="true" />
              Demo Credentials (Dev Only)
            </span>
            <span className="text-[10px] text-slate-400 font-medium">Click to autofill</span>
          </div>

          {selectedDemo && (
            <div className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] text-slate-600 flex items-center justify-between gap-2">
              <span>
                Selected role: <strong className="text-slate-900">{selectedDemo.cardTitle}</strong> ({selectedDemo.badgeLabel})
              </span>
              {selectedDemo.mfaCode && (
                <span className="font-mono text-purple-700 font-bold">MFA: {selectedDemo.mfaCode}</span>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map(acc => {
              const Icon = getCardIcon(acc.role, acc.subscriptionState);
              const style = accentStyles[acc.accent];
              const isSelected = email.trim().toLowerCase() === acc.email.toLowerCase();

              return (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => handleAutofill(acc)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    isSelected
                      ? `${style.active} shadow-sm`
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className={`flex items-center gap-1.5 font-bold text-xs truncate ${style.text}`}>
                    <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{acc.cardTitle}</span>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-0.5 truncate font-mono">{acc.email}</p>
                  <span className={`text-[9px] font-semibold block mt-0.5 truncate ${style.badge}`}>
                    {acc.badgeLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Start 14-day free trial */}
      <div className="mt-6 pt-5 border-t border-slate-200/80 text-center space-y-2.5">
        <p className="text-sm text-slate-600">
          New to BillFlow Pro?{' '}
          <Link
            to="/register"
            className="text-primary-600 font-bold hover:text-primary-700 hover:underline"
          >
            Start 14-Day Free Trial
          </Link>
        </p>

        <p className="text-xs text-slate-400">
          Need help?{' '}
          <Link to="/support" className="text-primary-600 font-semibold hover:underline">
            Contact Support
          </Link>
        </p>
      </div>
    </AuthSplitLayout>
  );
};

export default LoginPage;
