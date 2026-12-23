import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2, CheckCircle2, ChevronRight, ChevronLeft,
  MapPin, ShieldCheck, Upload, X, Store, Sparkles, ArrowRight,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Button, Input, Select, Textarea } from '../components/ui';
import { AuthAlert } from '../components/auth';

const BUSINESS_TYPES = [
  { label: 'Sole Proprietorship', value: 'proprietorship' },
  { label: 'Partnership Firm', value: 'partnership' },
  { label: 'Private Limited (Pvt. Ltd.)', value: 'pvt_ltd' },
  { label: 'LLP (Limited Liability Partnership)', value: 'llp' },
  { label: 'Public Limited Company', value: 'public_ltd' },
  { label: 'One Person Company (OPC)', value: 'opc' },
];

const BUSINESS_CATEGORIES = [
  { label: 'Retail Store & Supermarket', value: 'retail' },
  { label: 'Wholesale & Distribution', value: 'wholesale' },
  { label: 'Electronics & Hardware', value: 'electronics' },
  { label: 'Apparel & Footwear', value: 'apparel' },
  { label: 'Pharmacy & Healthcare', value: 'pharmacy' },
  { label: 'Grocery & Kirana', value: 'grocery' },
  { label: 'Services & Consulting', value: 'services' },
  { label: 'Manufacturing', value: 'manufacturing' },
];

const INDIAN_STATES = [
  'Andhra Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Goa',
  'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Odisha', 'Punjab',
  'Rajasthan', 'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'Uttarakhand',
  'West Bengal',
].map(s => ({ label: s, value: s }));

const FINANCIAL_YEARS = [
  { label: 'FY 2024–25 (Apr 2024 – Mar 2025)', value: '2024-25' },
  { label: 'FY 2025–26 (Apr 2025 – Mar 2026)', value: '2025-26' },
  { label: 'FY 2026–27 (Apr 2026 – Mar 2027)', value: '2026-27' },
  { label: 'FY 2027–28 (Apr 2027 – Mar 2028)', value: '2027-28' },
];

const loadPendingRegistration = () => {
  try {
    const raw = sessionStorage.getItem('billing_pending_registration');
    return raw ? (JSON.parse(raw) as { email?: string; phone?: string }) : {};
  } catch {
    return {};
  }
};

