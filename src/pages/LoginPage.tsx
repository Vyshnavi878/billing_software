import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Mail, ArrowRight, AlertCircle, Sparkles, ShieldCheck, Store,
  Clock, AlertTriangle, ShieldAlert, Copy, Check, LogIn,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AuthSplitLayout, PasswordInput, AuthAlert } from '../components/auth';
import { Button } from '../components/ui';
import { DEMO_ACCOUNTS, type DemoAccount } from '../data/demoAuthAccounts';
import { authenticateUser } from '../services/mockAuthService';

const accentStyles: Record<DemoAccount['accent'], { active: string; text: string; badge: string }> = {
  purple: { active: 'bg-purple-50 border-purple-300 ring-2 ring-purple-100', text: 'text-purple-700', badge: 'text-purple-600' },
  indigo: { active: 'bg-indigo-50 border-indigo-300 ring-2 ring-indigo-100', text: 'text-indigo-700', badge: 'text-indigo-600' },
  primary: { active: 'bg-primary-50 border-primary-300 ring-2 ring-primary-100', text: 'text-primary-700', badge: 'text-primary-600' },
  amber: { active: 'bg-amber-50 border-amber-300 ring-2 ring-amber-100', text: 'text-amber-700', badge: 'text-amber-600' },
  rose: { active: 'bg-rose-50 border-rose-300 ring-2 ring-rose-100', text: 'text-rose-700', badge: 'text-rose-600' },
  orange: { active: 'bg-orange-50 border-orange-300 ring-2 ring-orange-100', text: 'text-orange-700', badge: 'text-orange-600' },
  emerald: { active: 'bg-emerald-50 border-emerald-300 ring-2 ring-emerald-100', text: 'text-emerald-700', badge: 'text-emerald-600' },
  slate: { active: 'bg-slate-100 border-slate-400 ring-2 ring-slate-200', text: 'text-slate-700', badge: 'text-slate-500' },
};

const getCardIcon = (role: DemoAccount['role'], state: DemoAccount['subscriptionState']) => {
  if (role === 'admin') return ShieldCheck;
  if (state === 'suspended') return ShieldAlert;
  if (state === 'trial') return Clock;
  if (state === 'trial_expired' || state === 'expired_restricted') return AlertTriangle;
  return Store;
};

const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [selectedDemo, setSelectedDemo] = useState<DemoAccount | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; general?: string }>({});

  const { completeDemoLogin, showToast } = useApp();
  const navigate = useNavigate();

  const handleCopy = async (text: string, key: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      showToast(`${label} copied`, 'info');
      setTimeout(() => setCopiedKey(prev => (prev === key ? null : prev)), 1500);
    } catch {
      showToast('Clipboard copy failed', 'warning');
    }
  };

  const handleDemoQuickLogin = async (acc: DemoAccount) => {
    setEmail(acc.email);
    setPassword(acc.password);
    setSelectedDemo(acc);
    setErrors({});
    setLoading(true);
    try {
      const result = await authenticateUser(acc.email, acc.password);
      if (!result.success || !result.account) {
        setErrors({ general: result.error || 'Demo login failed.' });
        return;
      }
      if (result.requiresMfa) {
        sessionStorage.setItem(
          'billing_pending_admin_mfa',
          JSON.stringify({ email: result.account.email, role: result.account.role })
        );
        navigate('/admin/mfa', { replace: true });
        return;
      }
      completeDemoLogin(result.account);
      navigate(result.account.redirectPath, { replace: true });
    } finally {
      setLoading(false);
    }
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
              Demo Login Accounts (Dev Only)
            </span>
            <span className="text-[10px] text-slate-400 font-medium">{DEMO_ACCOUNTS.length} accounts</span>
          </div>

          <div className="space-y-2 max-h-72 overflow-y-auto pr-1 scrollbar-thin">
            {DEMO_ACCOUNTS.map(acc => {
              const Icon = getCardIcon(acc.role, acc.subscriptionState);
              const style = accentStyles[acc.accent];
              const isSelected = email.trim().toLowerCase() === acc.email.toLowerCase();

              return (
                <div
                  key={acc.id}
                  className={`p-2.5 rounded-xl border transition-all ${
                    isSelected
                      ? `${style.active} shadow-sm`
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className={`flex items-center gap-1.5 font-bold text-xs ${style.text}`}>
                        <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{acc.cardTitle}</span>
                        <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-slate-100 ${style.badge} shrink-0`}>
                          {acc.badgeLabel}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] font-mono text-slate-500">
                        <span className="truncate">{acc.email}</span>
                        <span className="text-slate-400">pw: <strong className="text-slate-600">{acc.password}</strong></span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => handleDemoQuickLogin(acc)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white text-[10px] font-bold shrink-0 cursor-pointer transition-colors"
                    >
                      <LogIn className="w-3 h-3" aria-hidden="true" />
                      <span>Login</span>
                    </button>
                  </div>

                  <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopy(acc.email, `${acc.id}-email`, 'Email')}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[10px] font-semibold text-slate-600 cursor-pointer"
                    >
                      {copiedKey === `${acc.id}-email` ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>Copy Email</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(acc.password, `${acc.id}-pw`, 'Password')}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[10px] font-semibold text-slate-600 cursor-pointer"
                    >
                      {copiedKey === `${acc.id}-pw` ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>Copy Password</span>
                    </button>
                    {acc.mfaCode && (
                      <span className="ml-auto text-[10px] font-mono font-bold text-purple-700">
                        MFA: {acc.mfaCode}
                      </span>
                    )}
                  </div>
                </div>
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
