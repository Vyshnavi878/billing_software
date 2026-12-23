import React, { useMemo, useState } from 'react';
import {
  Building2, User, CreditCard, ShieldCheck, CheckCircle2, Copy, AlertCircle, Sparkles,
} from 'lucide-react';
import { Modal, Button, Input, Select, Textarea } from '../ui';
import { useApp } from '../../context/AppContext';
import {
  FIXED_DURATION_PLANS,
  formatIsoDate,
  calculateSubscriptionEndDate,
} from '../../data/subscriptionPlanCatalog';
import { formatBusinessId } from '../../utils/businessId';
import type { TenantPlan } from '../../types';

export interface RegisterNewBusinessModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (businessName: string) => void;
}

const BUSINESS_TYPES = [
  'Grocery Store',
  'Supermarket',
  'Clothing Store',
  'Electronics Store',
  'Pharmacy',
  'Restaurant',
  'Bakery',
  'Hardware Store',
  'Mobile Shop',
  'Wholesale Business',
  'Other',
];

const COUNTRY_CODES = [
  { label: 'IN +91', value: '+91' },
  { label: 'US +1', value: '+1' },
  { label: 'UK +44', value: '+44' },
  { label: 'AE +971', value: '+971' },
  { label: 'SG +65', value: '+65' },
];

interface SubscriptionPlanOption {
  id: string;
  name: string;
  durationLabel: string;
  durationMonths: number;
  price: number;
  label: string;
  tenantPlan: TenantPlan;
}

const calculateEndDate = (
  startDateIso: string,
  enableFreeTrial: boolean,
  durationMonths: number
): string => calculateSubscriptionEndDate(startDateIso, durationMonths, enableFreeTrial);