export const OnboardingPage: React.FC = () => {
  const navigate = useNavigate();
  const { store, updateStore, updateGstSettings, updateInvoiceSettings, showToast } = useApp();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pending = loadPendingRegistration();

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Step 1: Business identity
  const [businessName, setBusinessName] = useState(store.name || '');
  const [businessType, setBusinessType] = useState('proprietorship');
  const [businessCategory, setBusinessCategory] = useState('retail');
  const [phone, setPhone] = useState(pending.phone || store.phone || '');
  const [email, setEmail] = useState(pending.email || store.email || '');
  const [logoPreview, setLogoPreview] = useState<string>(store.logo || '');

  // Step 2: Tax & Financial year
  const [isGstRegistered, setIsGstRegistered] = useState(true);
  const [gstin, setGstin] = useState(store.gstin || '');
  const [financialYear, setFinancialYear] = useState('2026-27');
  const [currency] = useState('INR (₹)');
  const [invoicePrefix, setInvoicePrefix] = useState('INV-2026-');

  // Step 3: Address & Location
  const [state, setState] = useState(store.state || 'Karnataka');
  const [city, setCity] = useState(store.city || '');
  const [address, setAddress] = useState(store.address || '');
  const [pincode, setPincode] = useState(store.pincode || '');

  const steps = [
    { num: 1, title: 'Business Info', icon: Building2 },
    { num: 2, title: 'GST & Preferences', icon: ShieldCheck },
    { num: 3, title: 'Address', icon: MapPin },
    { num: 4, title: 'Trial Activated', icon: Sparkles },
  ];

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrors(prev => ({ ...prev, logo: 'Please upload a PNG, JPG, or SVG image.' }));
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setErrors(prev => ({ ...prev, logo: 'Logo file size must be under 2 MB.' }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setLogoPreview(String(reader.result || ''));
      setErrors(prev => ({ ...prev, logo: '' }));
    };
    reader.readAsDataURL(file);
  };

  const validateStep = (targetStep: number): boolean => {
    const errs: Record<string, string> = {};

    if (targetStep === 1) {
      if (!businessName.trim()) errs.businessName = 'Business name is required';
      if (!businessType) errs.businessType = 'Select a business type';
      if (!businessCategory) errs.businessCategory = 'Select a business category';
      if (!phone.trim() || !/^\+?[\d\s-]{10,}$/.test(phone.trim())) {
        errs.phone = 'Enter a valid 10-digit mobile number';
      }
      if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        errs.email = 'Enter a valid business email address';
      }
    }

    if (targetStep === 2) {
      if (isGstRegistered) {
        const clean = gstin.trim().toUpperCase();
        if (!clean) {
          errs.gstin = 'GSTIN is required when GST registration is enabled';
        } else if (!/^[0-9A-Z]{15}$/.test(clean)) {
          errs.gstin = 'GSTIN must be exactly 15 alphanumeric characters';
        }
      }
      if (!financialYear) errs.financialYear = 'Select a financial year';
    }

    if (targetStep === 3) {
      if (!state) errs.state = 'Select your state';
      if (!city.trim()) errs.city = 'City is required';
      if (!address.trim()) errs.address = 'Business address is required';
      if (!pincode.trim() || !/^\d{6}$/.test(pincode.trim())) {
        errs.pincode = 'Enter a valid 6-digit pincode';
      }
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep(prev => Math.min(4, prev + 1));
    }
  };

  const handleBack = () => {
    setErrors({});
    setStep(prev => Math.max(1, prev - 1));
  };

  const trialStartStr = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const trialExpiryStr = new Date(Date.now() + 14 * 86400000).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

  const handleCompleteSetup = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 3) {
      if (!validateStep(3)) return;
      setSubmitting(true);
      setTimeout(() => {
        updateStore({
          name: businessName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          gstin: isGstRegistered ? gstin.trim().toUpperCase() : '',
          state,
          city: city.trim(),
          address: address.trim(),
          pincode: pincode.trim(),
          logo: logoPreview || undefined,
        });
        if (isGstRegistered) {
          updateGstSettings({
            gstin: gstin.trim().toUpperCase(),
            businessState: state,
          });
        }
        updateInvoiceSettings({ prefix: invoicePrefix.trim() || 'INV-2026-' });
        sessionStorage.removeItem('billing_pending_registration');
        setSubmitting(false);
        setStep(4);
        showToast('14-day free trial activated!', 'success');
      }, 650);
      return;
    }

    navigate('/', { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col py-8 px-4 sm:px-6 lg:px-8 font-sans">
      {/* Top Bar */}
      <div className="max-w-3xl mx-auto w-full mb-7">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-indigo-600 flex items-center justify-center text-white shadow-md">
              <Store className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <span className="text-xl font-black text-slate-900 tracking-tight">
                Bill<span className="text-primary-600">Flow</span>
              </span>
              <span className="ml-2 text-[10px] font-bold text-slate-500 bg-slate-200/70 px-2 py-0.5 rounded-full uppercase">
                Onboarding
              </span>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-50 border border-primary-100 text-primary-700 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">14-Day Free Trial Active</span>
            <span className="sm:hidden">Trial Active</span>
          </div>
        </div>

        {/* Stepper */}
        <div className="mt-7 grid grid-cols-4 gap-2 sm:gap-3">
          {steps.map(s => {
            const StepIcon = s.icon;
            const isPast = step > s.num;
            const isCurrent = step === s.num;
            return (
              <div key={s.num} className="flex flex-col items-center text-center">
                <div
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center transition-all duration-200 ${
                    isPast
                      ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20'
                      : isCurrent
                      ? 'bg-primary-600 text-white shadow-md shadow-primary-600/30 ring-4 ring-primary-100'
                      : 'bg-white border border-slate-200 text-slate-400'
                  }`}
                >
                  {isPast ? (
                    <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                  ) : (
                    <StepIcon className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
                  )}
                </div>
                <span
                  className={`mt-2 text-xs font-bold ${
                    isCurrent ? 'text-primary-700' : isPast ? 'text-slate-700' : 'text-slate-400'
                  }`}
                >
                  {s.title}
                </span>
              </div>
            );
          })}
        </div>

        <div className="w-full bg-slate-200 h-1.5 rounded-full mt-4 overflow-hidden">
          <div
            className="bg-primary-600 h-full transition-all duration-300"
            style={{ width: `${(step / 4) * 100}%` }}
          />
        </div>
      </div>

      {/* Main Card */}
      <div className="max-w-3xl mx-auto w-full flex-1">
        <form
          onSubmit={handleCompleteSetup}
          className="bg-white rounded-3xl border border-slate-200/80 shadow-xl p-6 sm:p-10"
          noValidate
        >
          {/* STEP 1: Business Info & Logo */}
          {step === 1 && (
            <div className="space-y-5 animate-fade-in">
              <div>
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  Business Information
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Tell us about your business so we can personalize your invoices and reports.
                </p>
              </div>

              {/* Logo Upload */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden shrink-0 shadow-sm">
                  {logoPreview ? (
                    <img src={logoPreview} alt="Business logo preview" className="w-full h-full object-contain" />
                  ) : (
                    <Building2 className="w-7 h-7 text-slate-400" aria-hidden="true" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-slate-800">Business Logo (Optional)</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    PNG, JPG, or SVG up to 2 MB. Displayed on your GST invoices and receipts.
                  </p>
                  <div className="flex items-center gap-2 mt-2.5">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/svg+xml,image/webp"
                      onChange={handleLogoChange}
                      className="hidden"
                      aria-label="Upload business logo"
                    />
                    <Button
                      size="sm"
                      variant="secondary"
                      leftIcon={Upload}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      {logoPreview ? 'Replace Logo' : 'Upload Logo'}
                    </Button>
                    {logoPreview && (
                      <Button
                        size="sm"
                        variant="ghost"
                        leftIcon={X}
                        onClick={() => {
                          setLogoPreview('');
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                  {errors.logo && (
                    <p role="alert" className="text-xs text-rose-600 mt-1.5 font-medium">
                      {errors.logo}
                    </p>
                  )}
                </div>
              </div>

              <Input
                label="Business Name"
                required
                value={businessName}
                onChange={e => {
                  setBusinessName(e.target.value);
                  setErrors(prev => ({ ...prev, businessName: '' }));
                }}
                placeholder="e.g. Kumar Enterprises"
                error={errors.businessName}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Business Type"
                  required
                  value={businessType}
                  onChange={e => setBusinessType(e.target.value)}
                  options={BUSINESS_TYPES}
                  error={errors.businessType}
                />
                <Select
                  label="Business Category"
                  required
                  value={businessCategory}
                  onChange={e => setBusinessCategory(e.target.value)}
                  options={BUSINESS_CATEGORIES}
                  error={errors.businessCategory}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Mobile Number"
                  type="tel"
                  required
                  value={phone}
                  onChange={e => {
                    setPhone(e.target.value);
                    setErrors(prev => ({ ...prev, phone: '' }));
                  }}
                  placeholder="+91 98765 43210"
                  error={errors.phone}
                />
                <Input
                  label="Business Email"
                  type="email"
                  required
                  value={email}
                  onChange={e => {
                    setEmail(e.target.value);
                    setErrors(prev => ({ ...prev, email: '' }));
                  }}
                  placeholder="billing@yourstore.in"
                  error={errors.email}
                />
              </div>
            </div>
          )}

          {/* STEP 2: GST & Financial Year */}
          {step === 2 && (
            <div className="space-y-5 animate-fade-in">
              <div>
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  GST &amp; Financial Year
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Configure tax compliance and your active accounting period.
                </p>
              </div>

              {/* GST Registered Toggle */}
              <div className="p-4 sm:p-5 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">GST Registered Business</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Enable this if your business has a valid 15-character GSTIN for tax invoicing.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isGstRegistered}
                    aria-label="GST Registered"
                    onClick={() => {
                      setIsGstRegistered(prev => !prev);
                      setErrors(prev => ({ ...prev, gstin: '' }));
                    }}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200
                      focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40
                      ${isGstRegistered ? 'bg-primary-600' : 'bg-slate-300'}`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200
                        ${isGstRegistered ? 'translate-x-5' : 'translate-x-0'}`}
                    />
                  </button>
                </div>

                {isGstRegistered && (
                  <div className="pt-3 border-t border-slate-200/80 animate-fade-in">
                    <Input
                      label="GSTIN"
                      required
                      value={gstin}
                      onChange={e => {
                        setGstin(e.target.value.toUpperCase());
                        setErrors(prev => ({ ...prev, gstin: '' }));
                      }}
                      placeholder="29AABCK1234L1Z5"
                      maxLength={15}
                      hint="15-character Goods and Services Tax Identification Number"
                      className="font-mono uppercase tracking-wider"
                      error={errors.gstin}
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Select
                  label="Financial Year"
                  required
                  value={financialYear}
                  onChange={e => setFinancialYear(e.target.value)}
                  options={FINANCIAL_YEARS}
                  error={errors.financialYear}
                />
                <Input label="Default Currency" value={currency} disabled />
                <Input
                  label="Invoice Prefix"
                  value={invoicePrefix}
                  onChange={e => setInvoicePrefix(e.target.value.toUpperCase())}
                  placeholder="INV-2026-"
                  className="font-mono uppercase"
                />
              </div>

              <AuthAlert variant="info">
                You can update GST rates, tax schemes, and invoice prefixes anytime later from <strong>Settings</strong>.
              </AuthAlert>
            </div>
          )}

          {/* STEP 3: Address & Location */}
          {step === 3 && (
            <div className="space-y-5 animate-fade-in">
              <div>
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  Business Address
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  This address appears on your tax invoices and determines intra-state vs inter-state GST.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="State"
                  required
                  value={state}
                  onChange={e => {
                    setState(e.target.value);
                    setErrors(prev => ({ ...prev, state: '' }));
                  }}
                  options={INDIAN_STATES}
                  error={errors.state}
                />

                <Input
                  label="City"
                  required
                  value={city}
                  onChange={e => {
                    setCity(e.target.value);
                    setErrors(prev => ({ ...prev, city: '' }));
                  }}
                  placeholder="e.g. Bengaluru"
                  error={errors.city}
                />
              </div>

              <Textarea
                label="Address"
                required
                rows={3}
                value={address}
                onChange={e => {
                  setAddress(e.target.value);
                  setErrors(prev => ({ ...prev, address: '' }));
                }}
                placeholder="Shop number, street name, building, landmark"
                error={errors.address}
              />

              <div className="sm:max-w-[200px]">
                <Input
                  label="Pincode"
                  required
                  value={pincode}
                  onChange={e => {
                    setPincode(e.target.value.replace(/\D/g, '').slice(0, 6));
                    setErrors(prev => ({ ...prev, pincode: '' }));
                  }}
                  placeholder="560001"
                  maxLength={6}
                  inputMode="numeric"
                  className="font-mono"
                  error={errors.pincode}
                />
              </div>
            </div>
          )}

          {/* STEP 4: Trial Activation Welcome Screen */}
          {step === 4 && (
            <div className="text-center py-4 space-y-5 animate-fade-in">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
                <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
              </div>

              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-50 border border-primary-100 text-primary-700 text-xs font-bold">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  14-Day Free Trial Activated
                </span>
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight pt-1">
                  Welcome to BillFlow Pro!
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
                  <strong>{businessName || 'Your business'}</strong> is all set up with the Growth Plan free trial.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md mx-auto text-left p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                <div>
                  <p className="text-slate-400">Trial Start Date</p>
                  <p className="font-bold text-slate-900 mt-0.5">{trialStartStr}</p>
                </div>
                <div>
                  <p className="text-slate-400">Trial Expiry Date</p>
                  <p className="font-bold text-primary-700 mt-0.5">{trialExpiryStr}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-md mx-auto text-left text-xs text-slate-700">
                {[
                  'Unlimited GST invoicing',
                  'Inventory & stock tracking',
                  'Customer & supplier ledgers',
                  'GSTR-1 & GSTR-3B reports',
                ].map(feat => (
                  <div key={feat} className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-slate-100">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span className="font-medium">{feat}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="flex items-center justify-between pt-6 mt-8 border-t border-slate-100">
            {step > 1 && step < 4 ? (
              <Button variant="secondary" leftIcon={ChevronLeft} onClick={handleBack} disabled={submitting}>
                Back
              </Button>
            ) : (
              <div />
            )}

            {step < 3 ? (
              <Button rightIcon={ChevronRight} onClick={handleNext}>
                Save and Continue
              </Button>
            ) : step === 3 ? (
              <Button
                type="submit"
                size="lg"
                isLoading={submitting}
                loadingText="Activating trial..."
                rightIcon={ArrowRight}
              >
                Save &amp; Activate Trial
              </Button>
            ) : (
              <Button
                type="submit"
                size="lg"
                rightIcon={ArrowRight}
              >
                Continue to Dashboard
              </Button>
            )}
          </div>
        </form>
      </div>

      <p className="max-w-3xl mx-auto w-full text-center text-xs text-slate-400 mt-7">
        © 2026 BillFlow Pro · Complete Billing &amp; POS Platform
      </p>
    </div>
  );
};

export default OnboardingPage;
