import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Building2, Mail, Phone, MapPin, ShieldCheck,
  CreditCard, Calendar, Users, FileText, ExternalLink,
  AlertTriangle, CheckCircle2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { StatusBadge, StatCard, ConfirmationModal } from '../../components/ui';
import type { TenantStatus } from '../../types';

export const AdminBusinessDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { tenants, updateTenantStatus, setCurrentTenant, setRole, tenantSubscriptions } = useApp();

  const tenant = tenants.find(t => t.id === id);
  const subscription = tenantSubscriptions.find(s => s.tenantId === id || s.tenantName === tenant?.name);

  const [showStatusModal, setShowStatusModal] = useState(false);

  if (!tenant) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
        <h3 className="text-base font-bold text-slate-800">Business account not found</h3>
        <p className="text-xs text-slate-500 mt-1">The business with ID {id} does not exist or was deleted.</p>
        <button
          type="button"
          onClick={() => navigate('/admin/businesses')}
          className="btn-primary text-xs py-2 px-4 mt-4 inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Businesses</span>
        </button>
      </div>
    );
  }

  const handleConfirmStatus = () => {
    const nextStatus: TenantStatus = tenant.status === 'active' ? 'suspended' : 'active';
    updateTenantStatus(tenant.id, nextStatus);
    setShowStatusModal(false);
  };

  const handleImpersonate = () => {
    setCurrentTenant(tenant);
    setRole('business_owner');
    navigate('/');
  };

  return (
    <div className="space-y-6">
      {/* Top back button */}
      <div>
        <button
          type="button"
          onClick={() => navigate('/admin/businesses')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to All Businesses</span>
        </button>
      </div>

      {/* Main Business Profile Header */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-700 font-bold text-lg flex items-center justify-center shrink-0">
              {tenant.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-bold text-slate-900">{tenant.name}</h1>
                <StatusBadge status={tenant.status} size="sm" />
                <StatusBadge status={tenant.plan} size="sm" withDot={false} />
              </div>
              <p className="text-xs text-slate-400 font-mono mt-0.5">{tenant.domain}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleImpersonate}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition-colors cursor-pointer"
            >
              <span>Impersonate Owner</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setShowStatusModal(true)}
              className={`px-3.5 py-2 text-xs font-bold rounded-xl border transition-colors cursor-pointer ${
                tenant.status === 'active'
                  ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
              }`}
            >
              {tenant.status === 'active' ? 'Suspend Account' : 'Reactivate Account'}
            </button>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Monthly Recurring Revenue"
          value={`₹${tenant.mrr.toLocaleString('en-IN')}/mo`}
          subtitle={`Tier: ${tenant.plan.toUpperCase()}`}
          icon={CreditCard}
          iconColor="text-indigo-600"
          iconBg="bg-indigo-50 border-indigo-100"
        />
        <StatCard
          title="Total Customers"
          value={tenant.customerCount}
          subtitle="Registered in shop"
          icon={Users}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-50 border-emerald-100"
        />
        <StatCard
          title="Total Invoices Billed"
          value={tenant.invoiceCount}
          subtitle="Tax invoices issued"
          icon={FileText}
          iconColor="text-blue-600"
          iconBg="bg-blue-50 border-blue-100"
        />
      </div>

      {/* Two Column Details Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Business & Owner Contact Info */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Building2 className="w-4 h-4 text-primary-600" />
            <h3 className="text-sm font-bold text-slate-900">Owner & Commercial Details</h3>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-start justify-between py-1">
              <span className="text-slate-400 font-medium">Owner Full Name</span>
              <span className="font-bold text-slate-800">{tenant.ownerName}</span>
            </div>
            <div className="flex items-start justify-between py-1">
              <span className="text-slate-400 font-medium">Email Address</span>
              <span className="font-semibold text-slate-800">{tenant.ownerEmail}</span>
            </div>
            <div className="flex items-start justify-between py-1">
              <span className="text-slate-400 font-medium">Contact Phone</span>
              <span className="font-mono text-slate-800">{tenant.ownerPhone}</span>
            </div>
            <div className="flex items-start justify-between py-1">
              <span className="text-slate-400 font-medium">Commercial Location</span>
              <span className="font-medium text-slate-800">{tenant.location}</span>
            </div>
            {tenant.gstin && (
              <div className="flex items-start justify-between py-1">
                <span className="text-slate-400 font-medium">GSTIN</span>
                <span className="font-mono font-bold text-slate-800">{tenant.gstin}</span>
              </div>
            )}
            <div className="flex items-start justify-between py-1">
              <span className="text-slate-400 font-medium">Onboarding Date</span>
              <span className="font-mono text-slate-600">{tenant.createdAt}</span>
            </div>
          </div>
        </div>

        {/* Subscription & Billing Details */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <CreditCard className="w-4 h-4 text-primary-600" />
            <h3 className="text-sm font-bold text-slate-900">Subscription & Plan Agreement</h3>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-start justify-between py-1">
              <span className="text-slate-400 font-medium">Assigned Tier</span>
              <StatusBadge status={tenant.plan} size="sm" />
            </div>
            <div className="flex items-start justify-between py-1">
              <span className="text-slate-400 font-medium">Subscription Status</span>
              <StatusBadge status={tenant.status} size="sm" />
            </div>
            <div className="flex items-start justify-between py-1">
              <span className="text-slate-400 font-medium">Payment Status</span>
              <span className="font-bold uppercase tracking-wider text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 border border-slate-200">
                {tenant.paymentStatus || (tenant.status === 'active' ? 'paid' : tenant.status === 'trial' ? 'trial' : 'overdue')}
              </span>
            </div>
            <div className="flex items-start justify-between py-1">
              <span className="text-slate-400 font-medium">Trial Start Date</span>
              <span className="font-mono text-slate-800">{tenant.trialStartDate || tenant.createdAt}</span>
            </div>
            <div className="flex items-start justify-between py-1">
              <span className="text-slate-400 font-medium">Trial Expiry Date</span>
              <span className="font-mono text-slate-800">{tenant.trialExpiryDate || tenant.renewalDate}</span>
            </div>
            <div className="flex items-start justify-between py-1">
              <span className="text-slate-400 font-medium">Trial Days Remaining</span>
              <span className={`font-bold font-mono px-2 py-0.5 rounded ${
                (tenant.trialDaysRemaining ?? 0) > 0 ? 'bg-indigo-50 text-indigo-700' : 'bg-rose-50 text-rose-700'
              }`}>
                {tenant.trialDaysRemaining ?? (tenant.status === 'trial' ? 7 : 0)} days
              </span>
            </div>
            <div className="flex items-start justify-between py-1">
              <span className="text-slate-400 font-medium">Billing Amount</span>
              <span className="font-bold text-slate-900">₹{tenant.mrr.toLocaleString('en-IN')}/month</span>
            </div>
            <div className="flex items-start justify-between py-1">
              <span className="text-slate-400 font-medium">Renewal / Next Due Date</span>
              <span className="font-mono font-bold text-slate-800">{tenant.renewalDate}</span>
            </div>
            <div className="flex items-start justify-between py-1">
              <span className="text-slate-400 font-medium">Auto-Debit Billing</span>
              <span className="text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded">Enabled</span>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={showStatusModal}
        onClose={() => setShowStatusModal(false)}
        onConfirm={handleConfirmStatus}
        variant={tenant.status === 'active' ? 'danger' : 'success'}
        title={tenant.status === 'active' ? `Suspend "${tenant.name}"?` : `Reactivate "${tenant.name}"?`}
        description={
          tenant.status === 'active'
            ? 'Account will be placed in suspended state. Store owner and staff logins will be halted.'
            : 'Account will be restored to active state immediately.'
        }
        confirmText={tenant.status === 'active' ? 'Confirm Suspension' : 'Confirm Activation'}
      />
    </div>
  );
};

export default AdminBusinessDetailPage;
