import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Clock, AlertTriangle, AlertCircle, Sparkles,
  RefreshCw, ArrowRight, ShieldAlert,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const SubscriptionStatusBanner: React.FC = () => {
  const {
    ownerSubscription,
    renewOwnerSubscription,
  } = useApp();

  const navigate = useNavigate();
  const location = useLocation();

  const {
    state,
    planName,
    expiryDate,
    trialStartDate,
    trialExpiryDate,
    trialDaysRemaining = 0,
    paidThroughDate,
  } = ownerSubscription;

  // Don't show on admin routes
  if (location.pathname.startsWith('/admin')) {
    return null;
  }

  const effectiveTrialExpiry = trialExpiryDate || expiryDate;

  return (
    <div className="w-full shrink-0 border-b transition-all duration-200">
      {/* ── Main Contextual Banner based on state ────────────────────────── */}

      {/* 1. Trial State - 4 Tiers of Reminders */}
      {state === 'trial' && (
        <>
          {/* Tier 1: > 7 days remaining (Standard trial status) */}
          {trialDaysRemaining > 7 && (
            <div className="bg-gradient-to-r from-indigo-900 via-primary-900 to-indigo-950 text-white px-4 py-2.5 text-xs">
              <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />
                  <span className="font-bold flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    14-Day Free Trial:
                  </span>
                  <span className="text-slate-200">
                    You have <strong className="text-white">{trialDaysRemaining} days remaining</strong> (Trial period: {trialStartDate || 'Day 1'} to {effectiveTrialExpiry}). All billing features are active.
                  </span>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => navigate('/subscription')}
                    className="inline-flex items-center gap-1 px-3 py-1 bg-white hover:bg-slate-100 text-indigo-950 rounded-lg font-bold shadow-xs transition-all cursor-pointer"
                  >
                    <span>Choose Plan</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Tier 2: 7 days or fewer (> 3 days) (Visible reminder with Choose Plan button) */}
          {trialDaysRemaining <= 7 && trialDaysRemaining > 3 && (
            <div className="bg-gradient-to-r from-amber-700 via-amber-800 to-amber-900 text-white px-4 py-2.5 text-xs border-b border-amber-600/40">
              <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-300 shrink-0" />
                  <span className="font-black uppercase tracking-wider text-[10px] bg-amber-400/20 text-amber-200 border border-amber-400/30 px-2 py-0.5 rounded-full">
                    7 Days or Fewer Left
                  </span>
                  <span>
                    Your free trial expires in <strong>{trialDaysRemaining} days</strong> on <strong>{effectiveTrialExpiry}</strong>. Choose a plan to prevent interruption to GST billing & inventory.
                  </span>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => navigate('/subscription')}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 bg-amber-300 hover:bg-amber-200 text-amber-950 rounded-lg font-black shadow-sm transition-all cursor-pointer"
                  >
                    <span>Choose Plan</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Tier 3: 3 days or fewer (> 1 day) (Prominent renewal reminder) */}
          {trialDaysRemaining <= 3 && trialDaysRemaining > 1 && (
            <div className="bg-gradient-to-r from-orange-600 via-amber-600 to-orange-700 text-white px-4 py-2.5 text-xs shadow-md">
              <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-200 shrink-0 animate-bounce" />
                  <span className="font-black uppercase tracking-wider text-[10px] bg-white/20 px-2.5 py-0.5 rounded-full border border-white/40">
                    Action Required • {trialDaysRemaining} Days Remaining
                  </span>
                  <span className="font-medium">
                    Trial ending soon! Only <strong>{trialDaysRemaining} days remaining</strong> (ends {effectiveTrialExpiry}). Choose a subscription to keep invoice generation and inventory active.
                  </span>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => navigate('/subscription')}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-white hover:bg-slate-100 text-orange-800 rounded-lg font-black shadow-md transition-all cursor-pointer"
                  >
                    <span>Choose Plan Now</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Tier 4: 1 day remaining (Final reminder with expiry date) */}
          {trialDaysRemaining === 1 && (
            <div className="bg-gradient-to-r from-rose-700 via-red-600 to-rose-800 text-white px-4 py-2.5 text-xs shadow-lg animate-pulse-subtle">
              <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-white shrink-0 animate-spin-once" />
                  <span className="font-black uppercase tracking-wider text-[10px] bg-white text-rose-700 px-2.5 py-0.5 rounded-full">
                    Final Day of Free Trial
                  </span>
                  <span>
                    Final reminder: Your 14-day free trial expires today/tomorrow on <strong>{effectiveTrialExpiry}</strong>! Select a plan now to avoid lock-out.
                  </span>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => navigate('/subscription')}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-white hover:bg-slate-100 text-rose-800 rounded-lg font-black shadow-md transition-all cursor-pointer"
                  >
                    <span>Select Plan Immediately</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* 2. Trial Expired State (Tier 5: Expired Free Trial) */}
      {state === 'trial_expired' && (
        <div className="bg-gradient-to-r from-rose-950 via-red-950 to-rose-950 text-rose-100 px-4 py-2.5 text-xs font-medium border-b border-rose-800 shadow-md">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span className="font-black uppercase tracking-wider text-[10px] bg-rose-500/20 text-rose-300 border border-rose-500/30 px-2 py-0.5 rounded-full">
                Free Trial Expired
              </span>
              <span>
                Your 14-Day Free Trial ended on <strong>{effectiveTrialExpiry}</strong>. Business operations are restricted. Existing records remain safely preserved in read-only mode.
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => navigate('/subscription/required')}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded-lg font-bold transition-all cursor-pointer shadow-md"
              >
                <span>View Plans & Subscribe</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Expiring Soon State (Paid Plan) */}
      {state === 'expiring_soon' && (
        <div className="bg-amber-500 text-slate-950 px-4 py-2.5 text-xs font-medium border-b border-amber-600/40">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-slate-950 shrink-0" />
              <span className="font-black uppercase tracking-wider text-[10px] bg-slate-950 text-amber-300 px-2 py-0.5 rounded-full">
                Renewal Due Soon
              </span>
              <span>
                Your <strong>{planName}</strong> subscription renews on <strong>{expiryDate}</strong>. Ensure continuous access to GST invoicing.
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => navigate('/subscription')}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-950 hover:bg-slate-900 text-amber-300 rounded-lg font-bold transition-all cursor-pointer shadow-xs"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Renew Subscription</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Grace Period removed — immediately show Expired / Restricted state */}
      {(state === 'expired_restricted' || state === 'grace_period') && (
        <div className="bg-rose-950 text-rose-100 px-4 py-2.5 text-xs font-medium border-b border-rose-800">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span className="font-black uppercase tracking-wider text-[10px] bg-rose-500/20 text-rose-300 border border-rose-500/30 px-2 py-0.5 rounded-full">
                Subscription Expired
              </span>
              <span>
                Your paid subscription expired on <strong>{expiryDate}</strong>. Business operation actions are restricted until renewed.
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => navigate('/subscription/required')}
                className="inline-flex items-center gap-1 px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded-lg font-bold transition-all cursor-pointer shadow-md"
              >
                <span>View Renewal Options</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. Cancelled State */}
      {state === 'cancelled' && (
        <div className="bg-slate-800 text-slate-200 px-4 py-2 text-xs border-b border-slate-700">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>
                Subscription scheduled for cancellation. Access paid through <strong className="text-white">{paidThroughDate || '15 November 2026'}</strong>.
              </span>
            </div>

            <button
              type="button"
              onClick={() => renewOwnerSubscription()}
              className="inline-flex items-center gap-1 text-primary-400 hover:text-primary-300 font-bold underline cursor-pointer"
            >
              <span>Reactivate Plan</span>
            </button>
          </div>
        </div>
      )}

      {/* 7. Suspended State */}
      {state === 'suspended' && (
        <div className="bg-red-900 text-red-100 px-4 py-2.5 text-xs border-b border-red-800">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-red-300 shrink-0" />
              <span className="font-bold">Account Access Suspended:</span>
              <span>Operations temporarily paused. Please contact platform support to verify your account status.</span>
            </div>

            <button
              type="button"
              onClick={() => navigate('/support')}
              className="px-3 py-1 bg-white text-red-900 rounded-lg font-bold hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Contact Support
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SubscriptionStatusBanner;
