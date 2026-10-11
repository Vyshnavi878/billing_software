import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldAlert, Phone, Mail, HelpCircle, Lock,
  CheckCircle2, FileText, ArrowRight, X, AlertTriangle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const SubscriptionSuspendedPage: React.FC = () => {
  const navigate = useNavigate();
  const { ownerSubscription, setOwnerSubscriptionState, showToast } = useApp();
  const [showSupportModal, setShowSupportModal] = useState(false);

  const handleDemoReactivate = () => {
    setOwnerSubscriptionState('active');
    showToast('Demo account reactivated to Active state!', 'success');
    navigate('/');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in py-8 px-4">
      <div className="bg-white rounded-3xl border border-red-200 shadow-xl p-8 sm:p-10 text-center space-y-6">
        <div className="w-16 h-16 rounded-3xl bg-red-100 text-red-600 flex items-center justify-center mx-auto shadow-lg shadow-red-500/20">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200">
            Account Status: Suspended
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Account Access Suspended
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
            Your store account has been temporarily restricted. Business operations, POS billing, and customer dispatches are currently paused.
          </p>
        </div>

        {/* Reason Card */}
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-left text-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-700">Notice Reference:</span>
            <span className="font-mono text-slate-500">SUSP-2026-9042</span>
          </div>
          <div className="flex items-start justify-between gap-4">
            <span className="font-bold text-slate-700 shrink-0">Reason:</span>
            <span className="text-slate-600 text-right">
              {ownerSubscription.suspensionReason || 'Compliance audit / Merchant verification pending'}
            </span>
          </div>
          <div className="pt-2 border-t border-slate-200 text-[11px] text-slate-500">
            All your invoices, customer details, and accounting records remain completely secure and intact.
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
          <button
            type="button"
            onClick={() => setShowSupportModal(true)}
            className="btn-primary py-2.5 px-6 text-xs font-bold shadow-md shadow-primary-600/20 flex items-center justify-center gap-2"
          >
            <Mail className="w-4 h-4" />
            <span>Contact Support to Resolve</span>
          </button>

          <button
            type="button"
            onClick={handleDemoReactivate}
            className="btn-secondary py-2.5 px-5 text-xs font-bold text-emerald-700 hover:text-emerald-800 hover:bg-emerald-50 border-emerald-300"
          >
            <span>Simulate Reactivation (Demo)</span>
          </button>
        </div>
      </div>

      {/* Support Details Modal */}
      {showSupportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-md w-full p-6 sm:p-8 space-y-5 animate-scale-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">Account Compliance Support</h3>
              <button
                type="button"
                onClick={() => setShowSupportModal(false)}
                className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              To resolve account restrictions, our compliance department requires verification of store registration documents. Please reach out via:
            </p>

            <div className="space-y-2.5 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl flex items-center gap-3">
                <Mail className="w-4 h-4 text-primary-600" />
                <div>
                  <div className="text-slate-400 text-[10px] uppercase font-bold">Priority Desk</div>
                  <div className="font-mono font-bold text-slate-800">compliance@billflow.in</div>
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl flex items-center gap-3">
                <Phone className="w-4 h-4 text-emerald-600" />
                <div>
                  <div className="text-slate-400 text-[10px] uppercase font-bold">Helpline</div>
                  <div className="font-mono font-bold text-slate-800">+91 80 4455 6677</div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowSupportModal(false)}
              className="btn-secondary w-full py-2.5 text-xs font-semibold"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SubscriptionSuspendedPage;
