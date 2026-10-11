import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2, Plus, ExternalLink, ShieldCheck, Mail, Phone,
  Eye, CheckCircle2, AlertTriangle, RefreshCw,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  SearchInput, FilterDropdown, StatusBadge, DataTable,
  ResponsiveDataCard, ConfirmationModal,
} from '../../components/ui';
import type { Tenant, TenantStatus, TenantPlan } from '../../types';

export const AdminBusinessesPage: React.FC = () => {
  const { tenants, updateTenantStatus, setCurrentTenant, setRole, showToast } = useApp();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [planFilter, setPlanFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Status Action Modal
  const [statusTarget, setStatusTarget] = useState<Tenant | null>(null);
  const [targetAction, setTargetAction] = useState<'suspend' | 'activate' | 'reactivate'>('suspend');

  // New Provision Modal
  const [showProvisionModal, setShowProvisionModal] = useState(false);
  const [newTenantName, setNewTenantName] = useState('');
  const [newOwnerName, setNewOwnerName] = useState('');
  const [newOwnerEmail, setNewOwnerEmail] = useState('');
  const [newOwnerPhone, setNewOwnerPhone] = useState('');
  const [newPlan, setNewPlan] = useState<TenantPlan>('growth');
  const [newCity, setNewCity] = useState('');

  // Filtering
  const filteredTenants = useMemo(() => {
    return tenants.filter(t => {
      const q = search.toLowerCase();
      const matchSearch =
        !search ||
        t.name.toLowerCase().includes(q) ||
        t.domain.toLowerCase().includes(q) ||
        t.ownerName.toLowerCase().includes(q) ||
        t.ownerEmail.toLowerCase().includes(q) ||
        t.ownerPhone.toLowerCase().includes(q);

      const matchPlan = planFilter === 'all' || t.plan === planFilter;
      const matchStatus = statusFilter === 'all' || t.status === statusFilter;

      return matchSearch && matchPlan && matchStatus;
    });
  }, [tenants, search, planFilter, statusFilter]);

  const handleOpenStatusModal = (t: Tenant, action: 'suspend' | 'activate' | 'reactivate') => {
    setStatusTarget(t);
    setTargetAction(action);
  };

  const handleConfirmStatusChange = () => {
    if (statusTarget) {
      const nextStatus: TenantStatus = targetAction === 'suspend' ? 'suspended' : 'active';
      updateTenantStatus(statusTarget.id, nextStatus);
      setStatusTarget(null);
    }
  };

  const handleImpersonateOwner = (t: Tenant) => {
    setCurrentTenant(t);
    setRole('business_owner');
    navigate('/');
  };

  const handleProvisionTenant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTenantName || !newOwnerEmail) {
      showToast('Please provide business name and owner email', 'error');
      return;
    }

    const slug = newTenantName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const newT: Tenant = {
      id: `tenant-${Date.now()}`,
      name: newTenantName,
      slug,
      domain: `${slug}.billflow.in`,
      plan: newPlan,
      status: 'active',
      ownerName: newOwnerName || 'Store Owner',
      ownerEmail: newOwnerEmail,
      ownerPhone: newOwnerPhone || '+91 98000 00000',
      mrr: newPlan === 'starter' ? 999 : newPlan === 'growth' ? 2499 : 5999,
      currency: 'INR',
      customerCount: 0,
      invoiceCount: 0,
      createdAt: new Date().toISOString().slice(0, 10),
      renewalDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      location: newCity ? `${newCity}, India` : 'Bengaluru, Karnataka',
    };

    tenants.unshift(newT);
    showToast(`Business account "${newTenantName}" registered successfully`);
    setShowProvisionModal(false);
    setNewTenantName('');
    setNewOwnerName('');
    setNewOwnerEmail('');
    setNewOwnerPhone('');
    setNewCity('');
  };

  const planFilterOptions = [
    { label: 'All Plans', value: 'all' },
    { label: 'Starter', value: 'starter' },
    { label: 'Growth', value: 'growth' },
    { label: 'Enterprise', value: 'enterprise' },
  ];

  const statusFilterOptions = [
    { label: 'All Statuses', value: 'all' },
    { label: 'Active', value: 'active' },
    { label: 'Trial', value: 'trial' },
    { label: 'Expired', value: 'expired' },
    { label: 'Past Due', value: 'past_due' },
    { label: 'Cancelled', value: 'cancelled' },
    { label: 'Suspended', value: 'suspended' },
  ];

  // Table Columns per requirements:
  // - Business name
  // - Owner name
  // - Email
  // - Phone
  // - Registration date
  // - Selected plan
  // - Subscription status
  // - Trial start date, expiry date & days remaining
  // - Subscription payment status
  // - Actions
  const columns = [
    {
      key: 'name',
      header: 'Business Name',
      sortable: true,
      render: (t: Tenant) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-100 font-bold text-indigo-700 flex items-center justify-center shrink-0 text-xs">
            {t.name.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => navigate(`/admin/businesses/${t.id}`)}
              className="font-bold text-slate-900 hover:text-indigo-600 block truncate text-left cursor-pointer"
            >
              {t.name}
            </button>
            <span className="text-[11px] text-slate-400 font-mono block truncate">{t.domain}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'ownerName',
      header: 'Owner',
      sortable: true,
      render: (t: Tenant) => (
        <div>
          <span className="font-semibold text-slate-800 text-xs block">{t.ownerName}</span>
          <span className="text-slate-400 text-[11px] truncate block max-w-[130px]">{t.ownerEmail}</span>
        </div>
      ),
    },
    {
      key: 'plan',
      header: 'Selected Plan',
      sortable: true,
      render: (t: Tenant) => <StatusBadge status={t.plan} size="sm" />,
    },
    {
      key: 'status',
      header: 'Sub Status',
      sortable: true,
      render: (t: Tenant) => <StatusBadge status={t.status} size="sm" />,
    },
    {
      key: 'paymentStatus',
      header: 'Payment Status',
      sortable: true,
      render: (t: Tenant) => {
        const ps = t.paymentStatus || (t.status === 'active' ? 'paid' : t.status === 'trial' ? 'trial' : 'overdue');
        const colors: Record<string, string> = {
          paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          trial: 'bg-indigo-50 text-indigo-700 border-indigo-200',
          overdue: 'bg-rose-50 text-rose-700 border-rose-200',
          failed: 'bg-red-50 text-red-700 border-red-200',
          pending: 'bg-amber-50 text-amber-700 border-amber-200',
        };
        return (
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${colors[ps] || colors.paid}`}>
            {ps}
          </span>
        );
      },
    },
    {
      key: 'trialDetails',
      header: 'Trial Details / Days Remaining',
      sortable: true,
      render: (t: Tenant) => {
        if (t.status === 'trial') {
          const days = t.trialDaysRemaining ?? 7;
          return (
            <div className="text-xs space-y-0.5">
              <span className={`inline-block px-2 py-0.5 rounded-full font-bold text-[10px] border ${
                days > 7 ? 'bg-indigo-50 text-indigo-700 border-indigo-200' :
                days > 3 ? 'bg-amber-50 text-amber-700 border-amber-200' :
                'bg-orange-50 text-orange-700 border-orange-200'
              }`}>
                {days} {days === 1 ? 'day' : 'days'} remaining
              </span>
              <div className="text-[11px] text-slate-400 font-mono">
                {t.trialStartDate || t.createdAt} → {t.trialExpiryDate || t.renewalDate}
              </div>
            </div>
          );
        }
        if (t.status === 'expired') {
          return (
            <div className="text-xs space-y-0.5">
              <span className="inline-block px-2 py-0.5 rounded-full font-bold text-[10px] bg-rose-50 text-rose-700 border border-rose-200">
                0 days (Trial Expired)
              </span>
              <div className="text-[11px] text-slate-400 font-mono">
                Ended on {t.trialExpiryDate || t.renewalDate}
              </div>
            </div>
          );
        }
        return (
          <div className="text-xs text-slate-500 font-mono">
            <span className="text-emerald-700 font-bold text-[11px]">Active Paid Plan</span>
            <div className="text-[11px] text-slate-400">Renews {t.renewalDate}</div>
          </div>
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right' as const,
      render: (t: Tenant) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => navigate(`/admin/businesses/${t.id}`)}
            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            title="View Details"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handleImpersonateOwner(t)}
            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            title="Impersonate Owner View"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
          {t.status === 'active' ? (
            <button
              type="button"
              onClick={() => handleOpenStatusModal(t, 'suspend')}
              className="px-2 py-1 text-[11px] font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg border border-rose-200 transition-colors cursor-pointer"
            >
              Suspend
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleOpenStatusModal(t, 'reactivate')}
              className="px-2 py-1 text-[11px] font-semibold text-emerald-600 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200 transition-colors cursor-pointer"
            >
              Reactivate
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Registered Businesses</h1>
          <p className="text-xs text-slate-500 mt-1">
            Browse, inspect, and administer all commercial tenant accounts on the SaaS platform
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowProvisionModal(true)}
          className="btn-primary text-xs py-2 px-4 shadow-sm shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Register Business</span>
        </button>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="flex-1">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search businesses by name, email, phone or domain..."
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FilterDropdown
            label="Plan"
            options={planFilterOptions}
            selectedValue={planFilter}
            onChange={setPlanFilter}
          />
          <FilterDropdown
            label="Status"
            options={statusFilterOptions}
            selectedValue={statusFilter}
            onChange={setStatusFilter}
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
        <DataTable
          data={filteredTenants}
          columns={columns}
          keyExtractor={t => t.id}
          pageSize={8}
          emptyTitle="No businesses match criteria"
          emptyDescription="Try clearing your search query or adjusting status/plan filters."
          onEmptyAction={() => {
            setSearch('');
            setPlanFilter('all');
            setStatusFilter('all');
          }}
          emptyActionLabel="Reset Filters"
          renderMobileCard={t => (
            <ResponsiveDataCard
              title={t.name}
              subtitle={t.domain}
              badge={<StatusBadge status={t.status} size="sm" />}
              fields={[
                { label: 'Owner', value: t.ownerName },
                { label: 'Plan', value: <StatusBadge status={t.plan} size="sm" withDot={false} /> },
                { label: 'Phone', value: t.ownerPhone },
                { label: 'Renewal', value: t.renewalDate },
              ]}
              actions={
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigate(`/admin/businesses/${t.id}`)}
                    className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                  >
                    Details
                  </button>
                  <button
                    type="button"
                    onClick={() => handleImpersonateOwner(t)}
                    className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                  >
                    Open Store
                  </button>
                  {t.status === 'active' ? (
                    <button
                      type="button"
                      onClick={() => handleOpenStatusModal(t, 'suspend')}
                      className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-rose-50 text-rose-700"
                    >
                      Suspend
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleOpenStatusModal(t, 'reactivate')}
                      className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-emerald-50 text-emerald-700"
                    >
                      Activate
                    </button>
                  )}
                </div>
              }
            />
          )}
        />
      </div>

      {/* Register Business Modal */}
      {showProvisionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-md w-full p-6 animate-scale-in">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">Register New Business</h3>
              <button
                type="button"
                onClick={() => setShowProvisionModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleProvisionTenant} className="space-y-4 pt-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Business Store Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Apex Hardware Store"
                  value={newTenantName}
                  onChange={e => setNewTenantName(e.target.value)}
                  className="input-base py-2.5 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Owner Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Sunil Verma"
                    value={newOwnerName}
                    onChange={e => setNewOwnerName(e.target.value)}
                    className="input-base py-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Owner Email *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="owner@store.com"
                    value={newOwnerEmail}
                    onChange={e => setNewOwnerEmail(e.target.value)}
                    className="input-base py-2.5 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Subscription Plan
                  </label>
                  <select
                    value={newPlan}
                    onChange={e => setNewPlan(e.target.value as TenantPlan)}
                    className="input-base py-2.5 text-xs"
                  >
                    <option value="starter">Starter (₹999/mo)</option>
                    <option value="growth">Growth (₹2,499/mo)</option>
                    <option value="enterprise">Enterprise (₹5,999/mo)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    City / Location
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Mumbai"
                    value={newCity}
                    onChange={e => setNewCity(e.target.value)}
                    className="input-base py-2.5 text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowProvisionModal(false)}
                  className="btn-secondary text-xs py-2 px-4"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary text-xs py-2 px-4">
                  Create Business
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Sensitive Actions */}
      <ConfirmationModal
        isOpen={!!statusTarget}
        onClose={() => setStatusTarget(null)}
        onConfirm={handleConfirmStatusChange}
        variant={targetAction === 'suspend' ? 'danger' : 'success'}
        title={
          targetAction === 'suspend'
            ? `Suspend "${statusTarget?.name}"?`
            : `Reactivate "${statusTarget?.name}"?`
        }
        description={
          targetAction === 'suspend'
            ? 'Suspending this business will lock store POS checkout, restrict billing access, and pause scheduled notifications until reactivated.'
            : 'Reactivating this business will immediately restore full store owner access and automated billing operations.'
        }
        confirmText={targetAction === 'suspend' ? 'Suspend Business' : 'Reactivate Business'}
      />
    </div>
  );
};

export default AdminBusinessesPage;