export const RegisterNewBusinessModal: React.FC<RegisterNewBusinessModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { registerAdminBusiness, subscriptionPlans, showToast } = useApp();

  const planOptions = useMemo<SubscriptionPlanOption[]>(() => {
    return FIXED_DURATION_PLANS.map(opt => {
      const configured = subscriptionPlans.find(
        p => p.status !== 'archived' && p.name.trim().toLowerCase() === opt.name.toLowerCase()
      );
      const price =
        configured && typeof configured.price === 'number' && configured.price > 0
          ? configured.price
          : opt.defaultPrice;
      return {
        id: opt.id,
        name: opt.name,
        durationLabel: opt.durationLabel,
        durationMonths: opt.durationMonths,
        price,
        label: `${opt.name} – ${opt.durationLabel} – ₹${price.toLocaleString('en-IN')}`,
        tenantPlan: opt.tenantPlan,
      };
    });
  }, [subscriptionPlans]);

  // Section A: Business Information
  const [businessName, setBusinessName] = useState('');
  const [businessType, setBusinessType] = useState('Grocery Store');
  const [customBusinessType, setCustomBusinessType] = useState('');
  const [bizCountryCode, setBizCountryCode] = useState('+91');
  const [businessPhone, setBusinessPhone] = useState('');
  const [businessEmail, setBusinessEmail] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');

  // Section B: Owner Information
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerCountryCode, setOwnerCountryCode] = useState('+91');
  const [ownerPhone, setOwnerPhone] = useState('');

  // Section C: Subscription Information
  const [selectedPlanId, setSelectedPlanId] = useState<string>('standard_3m');
  const [startDate, setStartDate] = useState<string>(() => formatIsoDate(new Date()));
  const [enableFreeTrial, setEnableFreeTrial] = useState(true);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [createdInfo, setCreatedInfo] = useState<{
    businessId: string;
    businessName: string;
    ownerEmail: string;
    planLabel: string;
    durationLabel: string;
    price: number;
    startDate: string;
    endDate: string;
    isTrial: boolean;
    activationLink: string;
  } | null>(null);

  const resetForm = () => {
    setBusinessName('');
    setBusinessType('Grocery Store');
    setCustomBusinessType('');
    setBizCountryCode('+91');
    setBusinessPhone('');
    setBusinessEmail('');
    setCity('');
    setAddress('');
    setOwnerName('');
    setOwnerEmail('');
    setOwnerCountryCode('+91');
    setOwnerPhone('');
    setSelectedPlanId('standard_3m');
    setStartDate(formatIsoDate(new Date()));
    setEnableFreeTrial(true);
    setErrors({});
    setCreatedInfo(null);
    setSubmitting(false);
  };

  const handleClose = () => {
    if (submitting) return;
    resetForm();
    onClose();
  };

  const validate = (): Record<string, string> => {
    const errs: Record<string, string> = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneDigits = (p: string) => p.replace(/\D/g, '');

    if (!businessName.trim()) errs.businessName = 'Business store name is required.';
    if (!businessType) errs.businessType = 'Select a business type.';
    if (businessType === 'Other' && !customBusinessType.trim()) {
      errs.customBusinessType = 'Please enter the business type.';
    }
    if (!businessPhone.trim() || phoneDigits(businessPhone).length < 10) {
      errs.businessPhone = 'Enter a valid 10-digit business phone number.';
    }
    if (businessEmail.trim() && !emailRegex.test(businessEmail.trim())) {
      errs.businessEmail = 'Enter a valid business email address.';
    }
    if (!city.trim()) errs.city = 'City / Location is required.';

    if (!ownerName.trim()) errs.ownerName = 'Owner name is required.';
    if (!ownerEmail.trim() || !emailRegex.test(ownerEmail.trim())) {
      errs.ownerEmail = 'Enter a valid owner email address.';
    }
    if (!ownerPhone.trim() || phoneDigits(ownerPhone).length < 10) {
      errs.ownerPhone = 'Enter a valid 10-digit owner mobile number.';
    }
    if (!startDate) {
      errs.startDate = 'Subscription start date is required.';
    }

    return errs;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const resolvedType = businessType === 'Other' ? customBusinessType.trim() : businessType;
      const chosenPlan = planOptions.find(p => p.id === selectedPlanId) || planOptions[0];
      const computedEndDate = calculateEndDate(startDate, enableFreeTrial, chosenPlan.durationMonths);

      const result = await registerAdminBusiness({
        businessName: businessName.trim(),
        businessType: resolvedType,
        businessPhone: `${bizCountryCode} ${businessPhone.trim()}`,
        businessEmail: businessEmail.trim() || undefined,
        city: city.trim(),
        address: address.trim() || undefined,
        ownerName: ownerName.trim(),
        ownerEmail: ownerEmail.trim(),
        ownerPhone: `${ownerCountryCode} ${ownerPhone.trim()}`,
        plan: enableFreeTrial ? 'starter' : chosenPlan.tenantPlan,
        planId: enableFreeTrial ? 'plan-trial' : chosenPlan.id,
        planName: enableFreeTrial ? '14-Day Free Trial' : chosenPlan.name,
        durationLabel: enableFreeTrial ? '14 Days' : chosenPlan.durationLabel,
        durationMonths: enableFreeTrial ? 0 : chosenPlan.durationMonths,
        price: enableFreeTrial ? 0 : chosenPlan.price,
        startDate,
        endDate: computedEndDate,
        enableFreeTrial,
      });

      if (!result.success || !result.tenant) {
        setErrors({ general: result.error || 'Could not register business. Please try again.' });
        return;
      }

      setCreatedInfo({
        businessId: formatBusinessId(result.tenant.id),
        businessName: result.tenant.name,
        ownerEmail: result.tenant.ownerEmail,
        planLabel: enableFreeTrial ? '14-Day Free Trial' : chosenPlan.name,
        durationLabel: enableFreeTrial ? '14 Days' : chosenPlan.durationLabel,
        price: enableFreeTrial ? 0 : chosenPlan.price,
        startDate,
        endDate: computedEndDate,
        isTrial: enableFreeTrial,
        activationLink: result.activationLink || '',
      });
      onSuccess?.(result.tenant.name);
    } finally {
      setSubmitting(false);
    }
  };

  const selectedPlanMeta = planOptions.find(p => p.id === selectedPlanId) || planOptions[0];
  const calculatedEndDate = calculateEndDate(
    startDate,
    enableFreeTrial,
    selectedPlanMeta.durationMonths
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      size="xl"
      title={createdInfo ? 'Business Registered Successfully' : 'Register New Business'}
      subtitle={
        createdInfo
          ? 'The business account, owner profile, and subscription have been created.'
          : 'Create a business account, assign its owner, and configure subscription access.'
      }
      footer={
        createdInfo ? (
          <Button onClick={handleClose}>Done</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={handleClose} disabled={submitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="register-new-business-form"
              isLoading={submitting}
              loadingText="Creating Business..."
            >
              Create Business
            </Button>
          </>
        )
      }
    >
      {createdInfo ? (
        <div className="space-y-5 py-2">
          <div className="flex flex-col items-center text-center gap-2">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
            </div>
            <h4 className="text-lg font-bold text-slate-900">{createdInfo.businessName}</h4>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 font-mono text-[11px] font-bold">
              Business ID: {createdInfo.businessId}
            </span>
            <p className="text-xs text-slate-500 max-w-md">
              {createdInfo.isTrial ? (
                <>
                  Activated <strong>14-Day Free Trial</strong> ({createdInfo.startDate} to{' '}
                  <strong>{createdInfo.endDate}</strong>) · ₹0 payable now.
                </>
              ) : (
                <>
                  Assigned <strong>{createdInfo.planLabel}</strong> ({createdInfo.durationLabel}) –{' '}
                  <strong>₹{createdInfo.price.toLocaleString('en-IN')}</strong> · Valid{' '}
                  {createdInfo.startDate} to <strong>{createdInfo.endDate}</strong>.
                </>
              )}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-slate-800">
              <ShieldCheck className="w-4 h-4 text-primary-600" aria-hidden="true" />
              <span>Owner Activation Link (No Password Stored)</span>
            </div>
            <p className="text-slate-500">
              Share this simulated invitation link with <strong>{createdInfo.ownerEmail}</strong> so they can set their password and access their Owner Dashboard.
            </p>
            <div className="flex items-center gap-2 pt-1">
              <input
                type="text"
                readOnly
                value={createdInfo.activationLink}
                className="flex-1 px-3 py-2 rounded-lg bg-white border border-slate-200 font-mono text-[11px] text-slate-700"
              />
              <Button
                size="sm"
                variant="secondary"
                leftIcon={Copy}
                onClick={() => {
                  navigator.clipboard?.writeText(createdInfo.activationLink);
                  showToast('Activation link copied to clipboard', 'success');
                }}
              >
                Copy
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <form id="register-new-business-form" onSubmit={handleSubmit} className="space-y-6" noValidate>
          {errors.general && (
            <div role="alert" className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" aria-hidden="true" />
              <span>{errors.general}</span>
            </div>
          )}

          {/* Section A: Business Information */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <Building2 className="w-4 h-4 text-primary-600" aria-hidden="true" />
              <h4 className="text-sm font-bold text-slate-900">Business Information</h4>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Business Store Name"
                required
                value={businessName}
                onChange={e => {
                  setBusinessName(e.target.value);
                  setErrors(prev => ({ ...prev, businessName: '', general: '' }));
                }}
                placeholder="e.g. Apex Hardware Store"
                disabled={submitting}
                error={errors.businessName}
              />

              <Select
                label="Business Type"
                required
                value={businessType}
                onChange={e => {
                  setBusinessType(e.target.value);
                  setErrors(prev => ({ ...prev, businessType: '', customBusinessType: '' }));
                }}
                options={BUSINESS_TYPES.map(t => ({ label: t, value: t }))}
                disabled={submitting}
                error={errors.businessType}
              />
            </div>

            {businessType === 'Other' && (
              <Input
                label="Enter Business Type"
                required
                value={customBusinessType}
                onChange={e => {
                  setCustomBusinessType(e.target.value);
                  setErrors(prev => ({ ...prev, customBusinessType: '' }));
                }}
                placeholder="Specify your business type"
                disabled={submitting}
                error={errors.customBusinessType}
              />
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="biz-phone" className="block text-xs font-semibold text-slate-700">
                  Business Phone Number <span className="text-rose-500">*</span>
                </label>
                <div className="flex gap-2">
                  <select
                    aria-label="Business phone country code"
                    value={bizCountryCode}
                    onChange={e => setBizCountryCode(e.target.value)}
                    disabled={submitting}
                    className="w-24 rounded-xl border border-slate-200 bg-white px-2 py-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                  >
                    {COUNTRY_CODES.map(c => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                  <input
                    id="biz-phone"
                    type="tel"
                    value={businessPhone}
                    onChange={e => {
                      setBusinessPhone(e.target.value);
                      setErrors(prev => ({ ...prev, businessPhone: '' }));
                    }}
                    placeholder="98765 43210"
                    disabled={submitting}
                    aria-invalid={!!errors.businessPhone || undefined}
                    className={`flex-1 rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 ${
                      errors.businessPhone
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                        : 'border-slate-200 focus:border-primary-500 focus:ring-primary-500/20'
                    }`}
                  />
                </div>
                {errors.businessPhone && (
                  <p role="alert" className="text-xs text-rose-600 font-medium">{errors.businessPhone}</p>
                )}
              </div>

              <Input
                label="Business Email (Optional)"
                type="email"
                value={businessEmail}
                onChange={e => {
                  setBusinessEmail(e.target.value);
                  setErrors(prev => ({ ...prev, businessEmail: '' }));
                }}
                placeholder="billing@store.com"
                disabled={submitting}
                error={errors.businessEmail}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="City / Location"
                required
                value={city}
                onChange={e => {
                  setCity(e.target.value);
                  setErrors(prev => ({ ...prev, city: '' }));
                }}
                placeholder="e.g. Bengaluru, Karnataka"
                disabled={submitting}
                error={errors.city}
              />
              <Textarea
                label="Full Business Address (Optional)"
                rows={2}
                value={address}
                onChange={e => setAddress(e.target.value)}
                placeholder="Shop number, street, landmark, pincode"
                disabled={submitting}
              />
            </div>
          </section>

          {/* Section B: Owner Information */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <User className="w-4 h-4 text-primary-600" aria-hidden="true" />
              <h4 className="text-sm font-bold text-slate-900">Owner Information</h4>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Owner Name"
                required
                value={ownerName}
                onChange={e => {
                  setOwnerName(e.target.value);
                  setErrors(prev => ({ ...prev, ownerName: '' }));
                }}
                placeholder="e.g. Sunil Verma"
                disabled={submitting}
                error={errors.ownerName}
              />

              <Input
                label="Owner Email"
                type="email"
                required
                value={ownerEmail}
                onChange={e => {
                  setOwnerEmail(e.target.value);
                  setErrors(prev => ({ ...prev, ownerEmail: '', general: '' }));
                }}
                placeholder="owner@store.com"
                disabled={submitting}
                error={errors.ownerEmail}
              />
            </div>

            <div className="space-y-1.5 sm:max-w-md">
              <label htmlFor="owner-phone" className="block text-xs font-semibold text-slate-700">
                Owner Mobile Number <span className="text-rose-500">*</span>
              </label>
              <div className="flex gap-2">
                <select
                  aria-label="Owner mobile country code"
                  value={ownerCountryCode}
                  onChange={e => setOwnerCountryCode(e.target.value)}
                  disabled={submitting}
                  className="w-24 rounded-xl border border-slate-200 bg-white px-2 py-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                >
                  {COUNTRY_CODES.map(c => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
                <input
                  id="owner-phone"
                  type="tel"
                  value={ownerPhone}
                  onChange={e => {
                    setOwnerPhone(e.target.value);
                    setErrors(prev => ({ ...prev, ownerPhone: '' }));
                  }}
                  placeholder="98765 43210"
                  disabled={submitting}
                  aria-invalid={!!errors.ownerPhone || undefined}
                  className={`flex-1 rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 ${
                    errors.ownerPhone
                      ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                      : 'border-slate-200 focus:border-primary-500 focus:ring-primary-500/20'
                  }`}
                />
              </div>
              {errors.ownerPhone && (
                <p role="alert" className="text-xs text-rose-600 font-medium">{errors.ownerPhone}</p>
              )}
            </div>

            <div className="flex items-center gap-2 p-3 rounded-xl bg-indigo-50/60 border border-indigo-100 text-[11px] text-indigo-800">
              <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" aria-hidden="true" />
              <span>
                No password required here. A secure account activation invitation link is generated automatically for the Owner to set their own password.
              </span>
            </div>
          </section>

          {/* Section C: Subscription Information */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <CreditCard className="w-4 h-4 text-primary-600" aria-hidden="true" />
              <h4 className="text-sm font-bold text-slate-900">Subscription Information</h4>
            </div>

            {/* Separate 14-Day Free Trial Option vs Paid Subscription Plan */}
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-slate-700">Subscription Type</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setEnableFreeTrial(true)}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    enableFreeTrial
                      ? 'bg-emerald-50/70 border-emerald-400 ring-2 ring-emerald-100'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                    14-Day Free Trial
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Separate free trial period. No paid plan charged now.
                  </p>
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setEnableFreeTrial(false)}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    !enableFreeTrial
                      ? 'bg-primary-50/70 border-primary-400 ring-2 ring-primary-100'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="text-xs font-bold text-slate-900">Paid Subscription Plan</div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Assign a paid plan with fixed duration and price.
                  </p>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {!enableFreeTrial && (
                <Select
                  label="Subscription Plan"
                  required
                  value={selectedPlanId}
                  onChange={e => setSelectedPlanId(e.target.value)}
                  options={planOptions.map(p => ({ label: p.label, value: p.id }))}
                  disabled={submitting}
                />
              )}

              <Input
                label="Subscription Start Date"
                type="date"
                required
                value={startDate}
                onChange={e => {
                  setStartDate(e.target.value);
                  setErrors(prev => ({ ...prev, startDate: '' }));
                }}
                disabled={submitting}
                error={errors.startDate}
              />
            </div>

            {/* Selected Plan & Auto-Calculated End Date Summary */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <p className="text-slate-400 font-medium">Selected Plan</p>
                <p className="font-bold text-slate-900 mt-0.5">
                  {enableFreeTrial ? '14-Day Free Trial' : selectedPlanMeta.name}
                </p>
              </div>
              <div>
                <p className="text-slate-400 font-medium">Duration</p>
                <p className="font-bold text-slate-900 mt-0.5">
                  {enableFreeTrial ? '14 Days' : selectedPlanMeta.durationLabel}
                </p>
              </div>
              <div>
                <p className="text-slate-400 font-medium">Price</p>
                <p className="font-bold text-primary-700 mt-0.5">
                  {enableFreeTrial
                    ? '₹0 (Free Trial)'
                    : `₹${selectedPlanMeta.price.toLocaleString('en-IN')}`}
                </p>
              </div>
              <div>
                <p className="text-slate-400 font-medium">End Date</p>
                <p className="font-bold font-mono text-slate-900 mt-0.5">{calculatedEndDate}</p>
              </div>
            </div>
          </section>
        </form>
      )}
    </Modal>
  );
};

export default RegisterNewBusinessModal;
