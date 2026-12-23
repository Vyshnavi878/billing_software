import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Building2, CreditCard, Users, FileText,
  ExternalLink, Receipt, Activity, LifeBuoy, Calendar, ShieldCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { StatusBadge, StatCard, ConfirmationModal, Button } from '../../components/ui';
import { mockSupportTickets } from '../../data/adminDashboardData';
import { formatBusinessId } from '../../utils/businessId';
import type { TenantStatus } from '../../types';

type DetailTab =
  | 'overview'
  | 'subscription'
  | 'payments'
  | 'activity'
  | 'support';

export const AdminBusinessDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    tenants,
    updateTenantStatus,
    setCurrentTenant,
    setRole,
    tenantSubscriptions,
    adminSubscriptionPayments,
    auditLogs,
  } = useApp();

  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [showStatusModal, setShowStatusModal] = useState(false);

  const tenant = tenants.find(
    t => t.id === id || formatBusinessId(t.id) === formatBusinessId(id)
  );

  if (!tenant) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
        <h3 className="text-base font-bold text-slate-800">Business account not found</h3>
        <p className="text-xs text-slate-500 mt-1">The business with ID {id} does not exist or was deleted.</p>
        <Button className="mt-4" leftIcon={ArrowLeft} onClick={() => navigate('/admin/businesses')}>
          Back to Businesses
        </Button>
      </div>
    );
  }

  const subscription = tenantSubscriptions.find(
    s => s.tenantId === tenant.id || s.tenantName === tenant.name
  );
  const paymentHistory = adminSubscriptionPayments.filter(
    p => p.tenantId === tenant.id || p.tenantName === tenant.name
  );
  const accountActivity = auditLogs.filter(
    l => l.tenantId === tenant.id || l.tenantName === tenant.name
  );
  const supportHistory = mockSupportTickets.filter(
    tk => tk.businessName.toLowerCase() === tenant.name.toLowerCase()
  );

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

  const tabs: { id: DetailTab; label: string; count?: number; icon: React.ElementType }[] = [
    { id: 'overview', label: 'Profile & Owner', icon: Building2 },
    { id: 'subscription', label: 'Subscription Details', icon: CreditCard },
    { id: 'payments', label: 'Payment History', count: paymentHistory.length, icon: Receipt },
    { id: 'activity', label: 'Account Activity', count: accountActivity.length, icon: Activity },
    { id: 'support', label: 'Support History', count: supportHistory.length, icon: LifeBuoy },
  ];

  return (
    <div className="space-y-6">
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
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-700 font-bold text-lg flex items-center justify-center shrink-0">
              {tenant.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-bold text-slate-900">{tenant.name}</h1>
                <span className="text-[11px] font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md border border-slate-200">
                  {formatBusinessId(tenant.id)}
                </span>
                <StatusBadge status={tenant.status} size="sm" />
                <StatusBadge
                  status={subscription?.status === 'trial' && subscription?.durationLabel ? 'trial' : tenant.plan}
                  label={subscription?.durationLabel ? subscription.planName : undefined}
                  size="sm"
                  withDot={false}
                />
              </div>
              <p className="text-xs text-slate-400 font-mono mt-0.5">{tenant.domain}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button size="sm" variant="secondary" rightIcon={ExternalLink} onClick={handleImpersonate}>
              View Owner Context
            </Button>
            <Button
              size="sm"
              variant={tenant.status === 'active' ? 'danger-outline' : 'primary'}
              onClick={() => setShowStatusModal(true)}
            >
              {tenant.status === 'active' ? 'Suspend Account' : 'Activate Account'}
            </Button>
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

      {/* Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-thin border-b border-slate-200 pb-2">
        {tabs.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                isActive
                  ? 'bg-primary-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-600'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <Building2 className="w-4 h-4 text-primary-600" />
              <h3 className="text-sm font-bold text-slate-900">Business Profile &amp; Registration</h3>
            </div>
            <div className="space-y-3 text-xs">
              {[
                ['Business ID', formatBusinessId(tenant.id)],
                ['Business Name', tenant.name],
                ['Domain', tenant.domain],
                ['Commercial Location', tenant.location],
                ['GSTIN', tenant.gstin || 'Not Registered'],
                ['Registration Date', tenant.createdAt],
              ].map(([label, val]) => (
                <div key={label} className="flex items-start justify-between py-1 gap-3">
                  <span className="text-slate-400 font-medium">{label}</span>
                  <span className="font-semibold text-slate-800 text-right">{val}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <ShieldCheck className="w-4 h-4 text-primary-600" />
              <h3 className="text-sm font-bold text-slate-900">Owner Information</h3>
            </div>
            <div className="space-y-3 text-xs">
              {[
                ['Owner Full Name', tenant.ownerName],
                ['Email Address', tenant.ownerEmail],
                ['Mobile Number', tenant.ownerPhone],
                ['Account Status', tenant.status.toUpperCase()],
                ['Currency', tenant.currency],
              ].map(([label, val]) => (
                <div key={label} className="flex items-start justify-between py-1 gap-3">
                  <span className="text-slate-400 font-medium">{label}</span>
                  <span className="font-semibold text-slate-800 text-right">{val}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'subscription' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4 max-w-2xl">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-primary-600" />
              <h3 className="text-sm font-bold text-slate-900">Subscription Details</h3>
            </div>
            <StatusBadge status={tenant.status} size="sm" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <p className="text-slate-400 font-medium">Current Plan</p>
              <p className="font-bold text-slate-900 mt-0.5 capitalize">{subscription?.planName || tenant.plan}</p>
            </div>
            <div>
              <p className="text-slate-400 font-medium">Duration / Billing Cycle</p>
              <p className="font-bold text-slate-900 mt-0.5 capitalize">
                {subscription?.durationLabel || subscription?.interval || 'Monthly'}
              </p>
            </div>
            <div>
              <p className="text-slate-400 font-medium">
                {subscription?.durationLabel ? 'Plan Price' : 'Recurring Amount'}
              </p>
              <p className="font-bold text-slate-900 mt-0.5">
                {subscription?.durationLabel
                  ? subscription.amount === 0
                    ? '₹0 (Free Trial)'
                    : `₹${subscription.amount.toLocaleString('en-IN')}`
                  : `₹${tenant.mrr.toLocaleString('en-IN')}/mo`}
              </p>
            </div>
            <div>
              <p className="text-slate-400 font-medium">Payment Status</p>
              <p className="font-bold text-slate-900 mt-0.5 uppercase">
                {tenant.paymentStatus || (tenant.status === 'active' ? 'Paid' : 'Pending')}
              </p>
            </div>
            <div>
              <p className="text-slate-400 font-medium">
                {tenant.status === 'trial' ? 'Trial Period' : 'Subscription Period'}
              </p>
              <p className="font-mono text-slate-800 mt-0.5">
                {(subscription?.startDate || tenant.trialStartDate || tenant.createdAt)} →{' '}
                {(subscription?.expiryDate || tenant.trialExpiryDate || tenant.renewalDate)}
              </p>
            </div>
            <div>
              <p className="text-slate-400 font-medium">Next Renewal Date</p>
              <p className="font-mono font-bold text-slate-900 mt-0.5">{tenant.renewalDate}</p>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'payments' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">Payment History</h3>
          </div>
          {paymentHistory.length === 0 ? (
            <p className="p-8 text-center text-xs text-slate-500">No subscription payments recorded for this business yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="table-base text-xs">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Plan</th>
                    <th>Date</th>
                    <th>Method</th>
                    <th className="text-right">Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {paymentHistory.map(p => (
                    <tr key={p.id}>
                      <td className="font-mono font-bold text-slate-900">{p.reference}</td>
                      <td>{p.planName}</td>
                      <td className="font-mono text-slate-500">{p.date}</td>
                      <td className="uppercase font-semibold">{p.method.replace('_', ' ')}</td>
                      <td className="text-right font-bold">₹{p.amount.toLocaleString('en-IN')}</td>
                      <td><StatusBadge status={p.status} size="sm" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'activity' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Account Activity</h3>
          {accountActivity.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">No recent audit events recorded for this account.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {accountActivity.map(log => (
                <div key={log.id} className="py-3 flex items-start justify-between gap-3 text-xs">
                  <div>
                    <p className="font-bold text-slate-900">{log.action}</p>
                    <p className="text-slate-600 mt-0.5">{log.details}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{log.actor} • IP {log.ipAddress}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <StatusBadge status={log.status} size="sm" withDot={false} />
                    <p className="text-[10px] font-mono text-slate-400 mt-1">{log.timestamp}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'support' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Support History</h3>
            <Button size="sm" variant="secondary" onClick={() => navigate('/admin/support')}>
              Open Support Desk
            </Button>
          </div>
          {supportHistory.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">No support tickets filed by this business.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {supportHistory.map(tk => (
                <div key={tk.id} className="py-3 flex items-start justify-between gap-3 text-xs">
                  <div>
                    <p className="font-mono font-bold text-slate-500 text-[11px]">{tk.ticketNumber}</p>
                    <p className="font-bold text-slate-900 mt-0.5">{tk.subject}</p>
                    <p className="text-slate-500 mt-0.5">{tk.category} • Managed by Admin</p>
                  </div>
                  <div className="text-right shrink-0">
                    <StatusBadge status={tk.status} label={tk.statusLabel} size="sm" withDot={false} />
                    <p className="text-[10px] text-slate-400 mt-1">{tk.updatedAt}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <ConfirmationModal
        isOpen={showStatusModal}
        onClose={() => setShowStatusModal(false)}
        onConfirm={handleConfirmStatus}
        variant={tenant.status === 'active' ? 'danger' : 'success'}
        title={tenant.status === 'active' ? `Suspend "${tenant.name}"?` : `Activate "${tenant.name}"?`}
        description={
          tenant.status === 'active'
            ? 'Account will be placed in suspended state. Store owner logins will be blocked.'
            : 'Account will be restored to active state immediately.'
        }
        confirmText={tenant.status === 'active' ? 'Confirm Suspension' : 'Confirm Activation'}
      />
    </div>
  );
};

export default AdminBusinessDetailPage;
