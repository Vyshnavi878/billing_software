import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2, Plus, ExternalLink, ShieldCheck, Mail, Phone,
  Eye, CheckCircle2, AlertTriangle, RefreshCw, History, ShieldAlert,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  SearchInput, FilterDropdown, StatusBadge, DataTable,
  ResponsiveDataCard, Modal, ExportButton,
} from '../../components/ui';
import { RegisterNewBusinessModal } from '../../components/admin/RegisterNewBusinessModal';
import { formatBusinessId, matchesBusinessIdSearch } from '../../utils/businessId';
import type { Tenant, TenantStatus } from '../../types';

interface SuspensionAuditEntry {
  id: string;
  tenantId: string;
  tenantName: string;
  action: 'suspend' | 'unsuspend';
  reason: string;
  notes?: string;
  actor: string;
  timestamp: string;
  restoredStatus?: TenantStatus;
}

const SUSPENSION_HISTORY_KEY = 'billflow_suspension_history';

function loadSuspensionHistory(): SuspensionAuditEntry[] {
  try {
    const raw = localStorage.getItem(SUSPENSION_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSuspensionHistory(entries: SuspensionAuditEntry[]) {
  try {
    localStorage.setItem(SUSPENSION_HISTORY_KEY, JSON.stringify(entries));
  } catch {
    // ignore storage quota errors
  }
}

export const AdminBusinessesPage: React.FC = () => {
  const {
    tenants,
    currentTenant,
    tenantSubscriptions,
    updateTenantStatus,
    setCurrentTenant,
    setRole,
    setOwnerSubscriptionState,
    setOwnerSubscriptionDetails,
    showToast,
  } = useApp();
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
  const [targetAction, setTargetAction] = useState<'suspend' | 'activate' | 'unsuspend'>('suspend');
  const [suspensionReason, setSuspensionReason] = useState('');
  const [suspensionNotes, setSuspensionNotes] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [suspensionHistory, setSuspensionHistory] = useState<SuspensionAuditEntry[]>(() => loadSuspensionHistory());
  const [showAuditModal, setShowAuditModal] = useState(false);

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

  const handleOpenStatusModal = (t: Tenant, action: 'suspend' | 'activate' | 'unsuspend') => {
    setStatusTarget(t);
    setTargetAction(action);
    setSuspensionReason('');
    setSuspensionNotes('');
    setReasonError('');
  };

  const evaluateRestoredStatus = (t: Tenant): { status: TenantStatus; ownerState: 'active' | 'trial' | 'trial_expired' | 'expired_restricted'; message: string } => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const sub = subscriptionByTenantId.get(t.id);
    const isTrial = sub?.status === 'trial' || sub?.planId === 'plan-trial' || (!sub && Boolean(t.trialExpiryDate && !t.renewalDate));
    const expiryRaw = sub?.expiryDate || (isTrial ? t.trialExpiryDate : t.renewalDate);
    const expiryDate = expiryRaw ? new Date(`${expiryRaw}T00:00:00`) : null;
    const isExpired = expiryDate ? expiryDate.getTime() < today.getTime() : false;

    if (isTrial) {
      if (isExpired) {
        return {
          status: 'expired',
          ownerState: 'trial_expired',
          message: 'Trial expired during suspension — owner will be redirected to select a subscription plan.',
        };
      }
      return {
        status: 'trial',
        ownerState: 'trial',
        message: 'Trial is still valid — owner trial access will be restored.',
      };
    }

    if (isExpired) {
      return {
        status: 'expired',
        ownerState: 'expired_restricted',
        message: 'Paid subscription expired during suspension — owner will be redirected to subscription renewal.',
      };
    }

    return {
      status: 'active',
      ownerState: 'active',
      message: 'Paid subscription is still valid — full owner dashboard access will be restored.',
    };
  };

  const handleConfirmStatusChange = () => {
    if (!statusTarget) return;

    if (targetAction === 'suspend') {
      const trimmedReason = suspensionReason.trim();
      if (!trimmedReason) {
        setReasonError('Suspension reason is required.');
        return;
      }
      updateTenantStatus(statusTarget.id, 'suspended');

      if (currentTenant?.id === statusTarget.id) {
        setOwnerSubscriptionDetails({ suspensionReason: trimmedReason });
        setOwnerSubscriptionState('suspended');
      }

      const entry: SuspensionAuditEntry = {
        id: `SUSP-${Date.now()}`,
        tenantId: statusTarget.id,
        tenantName: statusTarget.name,
        action: 'suspend',
        reason: trimmedReason,
        notes: suspensionNotes.trim() || undefined,
        actor: 'Super Admin',
        timestamp: new Date().toISOString(),
      };
      const updated = [entry, ...suspensionHistory];
      setSuspensionHistory(updated);
      saveSuspensionHistory(updated);
      showToast(`${statusTarget.name} has been suspended. Owner access revoked.`, 'warning');
      setStatusTarget(null);
      return;
    }

    const restored = evaluateRestoredStatus(statusTarget);
    updateTenantStatus(statusTarget.id, restored.status);

    if (currentTenant?.id === statusTarget.id) {
      setOwnerSubscriptionDetails({ suspensionReason: undefined });
      setOwnerSubscriptionState(restored.ownerState);
    }

    const entry: SuspensionAuditEntry = {
      id: `UNSUSP-${Date.now()}`,
      tenantId: statusTarget.id,
      tenantName: statusTarget.name,
      action: 'unsuspend',
      reason: suspensionReason.trim() || (targetAction === 'unsuspend' ? 'Account unsuspended by Admin' : 'Account reactivated by Admin'),
      notes: suspensionNotes.trim() || undefined,
      actor: 'Super Admin',
      timestamp: new Date().toISOString(),
      restoredStatus: restored.status,
    };
    const updated = [entry, ...suspensionHistory];
    setSuspensionHistory(updated);
    saveSuspensionHistory(updated);
    showToast(`${statusTarget.name} unsuspended. ${restored.message}`, restored.status === 'expired' ? 'warning' : 'success');
    setStatusTarget(null);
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
          {t.status === 'suspended' ? (
            <button
              type="button"
              onClick={() => handleOpenStatusModal(t, 'unsuspend')}
              className="px-2 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200 transition-colors cursor-pointer"
            >
              Unsuspend
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleOpenStatusModal(t, 'suspend')}
              className="px-2 py-1 text-[11px] font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg border border-rose-200 transition-colors cursor-pointer"
            >
              Suspend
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
          <button
            type="button"
            onClick={() => setShowAuditModal(true)}
            className="btn-secondary text-xs py-2 px-3.5 shrink-0 flex items-center gap-1.5"
          >
            <History className="w-3.5 h-3.5" />
            <span>Suspension Log</span>
            {suspensionHistory.length > 0 && (
              <span className="ml-0.5 px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-slate-100 text-slate-600">
                {suspensionHistory.length}
              </span>
            )}
          </button>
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
                  {t.status === 'suspended' ? (
                    <button
                      type="button"
                      onClick={() => handleOpenStatusModal(t, 'unsuspend')}
                      className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-emerald-50 text-emerald-700"
                    >
                      Unsuspend
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleOpenStatusModal(t, 'suspend')}
                      className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-rose-50 text-rose-700"
                    >
                      Suspend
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

      {/* Suspend / Unsuspend Modal with mandatory reason, notes, and audit history */}
      <Modal
        isOpen={!!statusTarget}
        onClose={() => setStatusTarget(null)}
        title={
          targetAction === 'suspend'
            ? 'Suspend Business Account'
            : 'Unsuspend Business Account'
        }
        subtitle={
          statusTarget
            ? `${statusTarget.name} (${formatBusinessId(statusTarget.id)})`
            : undefined
        }
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setStatusTarget(null)}
              className="btn-secondary text-xs py-2 px-4"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmStatusChange}
              className={`text-xs font-semibold py-2 px-4 rounded-xl text-white transition-colors cursor-pointer ${
                targetAction === 'suspend'
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              {targetAction === 'suspend' ? 'Confirm Suspend' : 'Unsuspend Business'}
            </button>
          </div>
        }
      >
        {statusTarget && (
          <div className="space-y-4">
            <div className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
              targetAction === 'suspend'
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}>
              {targetAction === 'suspend' ? (
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              )}
              <div className="space-y-1">
                <p className="font-semibold">
                  Business Name: <span className="font-bold">{statusTarget.name}</span>
                </p>
                {targetAction === 'suspend' ? (
                  <p className="text-[11px] leading-relaxed">
                    Suspending this account immediately revokes owner access to all business operations. The owner can still sign in to view the Account Suspended screen, contact support, or log out. All invoices, customers, inventory, subscription dates, and payment history are preserved intact.
                  </p>
                ) : (
                  <p className="text-[11px] leading-relaxed">
                    {evaluateRestoredStatus(statusTarget).message}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {targetAction === 'suspend' ? 'Suspension Reason *' : 'Unsuspension Reason (optional)'}
              </label>
              <textarea
                rows={3}
                value={suspensionReason}
                onChange={e => {
                  setSuspensionReason(e.target.value);
                  if (reasonError) setReasonError('');
                }}
                placeholder={
                  targetAction === 'suspend'
                    ? 'Enter the mandatory reason for suspending this business (visible to the owner)...'
                    : 'Optional note explaining why access is being restored...'
                }
                className={`input-field text-xs w-full resize-none ${reasonError ? 'border-rose-400 focus:ring-rose-200' : ''}`}
              />
              {reasonError && (
                <p className="text-[11px] text-rose-600 mt-1 font-medium">{reasonError}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Internal Admin Notes <span className="text-slate-400 font-normal">(optional, hidden from owner)</span>
              </label>
              <textarea
                rows={2}
                value={suspensionNotes}
                onChange={e => setSuspensionNotes(e.target.value)}
                placeholder="Internal compliance references, ticket ID, or audit notes..."
                className="input-field text-xs w-full resize-none"
              />
            </div>

            {(() => {
              const targetHistory = suspensionHistory.filter(h => h.tenantId === statusTarget.id).slice(0, 4);
              if (targetHistory.length === 0) return null;
              return (
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5" />
                    Recent Suspension History
                  </h4>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {targetHistory.map(item => (
                      <div key={item.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-[11px] space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`font-bold uppercase ${item.action === 'suspend' ? 'text-rose-600' : 'text-emerald-600'}`}>
                            {item.action === 'suspend' ? 'Suspended' : `Unsuspended${item.restoredStatus ? ` → ${item.restoredStatus}` : ''}`}
                          </span>
                          <span className="text-slate-400 font-mono">
                            {new Date(item.timestamp).toLocaleString('en-IN')}
                          </span>
                        </div>
                        <p className="text-slate-700">{item.reason}</p>
                        {item.notes && <p className="text-slate-400 italic">Note: {item.notes}</p>}
                        <p className="text-[10px] text-slate-400">By: {item.actor}</p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </Modal>

      {/* Platform-wide Suspension Audit Log Modal */}
      <Modal
        isOpen={showAuditModal}
        onClose={() => setShowAuditModal(false)}
        title="Business Suspension Audit Log"
        subtitle="Chronological history of manual account suspensions and unsuspensions"
        size="lg"
        footer={
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowAuditModal(false)}
              className="btn-secondary text-xs py-2 px-4"
            >
              Close
            </button>
          </div>
        }
      >
        {suspensionHistory.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-400">
            No manual suspension or unsuspension actions recorded yet.
          </div>
        ) : (
          <div className="space-y-2 max-h-[60vh] overflow-y-auto">
            {suspensionHistory.map(entry => (
              <div key={entry.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 text-xs space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                      entry.action === 'suspend'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}>
                      {entry.action === 'suspend' ? 'Suspended' : 'Unsuspended'}
                    </span>
                    <span className="font-bold text-slate-800">{entry.tenantName}</span>
                    <span className="font-mono text-[11px] text-slate-400">{formatBusinessId(entry.tenantId)}</span>
                    {entry.restoredStatus && (
                      <span className="text-[10px] text-slate-500">→ Restored as <span className="font-semibold uppercase">{entry.restoredStatus}</span></span>
                    )}
                  </div>
                  <span className="font-mono text-[11px] text-slate-400">
                    {new Date(entry.timestamp).toLocaleString('en-IN')}
                  </span>
                </div>
                <p className="text-slate-700"><span className="font-semibold">Reason:</span> {entry.reason}</p>
                {entry.notes && (
                  <p className="text-slate-500"><span className="font-semibold">Internal Notes:</span> {entry.notes}</p>
                )}
                <p className="text-[10px] text-slate-400">Action by: {entry.actor}</p>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AdminBusinessesPage;
