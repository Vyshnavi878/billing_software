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
import type { SubscriptionPlan, AdminSubscriptionPayment, SubscriptionStatus } from '../types';

interface OwnerTier {
  id: string;
  name: 'Basic' | 'Standard' | 'Premium';
  tag: string;
  priceMonthly: number;
  priceYearly: number;
  popular?: boolean;
  maxInvoices: number | 'Unlimited';
  maxProducts: number | 'Unlimited';
  maxUsers: number;
  storageGb: number;
  gstReports: string;
  whatsapp: boolean;
  support: string;
  features: string[];
}

const calcYearly = (monthly: number) => Math.round(monthly * 12 * 0.8);

const OWNER_TIERS: OwnerTier[] = [
  {
    id: 'plan-basic',
    name: 'Basic',
    tag: 'Essential billing for small shops',
    priceMonthly: 999,
    priceYearly: calcYearly(999),
    maxInvoices: 100,
    maxProducts: 50,
    maxUsers: 1,
    storageGb: 1,
    gstReports: 'Basic',
    whatsapp: false,
    support: 'Email',
    features: [
      '100 monthly invoices',
      '50 products',
      '1 staff user',
      '1 GB cloud storage',
      'Basic GST reports',
      'WhatsApp sharing: Not Included',
      'Email support',
    ],
  },
  {
    id: 'plan-standard',
    name: 'Standard',
    tag: 'Best for growing retail & GST stores',
    priceMonthly: 2499,
    priceYearly: calcYearly(2499),
    popular: true,
    maxInvoices: 'Unlimited',
    maxProducts: 5000,
    maxUsers: 5,
    storageGb: 10,
    gstReports: 'Full GSTR-1 & GSTR-3B',
    whatsapp: true,
    support: 'Chat & Email',
    features: [
      'Unlimited monthly invoices',
      '5,000 products',
      '5 staff users',
      '10 GB cloud storage',
      'Full GSTR-1 & GSTR-3B reports',
      'WhatsApp invoice sharing included',
      'Chat & Email support',
    ],
  },
  {
    id: 'plan-premium',
    name: 'Premium',
    tag: 'High-volume multi-staff businesses',
    priceMonthly: 5999,
    priceYearly: calcYearly(5999),
    maxInvoices: 'Unlimited',
    maxProducts: 'Unlimited',
    maxUsers: 50,
    storageGb: 100,
    gstReports: 'Full reports & Audit Export',
    whatsapp: true,
    support: 'Dedicated Support',
    features: [
      'Unlimited monthly invoices',
      'Unlimited products',
      '50 staff users',
      '100 GB cloud storage',
      'Full reports & Audit Export',
      'WhatsApp invoice sharing included',
      'Dedicated support',
    ],
  },
];

