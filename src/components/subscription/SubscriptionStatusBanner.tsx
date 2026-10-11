import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Clock, AlertTriangle, AlertCircle, Sparkles, CheckCircle2,
  RefreshCw, ArrowRight, ShieldAlert, Eye, ChevronDown, Check,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { OwnerSubscriptionState } from '../../types';

export const SubscriptionStatusBanner: React.FC = () => {
  const {
    ownerSubscription,
    setOwnerSubscriptionState,
    setReadOnlyAllowed,
    renewOwnerSubscription,
  } = useApp();

  const navigate = useNavigate();
  const location = useLocation();
  const [showTesterMenu, setShowTesterMenu] = useState(false);

  const {
    state,
    planName,
    expiryDate,
    trialStartDate,
    trialExpiryDate,
    trialDaysRemaining = 0,
    gracePeriodDaysRemaining,
    paidThroughDate,
    readOnlyAllowed,
  } = ownerSubscription;

  // Don't show on admin routes
  if (location.pathname.startsWith('/admin')) {
    return null;
  }

  const stateLabels: Record<OwnerSubscriptionState, string> = {
    active: 'Active',
    trial: 'Free Trial',
    trial_expired: 'Trial Expired',
    expiring_soon: 'Expiring Soon',
    grace_period: 'Grace Period',
    expired_restricted: 'Expired (Restricted)',
    cancelled: 'Cancelled',
    suspended: 'Suspended',
  };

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

      {/* 4. Grace Period State */}
      {state === 'grace_period' && (
        <div className="bg-gradient-to-r from-orange-600 to-amber-600 text-white px-4 py-2.5 text-xs font-medium shadow-inner">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-white shrink-0 animate-pulse" />
              <span className="font-black uppercase tracking-wider text-[10px] bg-white/20 px-2 py-0.5 rounded-full border border-white/30">
                Grace Period Active
              </span>
              <span>
                Subscription expired on <strong>{expiryDate}</strong>. You have <strong>{gracePeriodDaysRemaining || 4} days remaining</strong> before store creation features are restricted.
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => navigate('/subscription')}
                className="inline-flex items-center gap-1 px-3 py-1 bg-white hover:bg-slate-100 text-orange-700 rounded-lg font-bold shadow-md transition-all cursor-pointer"
              >
                <span>Settle & Renew Now</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Expired / Restricted State (Paid Plan Expired) */}
      {state === 'expired_restricted' && (
        <div className="bg-rose-950 text-rose-100 px-4 py-2.5 text-xs font-medium border-b border-rose-800">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span className="font-black uppercase tracking-wider text-[10px] bg-rose-500/20 text-rose-300 border border-rose-500/30 px-2 py-0.5 rounded-full">
                Subscription Expired
              </span>
              <span>
                Your paid subscription expired on <strong>{expiryDate}</strong>. Business operation actions are restricted until renewed.
                {readOnlyAllowed && (
                  <span className="ml-1 text-rose-300 font-semibold underline">
                    (Read-only records inspection enabled)
                  </span>
                )}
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
              onClick={() => navigate('/subscription/suspended')}
              className="px-3 py-1 bg-white text-red-900 rounded-lg font-bold hover:bg-slate-100 transition-colors"
            >
              Contact Support
            </button>
          </div>
        </div>
      )}

      {/* ── Demo Testing Tool Strip (Easy scenario switching for evaluation) ── */}
      <div className="bg-slate-100 border-t border-slate-200 px-4 py-1 text-[11px] text-slate-600 flex items-center justify-between gap-2 overflow-x-auto scrollbar-thin">
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="font-bold text-slate-700 uppercase tracking-wider text-[10px] flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-primary-600" />
            Mock State:
          </span>
          <span className="font-bold text-slate-900 bg-white px-2 py-0.5 rounded-md border border-slate-200">
            {stateLabels[state]} {state === 'trial' ? `(${trialDaysRemaining}d)` : ''}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <span className="text-[10px] text-slate-400 font-semibold uppercase mr-1">Simulate:</span>
          
          {/* Trial Tiers Testing Buttons */}
          <button
            type="button"
            onClick={() => setOwnerSubscriptionState('trial', 14)}
            className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-all cursor-pointer ${
              state === 'trial' && trialDaysRemaining > 7
                ? 'bg-indigo-600 text-white font-bold'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
            title="Trial with 14 days remaining (> 7d)"
          >
            Trial (14d)
          </button>

          <button
            type="button"
            onClick={() => setOwnerSubscriptionState('trial', 7)}
            className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-all cursor-pointer ${
              state === 'trial' && trialDaysRemaining <= 7 && trialDaysRemaining > 3
                ? 'bg-amber-600 text-white font-bold'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
            title="Trial with 7 days remaining (<= 7d)"
          >
            Trial (7d)
          </button>

          <button
            type="button"
            onClick={() => setOwnerSubscriptionState('trial', 3)}
            className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-all cursor-pointer ${
              state === 'trial' && trialDaysRemaining <= 3 && trialDaysRemaining > 1
                ? 'bg-orange-600 text-white font-bold'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
            title="Trial with 3 days remaining (<= 3d)"
          >
            Trial (3d)
          </button>

          <button
            type="button"
            onClick={() => setOwnerSubscriptionState('trial', 1)}
            className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-all cursor-pointer ${
              state === 'trial' && trialDaysRemaining === 1
                ? 'bg-rose-600 text-white font-bold'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
            title="Trial with 1 day remaining (1d)"
          >
            Trial (1d)
          </button>

          <button
            type="button"
            onClick={() => {
              setOwnerSubscriptionState('trial_expired');
              navigate('/subscription/required');
            }}
            className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-all cursor-pointer ${
              state === 'trial_expired'
                ? 'bg-red-700 text-white font-bold'
                : 'text-rose-700 hover:bg-rose-100'
            }`}
            title="Trial expired (0 days) - redirect to Subscription Required"
          >
            Trial Expired
          </button>

          <span className="text-slate-300">|</span>

          {/* Paid Plan States */}
          <button
            type="button"
            onClick={() => setOwnerSubscriptionState('active')}
            className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-all cursor-pointer ${
              state === 'active'
                ? 'bg-emerald-700 text-white font-bold'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
          >
            Active Paid
          </button>

          <button
            type="button"
            onClick={() => {
              setOwnerSubscriptionState('expired_restricted');
              navigate('/subscription/required');
            }}
            className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-all cursor-pointer ${
              state === 'expired_restricted'
                ? 'bg-slate-900 text-white font-bold'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
            title="Paid plan expired and past due"
          >
            Paid Expired
          </button>

          <button
            type="button"
            onClick={() => setOwnerSubscriptionState('grace_period')}
            className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-all cursor-pointer ${
              state === 'grace_period'
                ? 'bg-amber-600 text-white font-bold'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
          >
            Grace Period
          </button>

          <button
            type="button"
            onClick={() => {
              setOwnerSubscriptionState('suspended');
              navigate('/subscription/suspended');
            }}
            className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-all cursor-pointer ${
              state === 'suspended'
                ? 'bg-red-900 text-white font-bold'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
          >
            Suspended
          </button>

          {(state === 'expired_restricted' || state === 'trial_expired') && (
            <button
              type="button"
              onClick={() => setReadOnlyAllowed(!readOnlyAllowed)}
              className={`ml-1 px-2 py-0.5 rounded text-[10px] font-bold border transition-colors cursor-pointer ${
                readOnlyAllowed
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                  : 'bg-slate-200 text-slate-600 border-slate-300'
              }`}
              title="Toggle read-only inspection for past records"
            >
              {readOnlyAllowed ? '✓ Read-Only On' : 'Read-Only Off'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default SubscriptionStatusBanner;
