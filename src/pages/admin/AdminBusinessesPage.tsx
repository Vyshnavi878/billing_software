import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2, Plus, ExternalLink, ShieldCheck, Mail, Phone,
  Eye, CheckCircle2, AlertTriangle, RefreshCw,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  SearchInput, FilterDropdown, StatusBadge, DataTable,
  ResponsiveDataCard, ConfirmationModal, ExportButton,
} from '../../components/ui';
import { RegisterNewBusinessModal } from '../../components/admin/RegisterNewBusinessModal';
import { formatBusinessId, matchesBusinessIdSearch } from '../../utils/businessId';
import type { Tenant, TenantStatus } from '../../types';

export const AdminBusinessesPage: React.FC = () => {
  const { tenants, tenantSubscriptions, updateTenantStatus, setCurrentTenant, setRole } = useApp();
  const navigate = useNavigate();

  const subscriptionByTenantId = useMemo(() => {
    const map = new Map<string, (typeof tenantSubscriptions)[number]>();
    for (const sub of tenantSubscriptions) {
      if (!map.has(sub.tenantId)) {
        map.set(sub.tenantId, sub);
      }
    }
    return map;
  }, [tenantSubscriptions]);

  const [search, setSearch] = useState('');
  const [planFilter, setPlanFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Status Action Modal
  const [statusTarget, setStatusTarget] = useState<Tenant | null>(null);
  const [targetAction, setTargetAction] = useState<'suspend' | 'activate' | 'reactivate'>('suspend');

  // Shared Register New Business Modal
  const [showProvisionModal, setShowProvisionModal] = useState(false);

  const planFilterOptions = [
    { label: 'All Plans', value: 'all' },
    { label: 'Basic – 1 Month', value: 'basic_1m' },
    { label: 'Standard – 3 Months', value: 'standard_3m' },
    { label: 'Premium – 6 Months', value: 'premium_6m' },
    { label: 'Annual – 1 Year', value: 'annual_1y' },
    { label: '3-Year Plan – 3 Years', value: 'three_year_3y' },
  ];

  const getTenantPlanFilterKey = (t: Tenant): string | null => {
    const sub = subscriptionByTenantId.get(t.id);
    if (sub) {
      const id = sub.planId.toLowerCase();
      const name = sub.planName.toLowerCase();
      if (id === 'plan-trial' || name.includes('free trial')) return null;

      if (id === 'basic_1m' || sub.durationMonths === 1) return 'basic_1m';
      if (id === 'standard_3m' || sub.durationMonths === 3) return 'standard_3m';
      if (id === 'premium_6m' || sub.durationMonths === 6) return 'premium_6m';
      if (id === 'annual_1y' || sub.durationMonths === 12) return 'annual_1y';
      if (id === 'three_year_3y' || sub.durationMonths === 36) return 'three_year_3y';

      if (name.includes('3-year') || name.includes('3 year')) return 'three_year_3y';
      if (name.includes('annual') || sub.interval === 'yearly') return 'annual_1y';
      if (name.includes('basic') || id === 'plan-starter' || name.includes('starter')) return 'basic_1m';
      if (name.includes('standard') || id === 'plan-growth' || name.includes('growth')) return 'standard_3m';
      if (name.includes('premium') || id === 'plan-enterprise' || name.includes('enterprise')) return 'premium_6m';
    }

    if (t.status === 'trial') return null;
    if (t.plan === 'starter') return 'basic_1m';
    if (t.plan === 'growth') return 'standard_3m';
    if (t.plan === 'enterprise') return 'premium_6m';
    return null;
  };

  // Filtering
  const filteredTenants = useMemo(() => {
    return tenants.filter(t => {
      const q = search.toLowerCase();
      const matchSearch =
        !search ||
        matchesBusinessIdSearch(t.id, q) ||
        t.name.toLowerCase().includes(q) ||
        t.domain.toLowerCase().includes(q) ||
        t.ownerName.toLowerCase().includes(q) ||
        t.ownerEmail.toLowerCase().includes(q) ||
        t.ownerPhone.toLowerCase().includes(q);

      const matchPlan = planFilter === 'all' || getTenantPlanFilterKey(t) === planFilter;
      const matchStatus = statusFilter === 'all' || t.status === statusFilter;

      return matchSearch && matchPlan && matchStatus;
    });
  }, [tenants, subscriptionByTenantId, search, planFilter, statusFilter]);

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
      key: 'id',
      header: 'Business ID',
      sortable: true,
      render: (t: Tenant) => (
        <span className="font-mono text-[11px] font-semibold text-slate-500">
          {formatBusinessId(t.id)}
        </span>
      ),
    },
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
      render: (t: Tenant) => {
        const sub = subscriptionByTenantId.get(t.id);
        if (sub?.durationLabel) {
          return (
            <div className="space-y-0.5">
              <StatusBadge
                status={sub.status === 'trial' ? 'trial' : t.plan}
                label={sub.planName}
                size="sm"
                withDot={false}
              />
              <div className="text-[11px] font-medium text-slate-500">
                {sub.amount === 0 ? '₹0 (Free Trial)' : `₹${sub.amount.toLocaleString('en-IN')}`}
              </div>
            </div>
          );
        }
        return <StatusBadge status={t.plan} size="sm" />;
      },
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
        <div className="flex items-center gap-2.5 shrink-0">
          <ExportButton
            size="md"
            getExportOptions={() => ({
              title: 'Business Management Report',
              fileBaseName: 'business-management',
              sheetName: 'Businesses',
              subtitle: 'All registered merchant businesses matching active filters.',
              orientation: 'landscape',
              filters: [
                {
                  label: 'Status',
                  value: statusFilterOptions.find(o => o.value === statusFilter)?.label || statusFilter,
                },
                {
                  label: 'Plan',
                  value: planFilterOptions.find(o => o.value === planFilter)?.label || planFilter,
                },
                ...(search.trim() ? [{ label: 'Search', value: search.trim() }] : []),
              ],
              rows: filteredTenants,
              columns: [
                { header: 'Business ID', accessor: t => formatBusinessId(t.id), width: 14 },
                { header: 'Business Name', accessor: t => t.name, width: 24 },
                { header: 'Business Type', accessor: () => 'Store / Commercial', width: 18 },
                { header: 'Owner Name', accessor: t => t.ownerName, width: 20 },
                { header: 'Owner Email', accessor: t => t.ownerEmail, width: 26 },
                { header: 'Phone Number', accessor: t => t.ownerPhone, width: 18 },
                { header: 'City / Location', accessor: t => t.location, width: 22 },
                {
                  header: 'Subscription Plan',
                  accessor: t => subscriptionByTenantId.get(t.id)?.planName || t.plan,
                  type: 'status',
                  width: 22,
                },
                {
                  header: 'Subscription Start Date',
                  accessor: t => subscriptionByTenantId.get(t.id)?.startDate || t.trialStartDate || t.createdAt,
                  type: 'date',
                  width: 18,
                },
                {
                  header: 'Subscription End Date',
                  accessor: t => subscriptionByTenantId.get(t.id)?.expiryDate || t.trialExpiryDate || t.renewalDate,
                  type: 'date',
                  width: 18,
                },
                { header: 'Business Status', accessor: t => t.status, type: 'status', width: 15 },
                { header: 'Registration Date', accessor: t => t.createdAt, type: 'date', width: 16 },
              ],
            })}
          />
          <button
            type="button"
            onClick={() => setShowProvisionModal(true)}
            className="btn-primary text-xs py-2 px-4 shadow-sm shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Register Business</span>
          </button>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="flex-1">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search businesses by ID, name, email, phone or domain..."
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
                { label: 'Business ID', value: <span className="font-mono">{formatBusinessId(t.id)}</span> },
                { label: 'Owner', value: t.ownerName },
                {
                  label: 'Plan',
                  value: (() => {
                    const sub = subscriptionByTenantId.get(t.id);
                    return sub?.durationLabel ? (
                      <StatusBadge
                        status={sub.status === 'trial' ? 'trial' : t.plan}
                        label={sub.planName}
                        size="sm"
                        withDot={false}
                      />
                    ) : (
                      <StatusBadge status={t.plan} size="sm" withDot={false} />
                    );
                  })(),
                },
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

      {/* Shared Register New Business Modal */}
      <RegisterNewBusinessModal
        isOpen={showProvisionModal}
        onClose={() => setShowProvisionModal(false)}
      />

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
