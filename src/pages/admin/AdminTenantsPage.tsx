import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2, Plus, ExternalLink, ShieldCheck, Mail, Phone,
  MapPin, Check,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  SearchInput, FilterDropdown, StatusBadge, DataTable,
  ResponsiveDataCard, ConfirmationModal,
} from '../../components/ui';
import type { Tenant, TenantStatus, TenantPlan } from '../../types';
import { formatBusinessId, generateNextBusinessId } from '../../utils/businessId';

export const AdminTenantsPage: React.FC = () => {
  const { tenants, updateTenantStatus, setCurrentTenant, setRole, showToast } = useApp();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [planFilter, setPlanFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modal states
  const [showProvisionModal, setShowProvisionModal] = useState(false);
  const [newTenantName, setNewTenantName] = useState('');
  const [newOwnerName, setNewOwnerName] = useState('');
  const [newOwnerEmail, setNewOwnerEmail] = useState('');
  const [newOwnerPhone, setNewOwnerPhone] = useState('');
  const [newPlan, setNewPlan] = useState<TenantPlan>('growth');
  const [newCity, setNewCity] = useState('');

  const [statusTarget, setStatusTarget] = useState<Tenant | null>(null);

  // Filtered tenants
  const filteredTenants = useMemo(() => {
    return tenants.filter(t => {
      const matchSearch =
        search === '' ||
        t.name.toLowerCase().includes(search.toLowerCase()) ||
        t.domain.toLowerCase().includes(search.toLowerCase()) ||
        t.ownerName.toLowerCase().includes(search.toLowerCase()) ||
        t.ownerEmail.toLowerCase().includes(search.toLowerCase());

      const matchPlan = planFilter === 'all' || t.plan === planFilter;
      const matchStatus = statusFilter === 'all' || t.status === statusFilter;

      return matchSearch && matchPlan && matchStatus;
    });
  }, [tenants, search, planFilter, statusFilter]);

  const handleSwitchToTenant = (t: Tenant) => {
    setCurrentTenant(t);
    setRole('business_owner');
    navigate('/');
  };

  const handleProvisionTenant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTenantName || !newOwnerEmail) {
      showToast('Please provide tenant name and owner email', 'error');
      return;
    }

    const slug = newTenantName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const newT: Tenant = {
      id: generateNextBusinessId(tenants.map(t => t.id)),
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
    showToast(`New tenant "${newTenantName}" provisioned successfully`);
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
    { label: 'Suspended', value: 'suspended' },
  ];

  const columns = [
    {
      key: 'name',
      header: 'Tenant Name',
      sortable: true,
      render: (t: Tenant) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 font-bold flex items-center justify-center shrink-0 text-xs">
            {t.name.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <span className="font-bold text-slate-900 block truncate">{t.name}</span>
            <span className="text-[11px] text-slate-400 font-mono block truncate">
              {formatBusinessId(t.id)} • {t.domain}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'plan',
      header: 'Plan',
      sortable: true,
      render: (t: Tenant) => <StatusBadge status={t.plan} size="sm" />,
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (t: Tenant) => <StatusBadge status={t.status} size="sm" />,
    },
    {
      key: 'ownerName',
      header: 'Account Owner',
      render: (t: Tenant) => (
        <div className="space-y-0.5">
          <div className="font-semibold text-slate-800">{t.ownerName}</div>
          <div className="text-[11px] text-slate-500 truncate">{t.ownerEmail}</div>
        </div>
      ),
    },
    {
      key: 'mrr',
      header: 'MRR',
      sortable: true,
      align: 'right' as const,
      render: (t: Tenant) => (
        <span className="font-bold text-slate-900">
          ₹{t.mrr.toLocaleString('en-IN')}/mo
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Quick Switch',
      align: 'right' as const,
      render: (t: Tenant) => (
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => handleSwitchToTenant(t)}
            className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg bg-primary-50 text-primary-700 hover:bg-primary-100 border border-primary-200 transition-colors cursor-pointer"
            title="Switch context to this tenant"
          >
            <span>Log In as Owner</span>
            <ExternalLink className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => setStatusTarget(t)}
            className="p-1.5 text-xs text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
            title="Toggle status"
          >
            {t.status === 'active' ? 'Suspend' : 'Activate'}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Title & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Multi-Tenant Management</h1>
          <p className="text-xs text-slate-500 mt-1">
            Provision and administer business tenant stores across your SaaS infrastructure
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowProvisionModal(true)}
          className="btn-primary text-xs py-2 px-4 shadow-sm shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Provision New Tenant</span>
        </button>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="flex-1">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search by tenant name, domain, owner..."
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

      {/* Tenants Table with Mobile Card Fallback */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
        <DataTable
          data={filteredTenants}
          columns={columns}
          keyExtractor={t => t.id}
          pageSize={6}
          emptyTitle="No tenants found"
          emptyDescription="No tenants match your search and filter criteria."
          onEmptyAction={() => {
            setSearch('');
            setPlanFilter('all');
            setStatusFilter('all');
          }}
          emptyActionLabel="Reset Filters"
          renderMobileCard={(t) => (
            <ResponsiveDataCard
              title={t.name}
              subtitle={t.domain}
              badge={<StatusBadge status={t.status} size="sm" />}
              fields={[
                { label: 'Plan', value: <StatusBadge status={t.plan} size="sm" withDot={false} /> },
                { label: 'MRR', value: `₹${t.mrr.toLocaleString('en-IN')}`, highlight: true },
                { label: 'Owner', value: t.ownerName },
                { label: 'Invoices', value: t.invoiceCount },
              ]}
              actions={
                <button
                  type="button"
                  onClick={() => handleSwitchToTenant(t)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-primary-600 text-white"
                >
                  <span>Log In as Owner</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              }
            />
          )}
        />
      </div>

      {/* Provision Tenant Modal */}
      {showProvisionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-md w-full p-6 animate-scale-in">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">Provision New Tenant</h3>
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
                  Business / Store Name *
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
                    Subscription Tier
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
                  Provision Tenant
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Status Toggle Modal */}
      <ConfirmationModal
        isOpen={!!statusTarget}
        onClose={() => setStatusTarget(null)}
        onConfirm={() => {
          if (statusTarget) {
            const nextStatus: TenantStatus =
              statusTarget.status === 'active' ? 'suspended' : 'active';
            updateTenantStatus(statusTarget.id, nextStatus);
            setStatusTarget(null);
          }
        }}
        variant={statusTarget?.status === 'active' ? 'danger' : 'success'}
        title={
          statusTarget?.status === 'active'
            ? `Suspend "${statusTarget?.name}"?`
            : `Activate "${statusTarget?.name}"?`
        }
        description={
          statusTarget?.status === 'active'
            ? 'Tenant will be locked from recording new billing transactions until restored.'
            : 'Tenant will immediately regain full access to their business billing dashboard.'
        }
      />
    </div>
  );
};

export default AdminTenantsPage;
