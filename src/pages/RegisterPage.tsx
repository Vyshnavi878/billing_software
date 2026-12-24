import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  User, Mail, Phone, Building2, Briefcase, ArrowRight, AlertCircle,
  Sparkles, CheckCircle2, Shield,
} from 'lucide-react';
import {
  AuthSplitLayout,
  PasswordInput,
  PasswordStrengthMeter,
  AuthAlert,
} from '../components/auth';
import { Button } from '../components/ui';
import { useApp } from '../context/AppContext';
import { DEMO_ACCOUNTS } from '../data/demoAuthAccounts';

const BUSINESS_TYPES = [
  'Retail',
  'Wholesale',
  'Manufacturing',
  'Services',
  'Restaurant / Food',
  'E-commerce',
  'Others',
] as const;

const registerFeatures = [
  { icon: CheckCircle2, text: 'Instant GST tax invoices & thermal receipts' },
  { icon: CheckCircle2, text: 'Real-time inventory & stock alerts' },
  { icon: CheckCircle2, text: 'Customer ledger & payment reminders' },
  { icon: Shield, text: 'GSTR-1 & GSTR-3B compliant reporting' },
];

const normalizePhoneDigits = (value: string) => value.replace(/\D/g, '').slice(-10);

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { tenants, registerBusiness } = useApp();

  const [fullName, setFullName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [customBusinessType, setCustomBusinessType] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const errs: Record<string, string> = {};
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhoneDigits = normalizePhoneDigits(phone);

    if (!fullName.trim()) {
      errs.fullName = 'Full name is required';
    }

    if (!businessName.trim()) {
      errs.businessName = 'Business / store name is required';
    }

    if (!businessType) {
      errs.businessType = 'Please select a business type';
    } else if (businessType === 'Others' && !customBusinessType.trim()) {
      errs.customBusinessType = 'Please specify your business type';
    }

    if (!cleanEmail) {
      errs.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      errs.email = 'Enter a valid email address';
    } else {
      const emailExists =
        tenants.some(t => t.ownerEmail.trim().toLowerCase() === cleanEmail) ||
        DEMO_ACCOUNTS.some(acc => acc.email.trim().toLowerCase() === cleanEmail);
      if (emailExists) {
        errs.email = 'An account with this email already exists';
      }
    }

    if (!phone.trim()) {
      errs.phone = 'Mobile number is required';
    } else if (!/^\+?[\d\s-]{10,}$/.test(phone.trim()) || cleanPhoneDigits.length < 10) {
      errs.phone = 'Enter a valid 10-digit mobile number';
    } else {
      const phoneExists = tenants.some(
        t => normalizePhoneDigits(t.ownerPhone || '') === cleanPhoneDigits
      );
      if (phoneExists) {
        errs.phone = 'This mobile number is already registered';
      }
    }

    if (!password) {
      errs.password = 'Password is required';
    } else if (password.length < 8) {
      errs.password = 'Password must be at least 8 characters';
    } else if (!/[A-Z]/.test(password) || !/[a-z]/.test(password)) {
      errs.password = 'Include both uppercase and lowercase letters';
    } else if (!/\d/.test(password)) {
      errs.password = 'Include at least one number';
    } else if (!/[^A-Za-z0-9]/.test(password)) {
      errs.password = 'Include at least one special character';
    }

    if (!confirmPassword) {
      errs.confirmPassword = 'Please confirm your password';
    } else if (password !== confirmPassword) {
      errs.confirmPassword = 'Passwords do not match';
    }

    if (!agreeTerms) {
      errs.agreeTerms = 'Please accept the Terms & Conditions and Privacy Policy';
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

    const resolvedBusinessType =
      businessType === 'Others' ? customBusinessType.trim() : businessType;

    setErrors({});
    setLoading(true);

    setTimeout(() => {
      // Creates the Owner account + separate Business/Tenant record,
      // defaults role strictly to Owner, and assigns a 14-day free trial from now.
      registerBusiness({
        businessName: businessName.trim(),
        ownerName: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        businessType: resolvedBusinessType,
      });
      setLoading(false);
      navigate('/business/dashboard', { replace: true });
    }, 550);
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

        {/* Business / Store Name & Business Type */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="reg-business-name" className="block text-sm font-semibold text-slate-700 mb-1.5">
              Business / Store Name <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" aria-hidden="true" />
              <input
                id="reg-business-name"
                type="text"
                value={businessName}
                onChange={e => {
                  setBusinessName(e.target.value);
                  setErrors(prev => ({ ...prev, businessName: '' }));
                }}
                placeholder="e.g. Kumar Enterprises"
                autoComplete="organization"
                disabled={loading}
                aria-invalid={!!errors.businessName || undefined}
                className={`input-base pl-10 ${errors.businessName ? 'input-error' : ''}`}
              />
            </div>
            {errors.businessName && (
              <p role="alert" className="text-xs text-rose-600 mt-1 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> {errors.businessName}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="reg-business-type" className="block text-sm font-semibold text-slate-700 mb-1.5">
              Business Type <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Briefcase className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" aria-hidden="true" />
              <select
                id="reg-business-type"
                value={businessType}
                onChange={e => {
                  const val = e.target.value;
                  setBusinessType(val);
                  if (val !== 'Others') setCustomBusinessType('');
                  setErrors(prev => ({ ...prev, businessType: '', customBusinessType: '' }));
                }}
                disabled={loading}
                aria-invalid={!!errors.businessType || undefined}
                className={`input-base pl-10 ${errors.businessType ? 'input-error' : ''}`}
              >
                <option value="">Select business type</option>
                {BUSINESS_TYPES.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            {errors.businessType && (
              <p role="alert" className="text-xs text-rose-600 mt-1 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> {errors.businessType}
              </p>
            )}
          </div>
        </div>

        {/* Custom Business Type (shown when Others is selected) */}
        {businessType === 'Others' && (
          <div>
            <label htmlFor="reg-custom-business-type" className="block text-sm font-semibold text-slate-700 mb-1.5">
              Specify Business Type <span className="text-rose-500">*</span>
            </label>
            <input
              id="reg-custom-business-type"
              type="text"
              value={customBusinessType}
              onChange={e => {
                setCustomBusinessType(e.target.value);
                setErrors(prev => ({ ...prev, customBusinessType: '' }));
              }}
              placeholder="e.g. Clinic, Pharmacy, Boutique..."
              disabled={loading}
              aria-invalid={!!errors.customBusinessType || undefined}
              className={`input-base ${errors.customBusinessType ? 'input-error' : ''}`}
            />
            {errors.customBusinessType && (
              <p role="alert" className="text-xs text-rose-600 mt-1 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> {errors.customBusinessType}
              </p>
            )}
          </div>
        )}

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
                Terms &amp; Conditions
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
