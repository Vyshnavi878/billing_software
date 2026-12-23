import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  User, Mail, Phone, ArrowRight, AlertCircle, Sparkles, CheckCircle2, Shield,
} from 'lucide-react';
import {
  AuthSplitLayout,
  PasswordInput,
  PasswordStrengthMeter,
  AuthAlert,
} from '../components/auth';
import { Button } from '../components/ui';

const registerFeatures = [
  { icon: CheckCircle2, text: 'Instant GST tax invoices & thermal receipts' },
  { icon: CheckCircle2, text: 'Real-time inventory & stock alerts' },
  { icon: CheckCircle2, text: 'Customer ledger & payment reminders' },
  { icon: Shield, text: 'GSTR-1 & GSTR-3B compliant reporting' },
];

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!fullName.trim()) errs.fullName = 'Full name is required';
    if (!email.trim()) {
      errs.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = 'Enter a valid email address';
    }
    if (!phone.trim()) {
      errs.phone = 'Mobile number is required';
    } else if (!/^\+?[\d\s-]{10,}$/.test(phone.trim())) {
      errs.phone = 'Enter a valid 10-digit mobile number';
    }
    if (!password) {
      errs.password = 'Password is required';
    } else if (password.length < 8) {
      errs.password = 'Password must be at least 8 characters';
    }
    if (!confirmPassword) {
      errs.confirmPassword = 'Please confirm your password';
    } else if (password !== confirmPassword) {
      errs.confirmPassword = 'Passwords do not match';
    }
    if (!agreeTerms) {
      errs.agreeTerms = 'Please accept the Terms and Conditions to continue';
    }
    return errs;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setErrors({});
    setLoading(true);
    setTimeout(() => {
      const pendingRegistration = {
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        emailVerified: false,
        phoneVerified: false,
      };
      sessionStorage.setItem('billing_pending_registration', JSON.stringify(pendingRegistration));
      setLoading(false);
      navigate('/verify-email');
    }, 700);
  };

  return (
    <AuthSplitLayout
      headline={
        <>
          Start billing
          <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-400 to-indigo-400">
            in minutes
          </span>
        </>
      }
      subheadline="Join thousands of retail stores, wholesalers, and service businesses growing with BillFlow Pro."
      features={registerFeatures}
      showStats={false}
      maxWidthClass="max-w-lg"
    >
      <div className="mb-6">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-50 border border-primary-100 text-primary-700 text-xs font-bold mb-3">
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          <span>14-Day Free Trial · No Card Required</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          Create your account
        </h1>
        <p className="mt-1.5 text-sm text-slate-500">
          Set up your BillFlow Pro business owner account
        </p>
      </div>

      {errors.general && (
        <AuthAlert variant="error" className="mb-4">
          {errors.general}
        </AuthAlert>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {/* Full Name */}
        <div>
          <label htmlFor="reg-name" className="block text-sm font-semibold text-slate-700 mb-1.5">
            Full Name <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" aria-hidden="true" />
            <input
              id="reg-name"
              type="text"
              value={fullName}
              onChange={e => {
                setFullName(e.target.value);
                setErrors(prev => ({ ...prev, fullName: '' }));
              }}
              placeholder="e.g. Rajesh Kumar"
              autoComplete="name"
              disabled={loading}
              aria-invalid={!!errors.fullName || undefined}
              className={`input-base pl-10 ${errors.fullName ? 'input-error' : ''}`}
            />
          </div>
          {errors.fullName && (
            <p role="alert" className="text-xs text-rose-600 mt-1 flex items-center gap-1 font-medium">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> {errors.fullName}
            </p>
          )}
        </div>

        {/* Email & Mobile */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="reg-email" className="block text-sm font-semibold text-slate-700 mb-1.5">
              Email <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" aria-hidden="true" />
              <input
                id="reg-email"
                type="email"
                value={email}
                onChange={e => {
                  setEmail(e.target.value);
                  setErrors(prev => ({ ...prev, email: '' }));
                }}
                placeholder="you@store.com"
                autoComplete="email"
                disabled={loading}
                aria-invalid={!!errors.email || undefined}
                className={`input-base pl-10 ${errors.email ? 'input-error' : ''}`}
              />
            </div>
            {errors.email && (
              <p role="alert" className="text-xs text-rose-600 mt-1 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> {errors.email}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="reg-phone" className="block text-sm font-semibold text-slate-700 mb-1.5">
              Mobile Number <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" aria-hidden="true" />
              <input
                id="reg-phone"
                type="tel"
                value={phone}
                onChange={e => {
                  setPhone(e.target.value);
                  setErrors(prev => ({ ...prev, phone: '' }));
                }}
                placeholder="+91 98765 43210"
                autoComplete="tel"
                disabled={loading}
                aria-invalid={!!errors.phone || undefined}
                className={`input-base pl-10 ${errors.phone ? 'input-error' : ''}`}
              />
            </div>
            {errors.phone && (
              <p role="alert" className="text-xs text-rose-600 mt-1 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> {errors.phone}
              </p>
            )}
          </div>
        </div>

        {/* Passwords */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <PasswordInput
            id="reg-password"
            label="Password"
            required
            value={password}
            onChange={e => {
              setPassword(e.target.value);
              setErrors(prev => ({ ...prev, password: '' }));
            }}
            placeholder="Min 8 characters"
            autoComplete="new-password"
            disabled={loading}
            error={errors.password}
          />

          <PasswordInput
            id="reg-confirm-password"
            label="Confirm Password"
            required
            value={confirmPassword}
            onChange={e => {
              setConfirmPassword(e.target.value);
              setErrors(prev => ({ ...prev, confirmPassword: '' }));
            }}
            placeholder="Re-enter password"
            autoComplete="new-password"
            disabled={loading}
            error={errors.confirmPassword}
          />
        </div>

        {/* Live strength meter */}
        <PasswordStrengthMeter password={password} confirmPassword={confirmPassword} />

        {/* Terms checkbox */}
        <div className="pt-1">
          <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={agreeTerms}
              onChange={e => {
                setAgreeTerms(e.target.checked);
                setErrors(prev => ({ ...prev, agreeTerms: '' }));
              }}
              aria-invalid={!!errors.agreeTerms || undefined}
              className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500 mt-0.5 cursor-pointer"
            />
            <span className="leading-relaxed">
              I accept the{' '}
              <Link to="/support" className="text-primary-600 font-semibold hover:underline">
                Terms and Conditions
              </Link>{' '}
              and{' '}
              <Link to="/support" className="text-primary-600 font-semibold hover:underline">
                Privacy Policy
              </Link>
              .
            </span>
          </label>
          {errors.agreeTerms && (
            <p role="alert" className="text-xs text-rose-600 mt-1 flex items-center gap-1 font-medium">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> {errors.agreeTerms}
            </p>
          )}
        </div>

        <Button
          type="submit"
          size="lg"
          fullWidth
          isLoading={loading}
          loadingText="Creating account..."
          rightIcon={ArrowRight}
          className="mt-2"
        >
          Create Account
        </Button>
      </form>

      <div className="mt-6 pt-5 border-t border-slate-200/80 text-center">
        <p className="text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="text-primary-600 font-bold hover:text-primary-700 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </AuthSplitLayout>
  );
};

export default RegisterPage;