export const SubscriptionPage: React.FC = () => {
  const {
    adminSubscriptionPayments, adminCoupons, invoices, products,
    showToast, store, ownerSubscription,
    renewOwnerSubscription, cancelOwnerSubscription, processMockPayment,
  } = useApp();

  // Map any legacy planId to the exact 3 tiers
  const resolveInitialTierId = (planId?: string) => {
    const id = (planId || '').toLowerCase();
    if (id.includes('basic') || id.includes('starter')) return 'plan-basic';
    if (id.includes('premium') || id.includes('enterprise') || id.includes('annual') || id.includes('3year')) return 'plan-premium';
    return 'plan-standard';
  };

  // Active subscription state synced with global store
  const [currentPlanId, setCurrentPlanId] = useState<string>(() => resolveInitialTierId(ownerSubscription.planId));
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>(ownerSubscription.billingCycle || 'monthly');
  const [subStatus, setSubStatus] = useState<SubscriptionStatus>(
    ownerSubscription.state === 'expiring_soon' ? 'active' :
    ownerSubscription.state === 'grace_period' ? 'past_due' :
    ownerSubscription.state === 'expired_restricted' || ownerSubscription.state === 'trial_expired' ? 'expired' :
    (ownerSubscription.state as SubscriptionStatus)
  );
  const [autoRenew, setAutoRenew] = useState(true);

  // Modals
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [checkoutPlan, setCheckoutPlan] = useState<OwnerTier | null>(null);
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

  // Currently selected plan object (strictly from the 3 tiers)
  const currentPlan = OWNER_TIERS.find(p => p.id === currentPlanId) || OWNER_TIERS[1];

  // Calculate order summary for checkout
  const basePrice = checkoutPlan
    ? checkoutCycle === 'yearly'
      ? checkoutPlan.priceYearly
      : checkoutPlan.priceMonthly
    : 0;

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

  const handleInitiateUpgrade = (plan: OwnerTier) => {
    setCheckoutPlan(plan);
    setCheckoutCycle(billingCycle);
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
        setBillingCycle(checkoutCycle);
        setSubStatus('active');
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
                Billing: <span className="capitalize font-bold text-white">{billingCycle}</span>
              </span>
              <span className="text-xs text-slate-300 font-medium">
                Auto-Renewal: <span className="font-bold text-white">{autoRenew ? 'On' : 'Off'}</span>
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              {store.name} Subscription
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed">
              Started: <span className="font-bold text-white">{ownerSubscription.startDate}</span> · Next Renewal: <span className="font-bold text-white">{ownerSubscription.expiryDate}</span> · Amount Paid: <span className="font-bold text-white">₹{(billingCycle === 'yearly' ? currentPlan.priceYearly : currentPlan.priceMonthly).toLocaleString('en-IN')}</span>
            </p>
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
              <span className="font-bold text-white">1 / {currentPlan.maxUsers} staff users</span>
            </div>
            <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
              <div
                className="bg-emerald-400 h-full rounded-full"
                style={{ width: `${Math.min(100, Math.round((1 / currentPlan.maxUsers) * 100))}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-400">Storage Usage</span>
              <span className="font-bold text-white">0.4 GB / {currentPlan.storageGb} GB</span>
            </div>
            <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
              <div
                className="bg-violet-400 h-full rounded-full"
                style={{ width: `${Math.min(100, Math.round((0.4 / currentPlan.storageGb) * 100))}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Subscription Plans Comparison Section */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Subscription Plans & Pricing
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Choose the tier that matches your store volume. Upgrade or downgrade anytime.
            </p>
          </div>

          {/* Monthly / Yearly Toggle */}
          <div className="inline-flex items-center p-1.5 bg-slate-100 rounded-2xl border border-slate-200 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                billingCycle === 'monthly'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Monthly Billing
            </button>

            <button
              type="button"
              onClick={() => setBillingCycle('yearly')}
              className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                billingCycle === 'yearly'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <span>Yearly Billing</span>
              <span className="bg-emerald-100 text-emerald-800 text-[10px] font-black px-1.5 py-0.5 rounded-full">
                SAVE 20%
              </span>
            </button>
          </div>
        </div>

        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {OWNER_TIERS.map(plan => {
            const isCurrent = plan.id === currentPlanId;
            const price = billingCycle === 'yearly' ? plan.priceYearly : plan.priceMonthly;
            const periodLabel = billingCycle === 'yearly' ? '/year' : '/month';

            return (
              <div
                key={plan.id}
                className={`relative rounded-3xl p-6 sm:p-7 flex flex-col justify-between transition-all duration-200 ${
                  isCurrent
                    ? 'bg-white border-2 border-primary-600 shadow-xl ring-4 ring-primary-50'
                    : plan.popular
                    ? 'bg-white border-2 border-indigo-500/80 shadow-lg'
                    : 'bg-white border border-slate-200 shadow-xs hover:border-slate-300'
                }`}
              >
                {/* Popular or Current Badge */}
                {isCurrent && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-primary-600 text-white text-[11px] font-black uppercase tracking-wider px-3.5 py-0.5 rounded-full shadow-md">
                    Current Active Plan
                  </div>
                )}
                {!isCurrent && plan.popular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-[11px] font-black uppercase tracking-wider px-3.5 py-0.5 rounded-full shadow-md">
                    Most Popular
                  </div>
                )}

                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-black text-slate-900">{plan.name}</h3>
                      <p className="text-xs text-slate-500 mt-0.5 leading-snug">{plan.tag}</p>
                    </div>
                  </div>

                  <div className="mt-5 pb-5 border-b border-slate-100">
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl sm:text-4xl font-black text-slate-900">
                        ₹{price.toLocaleString('en-IN')}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">{periodLabel}</span>
                    </div>
                    {billingCycle === 'yearly' && (
                      <p className="text-[11px] text-emerald-600 font-bold mt-1">
                        Billed annually (Equivalent to ₹{Math.round(price / 12)}/mo)
                      </p>
                    )}
                  </div>

                  {/* Feature list */}
                  <div className="py-5 space-y-3">
                    <p className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                      Included Features:
                    </p>
                    <ul className="space-y-2.5 text-xs text-slate-600">
                      {plan.features.map((feat, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Plan Action CTA */}
                <div className="pt-4 border-t border-slate-100">
                  {isCurrent ? (
                    <div className="w-full py-2.5 px-4 rounded-xl bg-primary-50 text-primary-700 text-xs font-bold text-center border border-primary-200">
                      Active on your account
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleInitiateUpgrade(plan)}
                      className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold text-center transition-all cursor-pointer shadow-sm ${
                        plan.popular
                          ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/20'
                          : 'bg-slate-900 hover:bg-slate-800 text-white'
                      }`}
                    >
                      {plan.priceMonthly > currentPlan.priceMonthly ? 'Upgrade to ' : 'Downgrade to '}
                      {plan.name}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Plan Feature Comparison Table */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-900">Plan Feature Comparison</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Compare limits and features across Free Trial, Basic, Standard, and Premium tiers.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="table-base text-xs">
            <thead>
              <tr>
                <th>Feature</th>
                <th>Free Trial (14 Days)</th>
                <th>Basic</th>
                <th>Standard</th>
                <th>Premium</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['Monthly Invoices', '14-Day Trial Limit', '100', 'Unlimited', 'Unlimited'],
                ['Products', '500', '50', '5,000', 'Unlimited'],
                ['Staff Users', '3', '1', '5', '50'],
                ['Cloud Storage', '2 GB', '1 GB', '10 GB', '100 GB'],
                ['GST Reports', 'Basic', 'Basic', 'Full GSTR-1 and GSTR-3B', 'Full reports and Audit Export'],
                ['WhatsApp Invoice Sharing', 'Included', 'Not Included', 'Included', 'Included'],
                ['Support', 'Email', 'Email', 'Chat and Email', 'Dedicated Support'],
              ].map(([feat, trial, basic, std, prem]) => (
                <tr key={feat}>
                  <td className="font-bold text-slate-900">{feat}</td>
                  <td className="text-slate-600">{trial}</td>
                  <td className="text-slate-600">{basic}</td>
                  <td className="font-semibold text-primary-700">{std}</td>
                  <td className="font-semibold text-slate-900">{prem}</td>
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
        description="Are you sure you want to cancel your BillFlow subscription? Your store will retain full access until 15 November 2026, after which your account will transition to read-only mode."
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
