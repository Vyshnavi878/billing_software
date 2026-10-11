import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Zap, ArrowRight, Mail, Lock, Phone, User, Building2,
  CheckCircle2, AlertCircle, Shield, Sparkles, Eye, EyeOff,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { registerBusiness, showToast } = useApp();

  const [businessName, setBusinessName] = useState('');
  const [businessType, setBusinessType] = useState('retail');
  const [ownerName, setOwnerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(true);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!businessName.trim()) errs.businessName = 'Business name is required';
    if (!ownerName.trim()) errs.ownerName = 'Owner name is required';
    if (!email.trim()) {
      errs.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errs.email = 'Enter a valid email address';
    }
    if (!phone.trim()) {
      errs.phone = 'Phone number is required';
    } else if (!/^\+?[\d\s-]{10,}$/.test(phone)) {
      errs.phone = 'Enter a valid 10-digit phone number';
    }
    if (!password) {
      errs.password = 'Password is required';
    } else if (password.length < 6) {
      errs.password = 'Password must be at least 6 characters';
    }
    if (password !== confirmPassword) {
      errs.confirmPassword = 'Passwords do not match';
    }
    if (!agreeTerms) {
      errs.agreeTerms = 'You must agree to the Terms of Service';
    }
    return errs;
  };

  const handleFillDemo = () => {
    setBusinessName('Shree Ganesh Traders');
    setBusinessType('retail');
    setOwnerName('Ganesh Sharma');
    setEmail('ganesh@ganeshtraders.in');
    setPhone('+91 98765 12345');
    setPassword('demoPass123');
    setConfirmPassword('demoPass123');
    setAgreeTerms(true);
    setErrors({});
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setLoading(true);
    setTimeout(() => {
      // Register business and assign 14-day free trial automatically in centralized mock state
      registerBusiness({
        businessName,
        ownerName,
        email,
        phone,
        businessType,
      });

      setLoading(false);
      navigate('/onboarding');
    }, 700);
  };

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Left panel - Branding */}
      <div className="hidden lg:flex lg:w-[48%] xl:w-[45%] bg-gradient-to-br from-slate-900 via-primary-950 to-indigo-950 relative overflow-hidden flex-col justify-between p-12 text-white">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-32 -left-32 w-96 h-96 bg-primary-600/25 rounded-full blur-3xl" />
          <div className="absolute -bottom-24 -right-24 w-80 h-80 bg-indigo-600/25 rounded-full blur-3xl" />
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:44px_44px]" />
        </div>

        {/* Logo */}
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-primary-400 to-indigo-500 flex items-center justify-center shadow-2xl shadow-primary-600/40">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="text-2xl font-black text-white tracking-tight">Bill</span>
              <span className="text-2xl font-black text-primary-400 tracking-tight">Flow</span>
              <span className="ml-2 text-xs font-semibold text-slate-400 bg-white/10 px-2 py-0.5 rounded-full">PRO</span>
            </div>
          </div>
        </div>

        {/* Value Prop */}
        <div className="relative z-10 space-y-6 my-auto py-8">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary-500/10 border border-primary-500/20 text-primary-300 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>14-Day Free Trial • No Credit Card Required</span>
          </div>

          <h2 className="text-3xl xl:text-4xl font-black leading-tight text-white">
            Start billing & managing your shop in minutes
          </h2>

          <p className="text-slate-300 text-sm leading-relaxed max-w-md">
            Join thousands of retail stores, wholesalers, and service businesses across India growing with BillFlow.
          </p>

          <div className="space-y-3.5 pt-2">
            {[
              'Instant GST tax invoices & thermal receipt prints',
              'Barcode scanner & real-time inventory tracking',
              'Customer ledger & automated WhatsApp payment reminders',
              'GSTR-1 & GSTR-3B compliant tax reporting',
            ].map((item, idx) => (
              <div key={idx} className="flex items-center gap-3 text-sm text-slate-200">
                <div className="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                </div>
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Footer info */}
        <div className="relative z-10 border-t border-white/10 pt-4 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-emerald-400" />
            <span>Secure 256-bit encryption</span>
          </div>
          <span>v2.4 Production Ready</span>
        </div>
      </div>

      {/* Right panel - Registration Form */}
      <div className="flex-1 flex flex-col justify-center px-6 sm:px-12 lg:px-14 xl:px-20 py-10 overflow-y-auto">
        <div className="max-w-xl w-full mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                Create Business Account
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Get started with your free 14-day trial today
              </p>
            </div>

            <button
              type="button"
              onClick={handleFillDemo}
              className="px-3 py-1.5 text-xs font-semibold bg-primary-50 text-primary-700 hover:bg-primary-100 rounded-xl border border-primary-200 transition-colors cursor-pointer"
            >
              Demo Fill
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Business Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Business / Store Name *
                </label>
                <div className="relative">
                  <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={businessName}
                    onChange={e => {
                      setBusinessName(e.target.value);
                      setErrors(prev => ({ ...prev, businessName: '' }));
                    }}
                    placeholder="e.g. Kumar Electronics"
                    className={`input-base pl-10 text-sm ${errors.businessName ? 'input-error' : ''}`}
                  />
                </div>
                {errors.businessName && (
                  <p className="text-xs text-rose-600 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> {errors.businessName}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Business Type
                </label>
                <select
                  value={businessType}
                  onChange={e => setBusinessType(e.target.value)}
                  className="input-base text-sm"
                >
                  <option value="retail">Retail Store & POS</option>
                  <option value="wholesale">Wholesale & Distribution</option>
                  <option value="pharmacy">Pharmacy & Healthcare</option>
                  <option value="electronics">Electronics & Hardware</option>
                  <option value="apparel">Apparel & Footwear</option>
                  <option value="services">Services & Consulting</option>
                </select>
              </div>
            </div>

            {/* Owner Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Owner Full Name *
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={ownerName}
                    onChange={e => {
                      setOwnerName(e.target.value);
                      setErrors(prev => ({ ...prev, ownerName: '' }));
                    }}
                    placeholder="e.g. Rajesh Kumar"
                    className={`input-base pl-10 text-sm ${errors.ownerName ? 'input-error' : ''}`}
                  />
                </div>
                {errors.ownerName && (
                  <p className="text-xs text-rose-600 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> {errors.ownerName}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Phone Number *
                </label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={e => {
                      setPhone(e.target.value);
                      setErrors(prev => ({ ...prev, phone: '' }));
                    }}
                    placeholder="+91 98765 43210"
                    className={`input-base pl-10 text-sm ${errors.phone ? 'input-error' : ''}`}
                  />
                </div>
                {errors.phone && (
                  <p className="text-xs text-rose-600 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> {errors.phone}
                  </p>
                )}
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Work Email Address *
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={e => {
                    setEmail(e.target.value);
                    setErrors(prev => ({ ...prev, email: '' }));
                  }}
                  placeholder="rajesh@yourstore.com"
                  className={`input-base pl-10 text-sm ${errors.email ? 'input-error' : ''}`}
                />
              </div>
              {errors.email && (
                <p className="text-xs text-rose-600 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> {errors.email}
                </p>
              )}
            </div>

            {/* Passwords */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Password *
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={e => {
                      setPassword(e.target.value);
                      setErrors(prev => ({ ...prev, password: '' }));
                    }}
                    placeholder="Min 6 characters"
                    className={`input-base pl-10 pr-10 text-sm ${errors.password ? 'input-error' : ''}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(p => !p)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-xs text-rose-600 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> {errors.password}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Confirm Password *
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={e => {
                      setConfirmPassword(e.target.value);
                      setErrors(prev => ({ ...prev, confirmPassword: '' }));
                    }}
                    placeholder="Confirm password"
                    className={`input-base pl-10 text-sm ${errors.confirmPassword ? 'input-error' : ''}`}
                  />
                </div>
                {errors.confirmPassword && (
                  <p className="text-xs text-rose-600 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> {errors.confirmPassword}
                  </p>
                )}
              </div>
            </div>

            {/* Terms checkbox */}
            <div className="pt-2">
              <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={e => {
                    setAgreeTerms(e.target.checked);
                    setErrors(prev => ({ ...prev, agreeTerms: '' }));
                  }}
                  className="rounded border-slate-300 text-primary-600 focus:ring-primary-500 mt-0.5"
                />
                <span>
                  I agree to the BillFlow SaaS Terms of Service and Privacy Policy. I understand that this is a simulated frontend application.
                </span>
              </label>
              {errors.agreeTerms && (
                <p className="text-xs text-rose-600 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> {errors.agreeTerms}
                </p>
              )}
            </div>

            {/* Submit button */}
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full h-11 text-sm font-bold mt-4 shadow-lg shadow-primary-600/20"
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Creating Business Account...</span>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-2">
                  <span>Create Account & Setup Shop</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              )}
            </button>
          </form>

          {/* Links */}
          <div className="mt-6 pt-6 border-t border-slate-200/80 text-center">
            <p className="text-xs text-slate-500">
              Already have an account?{' '}
              <Link to="/login" className="text-primary-600 font-bold hover:underline">
                Sign in to your shop
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
