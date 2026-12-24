import React, { useState, useMemo } from 'react';
import {
  CreditCard, Sparkles, CheckCircle2, AlertTriangle, Clock,
  ArrowRight, Shield, Zap, Receipt, Tag, RefreshCw, X,
  Calendar, Check, AlertCircle, FileText, ChevronRight,
  TrendingUp, Download, Eye,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  StatusBadge, StatCard, ConfirmationModal, DataTable,
} from '../components/ui';
import { getRemainingTrialDays, getTrialReminderTier } from '../utils/trialUtils';
import type { SubscriptionPlan, AdminSubscriptionPayment, SubscriptionStatus } from '../types';

const getPlanPrice = (plan: SubscriptionPlan): number => plan.price ?? plan.priceMonthly;
const getPlanDuration = (plan: SubscriptionPlan): string =>
  plan.durationLabel || (plan.durationMonths ? `${plan.durationMonths} Month${plan.durationMonths > 1 ? 's' : ''}` : 'Fixed Term');

const DEFAULT_INCLUDED_FEATURES = [
  'All BillFlow Cloud features included',
  'Unlimited invoices and customers',
  'Complete inventory and GST reports',
  'Full multi-user staff access',
];

export const SubscriptionPage: React.FC = () => {
  const {
    subscriptionPlans, adminSubscriptionPayments, adminCoupons, invoices, products,
    showToast, store, ownerSubscription,
    renewOwnerSubscription, cancelOwnerSubscription, processMockPayment,
  } = useApp();

  // Single source of truth: actual plans configured in Super Admin → Subscription Plans
  const availablePlans = subscriptionPlans;

  // Active subscription state synced with global store
  const [currentPlanId, setCurrentPlanId] = useState<string>(() => {
    const exact = subscriptionPlans.find(p => p.id === ownerSubscription.planId);
    if (exact) return exact.id;
    const norm = (ownerSubscription.planName || '').toLowerCase();
    const byName = subscriptionPlans.find(p => norm.includes(p.name.toLowerCase()));
    return byName?.id || subscriptionPlans[1]?.id || subscriptionPlans[0]?.id || '';
  });
  const [subStatus, setSubStatus] = useState<SubscriptionStatus>(
    ownerSubscription.state === 'expiring_soon' ? 'active' :
    ownerSubscription.state === 'expired_restricted' || ownerSubscription.state === 'trial_expired' || ownerSubscription.state === 'grace_period' ? 'expired' :
    (ownerSubscription.state as SubscriptionStatus)
  );
  const [autoRenew, setAutoRenew] = useState(true);
  const [scheduledDowngrade, setScheduledDowngrade] = useState<{
    planId: string;
    planName: string;
    effectiveDate: string;
  } | null>(() => {
    try {
      const raw = localStorage.getItem('billflow_scheduled_downgrade');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  // Renewal reminder calculation (7d / 3d / 1d before expiry)
  const remainingPaidDays = useMemo(
    () => getRemainingTrialDays(ownerSubscription.expiryDate),
    [ownerSubscription.expiryDate]
  );
  const renewalReminderTier = useMemo(
    () => (subStatus === 'active' ? getTrialReminderTier(remainingPaidDays) : 'none'),
    [subStatus, remainingPaidDays]
  );

  // Modals
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [checkoutPlan, setCheckoutPlan] = useState<SubscriptionPlan | null>(null);
  const [checkoutCycle, setCheckoutCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountPercent: number; discountAmount: number } | null>(null);
  const [couponError, setCouponError] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'net_banking'>('upi');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  // Result & Confirmation Modals
  const [showResultModal, setShowResultModal] = useState(false);
  const [paymentResult, setPaymentResult] = useState<{
    reference: string;
    amount: number;
    planName: string;
    outcome: 'success' | 'failure' | 'cancelled';
    message?: string;
  } | null>(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showRenewModal, setShowRenewModal] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState<AdminSubscriptionPayment | null>(null);

  // Mock checkout card fields
  const [cardNumber, setCardNumber] = useState('4242 •••• •••• 4242');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvv, setCardCvv] = useState('888');
  const [upiId, setUpiId] = useState('rajesh@okhdfcbank');

  // Currently active plan object from Super Admin configuration
  const currentPlan = availablePlans.find(p => p.id === currentPlanId) || availablePlans[1] || availablePlans[0];
  const currentPlanPrice = currentPlan ? getPlanPrice(currentPlan) : 0;
  const currentPlanDuration = currentPlan ? getPlanDuration(currentPlan) : '—';

  // Calculate order summary for checkout
  const basePrice = checkoutPlan ? getPlanPrice(checkoutPlan) : 0;

  const discountValue = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const taxableAmount = Math.max(0, basePrice - discountValue);
  const gstAmount = Math.round(taxableAmount * 0.18);
  const totalPayable = taxableAmount + gstAmount;

  // Tenant's SaaS subscription payments (separate from store customer invoices!)
  const ownerSubscriptionPayments = useMemo(() => {
    return adminSubscriptionPayments.filter(
      p => p.tenantId === 'BUS-0001' || p.tenantId === 'tenant-1' || p.tenantName.toLowerCase().includes('kumar')
    );
  }, [adminSubscriptionPayments]);

  const handleApplyCoupon = () => {
    if (!couponCode.trim()) {
      setCouponError('Please enter a coupon code');
      return;
    }
    const clean = couponCode.trim().toUpperCase();
    const matched = adminCoupons.find(c => c.code.toUpperCase() === clean && c.status === 'active');

    if (matched) {
      let disc = 0;
      if (matched.discountType === 'percentage') {
        disc = Math.round((basePrice * matched.discountValue) / 100);
      } else {
        disc = Math.min(basePrice, matched.discountValue);
      }
      setAppliedCoupon({
        code: matched.code,
        discountPercent: matched.discountType === 'percentage' ? matched.discountValue : Math.round((disc / basePrice) * 100),
        discountAmount: disc,
      });
      setCouponError('');
      showToast(`Coupon ${matched.code} applied successfully!`, 'success');
    } else if (clean === 'SAVE20' || clean === 'WELCOME20') {
      const disc = Math.round(basePrice * 0.2);
      setAppliedCoupon({
        code: clean,
        discountPercent: 20,
        discountAmount: disc,
      });
      setCouponError('');
      showToast(`Coupon ${clean} applied! 20% discount granted.`, 'success');
    } else {
      setCouponError('Invalid or expired coupon code. Try SAVE20');
      setAppliedCoupon(null);
    }
  };

  const handleInitiateUpgrade = (plan: SubscriptionPlan) => {
    if (plan.status === 'inactive' || plan.status === 'archived') {
      showToast('This plan is currently inactive and cannot be purchased.', 'error');
      return;
    }
    const targetPrice = getPlanPrice(plan);
    if (currentPlan && targetPrice < currentPlanPrice && subStatus === 'active') {
      const effectiveDate = ownerSubscription.expiryDate || 'next renewal date';
      const next = { planId: plan.id, planName: plan.name, effectiveDate };
      setScheduledDowngrade(next);
      localStorage.setItem('billflow_scheduled_downgrade', JSON.stringify(next));
      showToast(`Downgrade to ${plan.name} scheduled for ${effectiveDate}. Current plan stays active until then.`, 'info');
      return;
    }
    setCheckoutPlan(plan);
    setCheckoutCycle(plan.durationMonths && plan.durationMonths >= 12 ? 'yearly' : 'monthly');
    setAppliedCoupon(null);
    setCouponCode('');
    setCouponError('');
    setShowCheckoutModal(true);
  };

  const handleExecutePayment = async (outcome: 'success' | 'failure' | 'cancelled' = 'success') => {
    if (!checkoutPlan) return;
    setIsProcessingPayment(true);
    setTimeout(async () => {
      const res = await processMockPayment({
        planId: checkoutPlan.id,
        cycle: checkoutCycle,
        simulateOutcome: outcome,
        paymentMethod,
      });

      setIsProcessingPayment(false);
      setShowCheckoutModal(false);

      if (outcome === 'success') {
        setCurrentPlanId(checkoutPlan.id);
        setSubStatus('active');
        setScheduledDowngrade(null);
        localStorage.removeItem('billflow_scheduled_downgrade');
      } else if (outcome === 'failure') {
        setSubStatus('past_due');
      }

      setPaymentResult({
        reference: res.reference || `SUB-PAY-${Math.floor(100000 + Math.random() * 900000)}`,
        amount: totalPayable,
        planName: checkoutPlan.name,
        outcome,
        message: res.message,
      });
      setShowResultModal(true);
    }, 900);
  };

  const handleConfirmCancel = () => {
    setShowCancelModal(false);
    setSubStatus('cancelled');
    setAutoRenew(false);
    cancelOwnerSubscription();
  };

  const handleConfirmRenew = () => {
    setShowRenewModal(false);
    setSubStatus('active');
    renewOwnerSubscription();
  };

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Top Banner: Current Subscription Status */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-800 relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-96 bg-radial from-indigo-500/20 to-transparent pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-white text-xs font-bold border border-white/20">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>{currentPlan.name}</span>
              </span>

              <StatusBadge status={subStatus} size="sm" />

              <span className="text-xs text-slate-300 font-medium">
                Duration: <span className="font-bold text-white">{currentPlanDuration}</span>
              </span>
              <span className="text-xs text-slate-300 font-medium">
                Auto-Renewal: <span className="font-bold text-white">{autoRenew ? 'On' : 'Off'}</span>
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              {store.name} Subscription
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed">
              Started: <span className="font-bold text-white">{ownerSubscription.startDate}</span> · Expiry / Renewal: <span className="font-bold text-white">{ownerSubscription.expiryDate}</span> · Amount Paid: <span className="font-bold text-white">₹{currentPlanPrice.toLocaleString('en-IN')}</span>
            </p>
            {(renewalReminderTier === '7d' || renewalReminderTier === '3d' || renewalReminderTier === '1d') && (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-semibold">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Renewal reminder: {remainingPaidDays} {remainingPaidDays === 1 ? 'day' : 'days'} left before expiry. Renew early to avoid interruption.
                </span>
              </div>
            )}
            {subStatus === 'past_due' && (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-200 text-xs font-semibold">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Last renewal payment failed (Past Due).</span>
                <button
                  type="button"
                  onClick={() => currentPlan && handleInitiateUpgrade(currentPlan)}
                  className="underline font-bold text-white cursor-pointer"
                >
                  Retry Payment
                </button>
              </div>
            )}
            {scheduledDowngrade && (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-indigo-500/20 border border-indigo-300/40 text-indigo-100 text-xs font-semibold">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Scheduled downgrade to <strong>{scheduledDowngrade.planName}</strong> on {scheduledDowngrade.effectiveDate}.
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setScheduledDowngrade(null);
                    localStorage.removeItem('billflow_scheduled_downgrade');
                    showToast('Scheduled downgrade cancelled.', 'info');
                  }}
                  className="underline font-bold text-white cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 flex-wrap shrink-0">
            {subStatus === 'active' && (
              <>
                <button
                  type="button"
                  onClick={() => setShowRenewModal(true)}
                  className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-600/30 transition-all cursor-pointer flex items-center gap-2"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Renew Early</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowCancelModal(true)}
                  className="px-4 py-2.5 bg-white/10 hover:bg-rose-500/20 text-slate-200 hover:text-rose-300 rounded-xl text-xs font-semibold border border-white/10 transition-all cursor-pointer"
                >
                  Cancel Plan
                </button>
              </>
            )}

            {subStatus === 'cancelled' && (
              <button
                type="button"
                onClick={() => handleInitiateUpgrade(currentPlan)}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/30 transition-all cursor-pointer flex items-center gap-2"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Reactivate Subscription</span>
              </button>
            )}

          </div>
        </div>

        {/* Dynamic Quota Metrics Bars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8 pt-6 border-t border-white/10">
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-400">Invoice Usage</span>
              <span className="font-bold text-white">
                {invoices.length} / {currentPlan.maxInvoices === 'Unlimited' ? 'Unlimited' : `${currentPlan.maxInvoices} invoices`}
              </span>
            </div>
            <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
              <div
                className="bg-primary-500 h-full rounded-full"
                style={{ width: currentPlan.maxInvoices === 'Unlimited' ? '15%' : `${Math.min(100, Math.round((invoices.length / currentPlan.maxInvoices) * 100))}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-400">Product Usage</span>
              <span className="font-bold text-white">
                {products.length} / {currentPlan.maxProducts === 'Unlimited' ? 'Unlimited' : `${currentPlan.maxProducts.toLocaleString('en-IN')} products`}
              </span>
            </div>
            <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
              <div
                className="bg-indigo-400 h-full rounded-full"
                style={{ width: currentPlan.maxProducts === 'Unlimited' ? '12%' : `${Math.min(100, Math.round((products.length / currentPlan.maxProducts) * 100))}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-400">Staff Usage</span>
              <span className="font-bold text-white">
                1 / {currentPlan?.maxUsers ? `${currentPlan.maxUsers} staff users` : 'Unlimited'}
              </span>
            </div>
            <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
              <div
                className="bg-emerald-400 h-full rounded-full"
                style={{ width: currentPlan?.maxUsers ? `${Math.min(100, Math.round((1 / currentPlan.maxUsers) * 100))}%` : '10%' }}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-400">Storage Usage</span>
              <span className="font-bold text-white">0.4 GB / Unlimited</span>
            </div>
            <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
              <div className="bg-violet-400 h-full rounded-full" style={{ width: '10%' }} />
            </div>
          </div>
        </div>
      </div>

      {/* Subscription Plans Section (Synced with Super Admin → Subscription Plans) */}
      <div className="space-y-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Subscription Plans &amp; Pricing
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Fixed-duration plans synchronized directly with BillFlow Cloud Platform configuration.
          </p>
        </div>

        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {availablePlans.map(plan => {
            const isCurrent = plan.id === currentPlan?.id;
            const isInactive = plan.status === 'inactive' || plan.status === 'archived';
            const price = getPlanPrice(plan);
            const duration = getPlanDuration(plan);
            const featuresList = plan.features && plan.features.length > 0 ? plan.features : DEFAULT_INCLUDED_FEATURES;

            return (
              <div
                key={plan.id}
                className={`relative rounded-3xl p-5 flex flex-col justify-between transition-all duration-200 ${
                  isCurrent
                    ? 'bg-white border-2 border-primary-600 shadow-xl ring-4 ring-primary-50'
                    : plan.popular
                    ? 'bg-white border-2 border-indigo-500/80 shadow-lg'
                    : 'bg-white border border-slate-200 shadow-xs hover:border-slate-300'
                }`}
              >
                {isCurrent && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary-600 text-white text-[10px] font-black uppercase tracking-wider px-3 py-0.5 rounded-full shadow-md whitespace-nowrap">
                    Current Plan
                  </div>
                )}
                {!isCurrent && plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-[10px] font-black uppercase tracking-wider px-3 py-0.5 rounded-full shadow-md whitespace-nowrap">
                    Most Popular
                  </div>
                )}

                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-black text-slate-900">{plan.name}</h3>
                      <p className="text-[11px] font-semibold text-primary-600 mt-0.5">{duration}</p>
                    </div>
                    <StatusBadge status={isInactive ? 'inactive' : 'active'} size="sm" withDot={false} />
                  </div>
                  {plan.description && (
                    <p className="text-[11px] text-slate-500 mt-2 leading-snug">{plan.description}</p>
                  )}

                  <div className="mt-4 pb-4 border-b border-slate-100">
                    <div className="flex items-baseline gap-1">
                      <span className="text-2xl font-black text-slate-900 font-mono">
                        ₹{price.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400 font-medium mt-0.5">
                      Total for {duration}
                    </p>
                  </div>

                  <div className="py-4 space-y-2">
                    <p className="text-[10px] font-bold text-slate-900 uppercase tracking-wider">
                      Included Features:
                    </p>
                    <ul className="space-y-1.5 text-[11px] text-slate-600">
                      {featuresList.map((feat, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100">
                  {isCurrent ? (
                    <div className="w-full py-2 px-3 rounded-xl bg-primary-50 text-primary-700 text-[11px] font-bold text-center border border-primary-200">
                      Active Plan
                    </div>
                  ) : isInactive ? (
                    <div className="w-full py-2 px-3 rounded-xl bg-slate-100 text-slate-400 text-[11px] font-bold text-center">
                      Unavailable
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleInitiateUpgrade(plan)}
                      className={`w-full py-2 px-3 rounded-xl text-[11px] font-bold text-center transition-all cursor-pointer shadow-sm ${
                        plan.popular
                          ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/20'
                          : 'bg-slate-900 hover:bg-slate-800 text-white'
                      }`}
                    >
                      {price > currentPlanPrice ? 'Upgrade' : 'Downgrade'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Plan Comparison Table (All 5 Super Admin Plans) */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-900">Plan Comparison</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Compare duration, total price, included features, and status across all configured plans. The 14-day Free Trial is managed separately by Super Admin.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="table-base text-xs">
            <thead>
              <tr>
                <th>Plan Name</th>
                <th>Subscription Duration</th>
                <th className="text-right">Total Price (₹)</th>
                <th>Included Features</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {availablePlans.map(plan => (
                <tr key={plan.id}>
                  <td className="font-bold text-slate-900">
                    {plan.name}
                    {plan.popular && (
                      <span className="ml-2 text-[10px] font-bold bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded-full">
                        Popular
                      </span>
                    )}
                  </td>
                  <td className="text-slate-700 font-medium">{getPlanDuration(plan)}</td>
                  <td className="text-right font-mono font-bold text-slate-900">
                    ₹{getPlanPrice(plan).toLocaleString('en-IN')}
                  </td>
                  <td className="text-slate-600 text-[11px]">
                    {(plan.features && plan.features.length > 0 ? plan.features : DEFAULT_INCLUDED_FEATURES).join(' · ')}
                  </td>
                  <td>
                    <StatusBadge status={plan.status === 'inactive' || plan.status === 'archived' ? 'inactive' : 'active'} size="sm" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Platform Subscription Payment History (Distinct from shop customer payments!) */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900">
                SaaS Subscription Payment History
              </h2>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                Platform Billing
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Receipts and billing statements for your BillFlow SaaS platform subscription.
            </p>
          </div>
        </div>

        {ownerSubscriptionPayments.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200/80 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-3">Payment Reference</th>
                  <th className="py-3 px-3">Plan Tier</th>
                  <th className="py-3 px-3">Billing Cycle</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3">Amount</th>
                  <th className="py-3 px-3">Method</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Tax Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ownerSubscriptionPayments.map(payment => (
                  <tr key={payment.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-3 font-mono font-bold text-slate-800">
                      {payment.reference}
                    </td>
                    <td className="py-3.5 px-3 font-medium text-slate-700">
                      {payment.planName}
                    </td>
                    <td className="py-3.5 px-3 text-slate-500 capitalize">
                      {payment.billingCycle}
                    </td>
                    <td className="py-3.5 px-3 text-slate-600">
                      {payment.date}
                    </td>
                    <td className="py-3.5 px-3 font-bold text-slate-900">
                      ₹{payment.amount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-3 uppercase text-slate-500 font-medium">
                      {payment.method}
                    </td>
                    <td className="py-3.5 px-3">
                      <StatusBadge
                        status={payment.status === 'succeeded' ? 'completed' : payment.status}
                        label={
                          payment.status === 'succeeded'
                            ? 'Successful'
                            : payment.status === 'refunded'
                            ? 'Refunded'
                            : payment.status === 'failed'
                            ? 'Failed'
                            : 'Pending'
                        }
                        size="sm"
                      />
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => setShowReceiptModal(payment)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-primary-600 hover:text-primary-700 hover:bg-primary-50 rounded-lg transition-colors cursor-pointer"
                      >
                        <Receipt className="w-3.5 h-3.5" />
                        <span>View Receipt</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-100">
            <Receipt className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-xs font-bold text-slate-700">No past subscription invoices found</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Your charges will appear here once renewals or upgrades are billed.
            </p>
          </div>
        )}
      </div>

      {/* ─── MODAL 1: Mock Checkout Screen ─────────────────────────────────── */}
      {showCheckoutModal && checkoutPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-xl w-full p-6 sm:p-8 space-y-6 animate-scale-in my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Upgrade to {checkoutPlan.name} Plan
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Complete mock checkout to unlock premium billing features.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCheckoutModal(false)}
                className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Clear Simulation Warning */}
            <div className="p-3.5 bg-amber-50 rounded-2xl border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Demonstration Payment Sandbox</p>
                <p className="text-[11px] text-amber-700 mt-0.5">
                  No real card details or banking credentials are collected. No real money will be charged.
                </p>
              </div>
            </div>

            {/* Coupon Entry */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Have a Promo / Coupon Code?
              </label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Tag className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={couponCode}
                    onChange={e => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="e.g. SAVE20, DIWALI50"
                    className="input-base pl-10 text-xs font-mono uppercase"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0"
                >
                  Apply
                </button>
              </div>
              {couponError && (
                <p className="text-xs text-rose-600 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> {couponError}
                </p>
              )}
              {appliedCoupon && (
                <p className="text-xs text-emerald-600 font-bold mt-1 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Coupon {appliedCoupon.code} applied: ₹{appliedCoupon.discountAmount} off!
                </p>
              )}
            </div>

            {/* Order Summary */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-2 text-xs">
              <div className="flex items-center justify-between text-slate-600">
                <span>{checkoutPlan.name} Plan ({checkoutCycle})</span>
                <span className="font-semibold text-slate-900">₹{basePrice.toLocaleString('en-IN')}</span>
              </div>
              {appliedCoupon && (
                <div className="flex items-center justify-between text-emerald-600 font-medium">
                  <span>Discount ({appliedCoupon.code})</span>
                  <span>-₹{discountValue.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-slate-600">
                <span>GST (18%)</span>
                <span>₹{gstAmount.toLocaleString('en-IN')}</span>
              </div>
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-sm font-black text-slate-900">
                <span>Total Amount Payable</span>
                <span className="text-primary-600 text-base">₹{totalPayable.toLocaleString('en-IN')}</span>
              </div>
            </div>

            {/* Simulated Payment Method Selector */}
            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Select Payment Simulator
              </label>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'upi', label: 'UPI / QR Code' },
                  { id: 'card', label: 'Credit/Debit Card' },
                  { id: 'net_banking', label: 'Net Banking' },
                ].map(m => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id as any)}
                    className={`py-2 px-3 text-xs font-bold rounded-xl border text-center transition-all cursor-pointer ${
                      paymentMethod === m.id
                        ? 'border-primary-600 bg-primary-50 text-primary-700'
                        : 'border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {paymentMethod === 'upi' && (
                <div className="p-3 bg-white rounded-xl border border-slate-200 text-xs space-y-2">
                  <label className="block font-semibold text-slate-700">Virtual Payment Address (VPA)</label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={e => setUpiId(e.target.value)}
                    className="input-base text-xs font-mono"
                  />
                  <p className="text-[11px] text-slate-400">Scan & pay with Google Pay, PhonePe, or Paytm simulator</p>
                </div>
              )}

              {paymentMethod === 'card' && (
                <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700">Card Number</label>
                    <input
                      type="text"
                      value={cardNumber}
                      onChange={e => setCardNumber(e.target.value)}
                      className="input-base text-xs font-mono"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700">Expiry</label>
                      <input
                        type="text"
                        value={cardExpiry}
                        onChange={e => setCardExpiry(e.target.value)}
                        className="input-base text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700">CVV</label>
                      <input
                        type="password"
                        value={cardCvv}
                        onChange={e => setCardCvv(e.target.value)}
                        className="input-base text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>
              )}

              {paymentMethod === 'net_banking' && (
                <div className="p-3 bg-white rounded-xl border border-slate-200 text-xs">
                  <label className="block font-semibold text-slate-700 mb-1">Select Bank</label>
                  <select className="input-base text-xs">
                    <option>HDFC Bank (Instant Sandbox)</option>
                    <option>State Bank of India</option>
                    <option>ICICI Bank</option>
                    <option>Axis Bank</option>
                  </select>
                </div>
              )}
            </div>

            {/* Actions & Simulation Trigger Bar */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700">Choose Simulation Outcome:</span>
                <span className="text-[11px] text-slate-400">Sandbox Test Environment</span>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-2.5">
                <button
                  type="button"
                  disabled={isProcessingPayment}
                  onClick={() => handleExecutePayment('success')}
                  className="btn-primary w-full sm:flex-1 py-2.5 text-xs font-bold shadow-lg shadow-primary-600/30 flex items-center justify-center gap-2"
                >
                  {isProcessingPayment ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Simulating Payment...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                      <span>Pay ₹{totalPayable.toLocaleString('en-IN')} (Simulate Success)</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={isProcessingPayment}
                  onClick={() => handleExecutePayment('failure')}
                  className="px-3.5 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition-all cursor-pointer w-full sm:w-auto"
                  title="Simulate a payment gateway card decline"
                >
                  Simulate Failure
                </button>

                <button
                  type="button"
                  disabled={isProcessingPayment}
                  onClick={() => handleExecutePayment('cancelled')}
                  className="btn-secondary py-2.5 px-4 text-xs font-semibold w-full sm:w-auto"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── MODAL 2: Payment Result Screen (Success, Failure, Cancelled) ───── */}
      {showResultModal && paymentResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-md w-full p-8 text-center space-y-5 animate-scale-in">
            {paymentResult.outcome === 'success' && (
              <>
                <div className="w-16 h-16 rounded-3xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20">
                  <CheckCircle2 className="w-8 h-8" />
                </div>

                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                    Payment Succeeded
                  </span>
                  <h3 className="text-xl font-black text-slate-900 tracking-tight mt-2">
                    {paymentResult.planName} Plan Active!
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Your simulated payment of <span className="font-bold text-slate-800">₹{paymentResult.amount.toLocaleString('en-IN')}</span> has been successfully recorded. All business operations are restored.
                  </p>
                </div>

                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-left text-xs space-y-1.5 font-mono">
                  <div className="flex justify-between text-slate-500">
                    <span>Reference ID:</span>
                    <span className="font-bold text-slate-800">{paymentResult.reference}</span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Date:</span>
                    <span className="text-slate-800">{new Date().toISOString().split('T')[0]}</span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Status:</span>
                    <span className="text-emerald-600 font-bold">Settled (Sandbox Paid)</span>
                  </div>
                </div>

                <div className="pt-2 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowResultModal(false);
                      window.location.href = '/';
                    }}
                    className="btn-primary w-full py-2.5 text-xs font-bold shadow-md shadow-primary-600/20 flex items-center justify-center gap-1.5"
                  >
                    <span>Go to Business Dashboard</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      showToast('Tax invoice receipt generated (demo)', 'info');
                    }}
                    className="btn-secondary w-full py-2.5 text-xs font-semibold gap-1.5"
                  >
                    <Download className="w-4 h-4 text-slate-500" />
                    <span>Download Tax Invoice Receipt</span>
                  </button>
                </div>
              </>
            )}

            {paymentResult.outcome === 'failure' && (
              <>
                <div className="w-16 h-16 rounded-3xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-lg shadow-rose-500/20">
                  <AlertCircle className="w-8 h-8" />
                </div>

                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200">
                    Payment Declined
                  </span>
                  <h3 className="text-xl font-black text-slate-900 tracking-tight mt-2">
                    Payment Failed
                  </h3>
                  <p className="text-xs text-rose-600 mt-1 font-medium">
                    The simulated transaction was declined by the sandbox gateway.
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Your subscription was <strong className="text-slate-800">NOT activated</strong> and business features remain restricted.
                  </p>
                </div>

                <div className="bg-rose-50/50 p-4 rounded-2xl border border-rose-100 text-left text-xs space-y-1.5 font-mono text-rose-900">
                  <div className="flex justify-between">
                    <span>Reference ID:</span>
                    <span className="font-bold">{paymentResult.reference}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Reason:</span>
                    <span className="font-bold text-rose-700">Simulated Card Declined</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Account Status:</span>
                    <span className="font-bold text-rose-700">Unactivated / Restricted</span>
                  </div>
                </div>

                <div className="pt-2 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowResultModal(false);
                      setShowCheckoutModal(true);
                    }}
                    className="btn-primary w-full py-2.5 text-xs font-bold"
                  >
                    Try Again with Another Method
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowResultModal(false)}
                    className="btn-secondary w-full py-2.5 text-xs font-semibold"
                  >
                    Close & Return to Plans
                  </button>
                </div>
              </>
            )}

            {paymentResult.outcome === 'cancelled' && (
              <>
                <div className="w-16 h-16 rounded-3xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto shadow-lg shadow-amber-500/20">
                  <Clock className="w-8 h-8" />
                </div>

                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                    Payment Cancelled
                  </span>
                  <h3 className="text-xl font-black text-slate-900 tracking-tight mt-2">
                    Checkout Process Cancelled
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    You chose to cancel the simulated checkout. No changes were made and your subscription remains unactivated.
                  </p>
                </div>

                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-left text-xs space-y-1 font-mono text-slate-600">
                  <div className="flex justify-between">
                    <span>Plan:</span>
                    <span className="font-bold text-slate-800">{paymentResult.planName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Status:</span>
                    <span className="font-bold text-amber-700">Cancelled by User</span>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setShowResultModal(false)}
                    className="btn-secondary w-full py-2.5 text-xs font-semibold"
                  >
                    Back to Subscription Plans
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ─── MODAL 3: Tax Receipt Viewer ─────────────────────────────────── */}
      {showReceiptModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-lg w-full p-6 sm:p-8 space-y-5 animate-scale-in">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-primary-600" />
                <h3 className="font-bold text-slate-900 text-base">Tax Invoice Receipt</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowReceiptModal(null)}
                className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/70 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Invoice Reference:</span>
                <span className="font-mono font-bold text-slate-800">{showReceiptModal.reference}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Billed To:</span>
                <span className="font-bold text-slate-800">{showReceiptModal.tenantName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Platform Provider:</span>
                <span className="text-slate-800 font-medium">BillFlow Cloud Technologies Pvt Ltd</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Provider GSTIN:</span>
                <span className="font-mono text-slate-800">29AABCB9876Q1Z9</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Plan & Cycle:</span>
                <span className="text-slate-800 font-semibold">{showReceiptModal.planName} ({showReceiptModal.billingCycle})</span>
              </div>
              <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-sm">
                <span>Amount Paid:</span>
                <span className="text-primary-600">₹{showReceiptModal.amount.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  showToast('Receipt printed / saved (demo)', 'success');
                  setShowReceiptModal(null);
                }}
                className="btn-primary py-2 px-4 text-xs font-bold gap-1.5"
              >
                <Download className="w-4 h-4" />
                <span>Save PDF Receipt</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modals */}
      <ConfirmationModal
        isOpen={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        onConfirm={handleConfirmCancel}
        title="Cancel Subscription?"
        description={`Are you sure you want to cancel your BillFlow subscription? Your store will retain access until ${ownerSubscription.expiryDate}, after which access will be restricted.`}
        confirmText="Confirm Cancellation"
        variant="danger"
      />

      <ConfirmationModal
        isOpen={showRenewModal}
        onClose={() => setShowRenewModal(false)}
        onConfirm={handleConfirmRenew}
        title="Renew Subscription Early"
        description="Renewing now will extend your current billing cycle by another term. No immediate card charge is triggered in this sandbox demonstration."
        confirmText="Renew Plan"
        variant="info"
      />
    </div>
  );
};

export default SubscriptionPage;
