import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  AlertCircle, Sparkles, Check, ArrowRight, ShieldCheck,
  Calendar, CreditCard, RefreshCw, Phone, Mail, HelpCircle,
  FileText, Database, Eye, CheckCircle2, X, LogOut,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ConfirmationModal } from '../components/ui';

export const SubscriptionExpiredPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    ownerSubscription,
    subscriptionPlans,
    renewOwnerSubscription,
    setReadOnlyAllowed,
    showToast,
    logout,
  } = useApp();

  const [cycle, setCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [selectedPlanId, setSelectedPlanId] = useState<string>(ownerSubscription.planId || 'plan-growth');
  const [isRenewing, setIsRenewing] = useState(false);
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const isTrialExpired =
    ownerSubscription.state === 'trial_expired' ||
    ownerSubscription.isTrial ||
    (ownerSubscription.state === 'trial' && (ownerSubscription.trialDaysRemaining ?? 0) <= 0);

  const selectedPlan = subscriptionPlans.find(p => p.id === selectedPlanId) || subscriptionPlans[1];
  const price = cycle === 'yearly' ? selectedPlan.priceYearly : selectedPlan.priceMonthly;

  const handleSubscribe = () => {
    setIsRenewing(true);
    setTimeout(() => {
      setIsRenewing(false);
      renewOwnerSubscription(selectedPlan.id, cycle);
      showToast(`Subscription activated successfully with ${selectedPlan.name} plan! Access restored.`, 'success');
      navigate('/');
    }, 900);
  };

  const handleConfirmLogout = () => {
    setShowLogoutModal(false);
    logout();
    navigate('/login');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in py-4">
      {/* Top Card: Status Header */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xl p-6 sm:p-10 relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0 shadow-sm">
              <AlertCircle className="w-7 h-7" />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                  {isTrialExpired ? 'Status: Trial Expired' : 'Status: Subscription Expired'}
                </span>
                <span className="text-xs text-slate-400 font-medium">
                  Feature Access: <strong className="text-rose-600">Restricted (Read-Only)</strong>
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                {isTrialExpired
                  ? 'Your 14-Day Free Trial Has Ended'
                  : 'Subscription Expired'}
              </h1>

              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-xl">
                {isTrialExpired
                  ? 'Your trial period is over. Choose a subscription plan to continue using billing, inventory, invoices, reports, and other business features.'
                  : `Your ${ownerSubscription.planName} plan has reached its expiry date. Choose a subscription plan to renew and continue using billing operations.`}
              </p>
            </div>
          </div>

          <div className="sm:text-right shrink-0 bg-slate-50 sm:bg-transparent p-4 sm:p-0 rounded-2xl border sm:border-0 border-slate-100">
            <div className="space-y-1 text-xs">
              <div className="flex sm:justify-end gap-2 text-slate-500">
                <span>Trial Start Date:</span>
                <strong className="text-slate-800 font-mono">
                  {ownerSubscription.trialStartDate || '2026-10-01'}
                </strong>
              </div>
              <div className="flex sm:justify-end gap-2 text-slate-500">
                <span>Trial Expiry Date:</span>
                <strong className="text-rose-600 font-mono">
                  {ownerSubscription.trialExpiryDate || ownerSubscription.expiryDate}
                </strong>
              </div>
              <div className="flex sm:justify-end gap-2 text-slate-500">
                <span>Days Remaining:</span>
                <strong className="text-rose-600 font-mono">0 days</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Access to Records Notice - Reassuring and Professional */}
        <div className="mt-8 p-4 sm:p-5 bg-slate-50 rounded-2xl border border-slate-200 flex items-start gap-3.5">
          <Database className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1.5 flex-1">
            <h4 className="font-bold text-slate-900">
              Your Business Records & Past Invoices are Completely Safe
            </h4>
            <p className="text-slate-600 leading-relaxed">
              All your historical customer invoices, product inventory data, and GST reports remain preserved and protected. You can inspect your records in read-only mode, export reports, or subscribe to resume new invoice generation and billing immediately.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setReadOnlyAllowed(!ownerSubscription.readOnlyAllowed);
                  showToast(
                    ownerSubscription.readOnlyAllowed
                      ? 'Read-only inspection paused'
                      : 'Read-only records inspection enabled',
                    'info'
                  );
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  ownerSubscription.readOnlyAllowed
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>
                  {ownerSubscription.readOnlyAllowed
                    ? 'Read-Only Mode Active (View Records)'
                    : 'Enable Read-Only Record Inspection'}
                </span>
              </button>

              {ownerSubscription.readOnlyAllowed && (
                <button
                  type="button"
                  onClick={() => navigate('/invoices')}
                  className="text-xs font-bold text-primary-600 hover:text-primary-700 underline cursor-pointer"
                >
                  Inspect Past Invoices →
                </button>
              )}

              <button
                type="button"
                onClick={() => navigate('/subscription/plans')}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-700 underline cursor-pointer"
              >
                Upgrade Plan →
              </button>
            </div>

            {/* Permitted Data Export Actions */}
            <div className="pt-3 mt-3 border-t border-slate-200/80 flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-1">
                Permitted Data Export:
              </span>
              <button
                type="button"
                onClick={() => showToast('Historical invoices exported as CSV (mock)', 'success')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-primary-600" />
                Export Invoices CSV
              </button>
              <button
                type="button"
                onClick={() => showToast('Customer ledger exported as CSV (mock)', 'success')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 cursor-pointer"
              >
                <Database className="w-3.5 h-3.5 text-indigo-600" />
                Export Customers CSV
              </button>
              <button
                type="button"
                onClick={() => showToast('GST summary exported as PDF (mock)', 'success')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                Export GST PDF
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Subscription Plans Selection Section */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-md p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Available Subscription Plans
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select monthly or yearly billing to reactivate full business features.
            </p>
          </div>

          {/* Monthly / Yearly Billing Selection */}
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-2xl border border-slate-200 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setCycle('monthly')}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                cycle === 'monthly' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
              }`}
            >
              Monthly Billing
            </button>
            <button
              type="button"
              onClick={() => setCycle('yearly')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                cycle === 'yearly' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
              }`}
            >
              <span>Yearly Billing</span>
              <span className="text-[10px] font-black bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded-full">
                -20% Save
              </span>
            </button>
          </div>
        </div>

        {/* Plan Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {subscriptionPlans.map(plan => {
            const isSelected = plan.id === selectedPlanId;
            const planPrice = cycle === 'yearly' ? plan.priceYearly : plan.priceMonthly;

            return (
              <div
                key={plan.id}
                onClick={() => setSelectedPlanId(plan.id)}
                className={`p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? 'border-primary-600 bg-primary-50/40 ring-2 ring-primary-100 shadow-md'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-900 text-sm">{plan.name}</h3>
                    {isSelected && <Check className="w-4 h-4 text-primary-600 font-bold" />}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">{plan.tag}</p>

                  <div className="mt-3">
                    <span className="text-2xl font-black text-slate-900">
                      ₹{planPrice.toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs text-slate-500"> /{cycle === 'yearly' ? 'year' : 'month'}</span>
                  </div>

                  <ul className="mt-4 space-y-1.5 text-xs text-slate-600">
                    {plan.features.slice(0, 4).map((f, i) => (
                      <li key={i} className="flex items-center gap-1.5 text-[11px]">
                        <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span className="truncate">{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5">
                  <span
                    className={`block w-full py-2 text-center text-xs font-bold rounded-xl transition-colors ${
                      isSelected
                        ? 'bg-primary-600 text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {isSelected ? '✓ Selected Plan' : 'Select Plan'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Plan Feature Comparison Table */}
        <div className="pt-4 border-t border-slate-100">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3">
            Plan Feature Comparison
          </h3>
          <div className="overflow-x-auto rounded-2xl border border-slate-200 text-xs">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold">
                  <th className="p-3">Feature</th>
                  <th className="p-3 text-center">Starter</th>
                  <th className="p-3 text-center bg-indigo-50/50">Growth (Most Popular)</th>
                  <th className="p-3 text-center">Enterprise</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-600">
                <tr>
                  <td className="p-3 font-medium">Monthly Invoices</td>
                  <td className="p-3 text-center">100</td>
                  <td className="p-3 text-center bg-indigo-50/30 font-bold text-slate-900">Unlimited</td>
                  <td className="p-3 text-center font-bold text-slate-900">Unlimited</td>
                </tr>
                <tr>
                  <td className="p-3 font-medium">Inventory Catalog</td>
                  <td className="p-3 text-center">50 Items</td>
                  <td className="p-3 text-center bg-indigo-50/30 font-bold text-slate-900">Unlimited</td>
                  <td className="p-3 text-center font-bold text-slate-900">Unlimited</td>
                </tr>
                <tr>
                  <td className="p-3 font-medium">Staff & User Logins</td>
                  <td className="p-3 text-center">1 User</td>
                  <td className="p-3 text-center bg-indigo-50/30 font-bold text-slate-900">Up to 5 Users</td>
                  <td className="p-3 text-center font-bold text-slate-900">Unlimited</td>
                </tr>
                <tr>
                  <td className="p-3 font-medium">GST Invoices & Reports</td>
                  <td className="p-3 text-center text-emerald-600 font-bold">✓ Included</td>
                  <td className="p-3 text-center bg-indigo-50/30 text-emerald-600 font-bold">✓ Included</td>
                  <td className="p-3 text-center text-emerald-600 font-bold">✓ Multi-State</td>
                </tr>
                <tr>
                  <td className="p-3 font-medium">WhatsApp Payment Reminders</td>
                  <td className="p-3 text-center text-slate-400">—</td>
                  <td className="p-3 text-center bg-indigo-50/30 text-emerald-600 font-bold">✓ Included</td>
                  <td className="p-3 text-center text-emerald-600 font-bold">✓ Automated</td>
                </tr>
                <tr>
                  <td className="p-3 font-medium">Support Level</td>
                  <td className="p-3 text-center">Email (48h)</td>
                  <td className="p-3 text-center bg-indigo-50/30">Priority Email + Chat</td>
                  <td className="p-3 text-center font-bold text-slate-900">Dedicated Manager (24/7)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Action Button Bar */}
        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Simulated instant sandbox renewal • Reactivates all billing routes</span>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto flex-wrap">
            <button
              type="button"
              onClick={() => navigate('/subscription/plans')}
              className="btn-secondary py-2.5 px-4 text-xs font-semibold flex-1 sm:flex-initial"
            >
              View Plans
            </button>

            <button
              type="button"
              disabled={isRenewing}
              onClick={handleSubscribe}
              className="btn-primary py-2.5 px-6 text-xs font-bold shadow-lg shadow-primary-600/30 flex items-center justify-center gap-2 flex-1 sm:flex-initial"
            >
              {isRenewing ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Activating...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  <span>Subscribe Now — {selectedPlan.name} (₹{price.toLocaleString('en-IN')})</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Support & Assistance Footer with Logout Option */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 bg-white rounded-2xl border border-slate-200 text-xs text-slate-500">
        <div className="flex items-center gap-4">
          <Link
            to="/support"
            className="text-primary-600 font-bold hover:underline inline-flex items-center gap-1"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Contact Support</span>
          </Link>
          <span className="text-slate-300">•</span>
          <button
            type="button"
            onClick={() => setShowSupportModal(true)}
            className="hover:text-slate-700 underline cursor-pointer"
          >
            Direct Phone / Email Assistance
          </button>
        </div>

        <div>
          <button
            type="button"
            onClick={() => setShowLogoutModal(true)}
            className="inline-flex items-center gap-1.5 text-rose-600 hover:text-rose-700 font-bold cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout Option</span>
          </button>
        </div>
      </div>

      {/* Support Modal */}
      {showSupportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-md w-full p-6 sm:p-8 space-y-5 animate-scale-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">Contact Platform Support</h3>
              <button
                type="button"
                onClick={() => setShowSupportModal(false)}
                className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              Our billing support desk is available to assist you with subscription upgrades, annual billing discounts, and invoice customization.
            </p>

            <div className="space-y-2.5 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl flex items-center gap-3">
                <Mail className="w-4 h-4 text-primary-600" />
                <div>
                  <div className="text-slate-400 text-[10px] uppercase font-bold">Email Support</div>
                  <div className="font-mono font-bold text-slate-800">support@billflow.in</div>
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl flex items-center gap-3">
                <Phone className="w-4 h-4 text-emerald-600" />
                <div>
                  <div className="text-slate-400 text-[10px] uppercase font-bold">Toll Free Phone</div>
                  <div className="font-mono font-bold text-slate-800">+91 1800 200 4567</div>
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowSupportModal(false);
                  navigate('/support');
                }}
                className="btn-primary w-1/2 py-2 text-xs font-semibold"
              >
                Open Support Ticket
              </button>
              <button
                type="button"
                onClick={() => setShowSupportModal(false)}
                className="btn-secondary w-1/2 py-2 text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Logout Confirmation Modal */}
      <ConfirmationModal
        isOpen={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        onConfirm={handleConfirmLogout}
        title="Logout from BillFlow"
        description="Are you sure you want to log out of your business owner account? You can log back in at any time to review plans and reactivate your subscription."
        confirmText="Confirm Logout"
        variant="danger"
      />
    </div>
  );
};

export default SubscriptionExpiredPage;
