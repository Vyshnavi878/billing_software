import React, { useState, useMemo } from 'react';
import { Eye, ArrowUpRight, Calendar, RefreshCw, Ban, AlertCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  PageHeader,
  SearchInput,
  StatusBadge,
  DataTable,
  Modal,
  Button,
  Select,
  Textarea,
  ExportButton,
  type Column,
} from '../../components/ui';
import {
  formatIsoDate,
  calculateSubscriptionEndDate,
} from '../../data/subscriptionPlanCatalog';
import { formatBusinessId, matchesBusinessIdSearch } from '../../utils/businessId';
import { getRemainingTrialDays, formatTrialDisplayDate } from '../../utils/trialUtils';
import type { Tenant, TenantSubscription } from '../../types';

type AllowedSubscriptionStatus = 'active' | 'trial' | 'expired' | 'cancelled';

const STATUS_TABS: { label: string; value: 'all' | AllowedSubscriptionStatus }[] = [
  { label: 'All Subscriptions', value: 'all' },
  { label: 'Active', value: 'active' },
  { label: 'Trial', value: 'trial' },
  { label: 'Expired', value: 'expired' },
  { label: 'Cancelled', value: 'cancelled' },
];

type DerivedSubscription = TenantSubscription & {
  effectiveStatus: AllowedSubscriptionStatus;
  scheduledToCancel: boolean;
};

/**
 * Automatically derives subscription status from cancellation state,
 * payment status, and expiry date (only Active, Trial, Expired, Cancelled).
 */
const resolveEffectiveStatus = (
  sub: TenantSubscription,
  tenant: Tenant | undefined,
  todayIso: string
): { effectiveStatus: AllowedSubscriptionStatus; scheduledToCancel: boolean } => {
  const expiry = (sub.expiryDate || sub.renewalDate || '').slice(0, 10);
  const paymentStatus = tenant?.paymentStatus;

  if (sub.status === 'cancelled' || sub.cancellationMode === 'immediate') {
    return { effectiveStatus: 'cancelled', scheduledToCancel: false };
  }

  if (sub.cancellationMode === 'period_end') {
    if (expiry && expiry < todayIso) {
      return { effectiveStatus: 'cancelled', scheduledToCancel: false };
    }
    return {
      effectiveStatus: sub.status === 'trial' ? 'trial' : 'active',
      scheduledToCancel: true,
    };
  }

  if (sub.status === 'expired' || sub.status === 'past_due' || sub.status === 'suspended') {
    return { effectiveStatus: 'expired', scheduledToCancel: false };
  }

  if (paymentStatus === 'failed' || paymentStatus === 'overdue') {
    return { effectiveStatus: 'expired', scheduledToCancel: false };
  }

  if (expiry && expiry < todayIso) {
    return { effectiveStatus: 'expired', scheduledToCancel: false };
  }

  if (sub.status === 'trial') {
    return { effectiveStatus: 'trial', scheduledToCancel: false };
  }

  return { effectiveStatus: 'active', scheduledToCancel: false };
};

export const AdminSubscriptionsPage: React.FC = () => {
  const {
    tenants,
    tenantSubscriptions,
    subscriptionPlans,
    adminSubscriptionPayments,
    auditLogs,
    addAuditLog,
    updateTenantSubscription,
    cancelTenantSubscription,
    showToast,
  } = useApp();
  const tenantById = useMemo(() => new Map(tenants.map(t => [t.id, t])), [tenants]);
  const todayIso = useMemo(() => formatIsoDate(new Date()), []);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AllowedSubscriptionStatus>('all');
  const [selectedSub, setSelectedSub] = useState<DerivedSubscription | null>(null);
  const [upgradeTarget, setUpgradeTarget] = useState<DerivedSubscription | null>(null);
  const [nextPlanId, setNextPlanId] = useState('standard_3m');
  const [confirmPlanChange, setConfirmPlanChange] = useState(false);

  // Cancellation Modal state (default: cancel at end of current paid period)
  const [cancelTarget, setCancelTarget] = useState<DerivedSubscription | null>(null);
  const [cancelMode, setCancelMode] = useState<'period_end' | 'immediate'>('period_end');
  const [cancelReason, setCancelReason] = useState('');
  const [extendTarget, setExtendTarget] = useState<TenantSubscription | null>(null);
  const [extendDays, setExtendDays] = useState('7');
  const [trialExtensions, setTrialExtensions] = useState<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem('billflow_trial_extensions');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const derivedSubscriptions = useMemo<DerivedSubscription[]>(
    () =>
      tenantSubscriptions.map(s => {
        const { effectiveStatus, scheduledToCancel } = resolveEffectiveStatus(
          s,
          tenantById.get(s.tenantId),
          todayIso
        );
        return { ...s, effectiveStatus, scheduledToCancel };
      }),
    [tenantSubscriptions, tenantById, todayIso]
  );

  const filteredSubscriptions = useMemo(() => {
    return derivedSubscriptions.filter(s => {
      const q = search.toLowerCase();
      const matchSearch =
        !search ||
        matchesBusinessIdSearch(s.tenantId, q) ||
        s.tenantName.toLowerCase().includes(q) ||
        s.planName.toLowerCase().includes(q);
      const matchStatus = statusFilter === 'all' || s.effectiveStatus === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [derivedSubscriptions, search, statusFilter]);

  const availablePlans = useMemo(() => {
    return subscriptionPlans.filter(p => p.status !== 'archived' && p.status !== 'inactive');
  }, [subscriptionPlans]);

  const openUpgradeModal = (sub: DerivedSubscription) => {
    setUpgradeTarget(sub);
    const matched = availablePlans.find(
      p => p.id === sub.planId || p.name.toLowerCase() === sub.planName.toLowerCase().split('(')[0].trim()
    );
    setNextPlanId(matched?.id || availablePlans[0]?.id || subscriptionPlans[0]?.id || '');
    setConfirmPlanChange(false);
  };

  const selectedUpgradePlan = useMemo(() => {
    return (
      availablePlans.find(p => p.id === nextPlanId) ||
      subscriptionPlans.find(p => p.id === nextPlanId) ||
      availablePlans[0] ||
      subscriptionPlans[0]
    );
  }, [availablePlans, subscriptionPlans, nextPlanId]);

  const upgradePreview = useMemo(() => {
    if (!selectedUpgradePlan) return null;
    const durationMonths = selectedUpgradePlan.durationMonths || 1;
    const durationLabel = selectedUpgradePlan.durationLabel || `${durationMonths} Month${durationMonths > 1 ? 's' : ''}`;
    const price =
      typeof selectedUpgradePlan.price === 'number'
        ? selectedUpgradePlan.price
        : selectedUpgradePlan.priceMonthly;
    const newExpiryDate = calculateSubscriptionEndDate(todayIso, durationMonths, false);
    return {
      plan: selectedUpgradePlan,
      durationLabel,
      durationMonths,
      price,
      newExpiryDate,
      payableAmount: price,
    };
  }, [selectedUpgradePlan, todayIso]);

  const buildRenewalHistory = (sub: DerivedSubscription) => {
    const entries: {
      id: string;
      activity:
        | 'Subscription Activated'
        | 'Subscription Renewed'
        | 'Plan Changed'
        | 'Renewal Due'
        | 'Payment Failed'
        | 'Subscription Cancelled';
      detail: string;
      date: string;
      amount: number;
      paymentStatus: 'paid' | 'pending' | 'failed' | 'refunded' | 'cancelled';
      statusLabel: string;
    }[] = [];

    const tenantPayments = adminSubscriptionPayments.filter(
      p => p.tenantId === sub.tenantId || p.tenantName === sub.tenantName
    );

    tenantPayments.forEach(p => {
      const isFirst = p.date <= sub.startDate;
      if (p.status === 'failed') {
        entries.push({
          id: `pay-${p.id}`,
          activity: 'Payment Failed',
          detail: `${p.planName}${p.failureReason ? ` — ${p.failureReason}` : ''}`,
          date: p.date,
          amount: p.amount,
          paymentStatus: 'failed',
          statusLabel: 'Failed',
        });
      } else if (p.status === 'pending') {
        entries.push({
          id: `pay-${p.id}`,
          activity: 'Renewal Due',
          detail: `${p.planName} — Awaiting payment confirmation`,
          date: p.date,
          amount: p.amount,
          paymentStatus: 'pending',
          statusLabel: 'Pending',
        });
      } else if (p.status === 'refunded') {
        entries.push({
          id: `pay-${p.id}`,
          activity: 'Subscription Renewed',
          detail: `${p.planName} — Payment refunded`,
          date: p.date,
          amount: p.amount,
          paymentStatus: 'refunded',
          statusLabel: 'Refunded',
        });
      } else {
        entries.push({
          id: `pay-${p.id}`,
          activity: isFirst ? 'Subscription Activated' : 'Subscription Renewed',
          detail: `${p.planName} (Ref: ${p.reference})`,
          date: p.date,
          amount: p.amount,
          paymentStatus: 'paid',
          statusLabel: 'Paid',
        });
      }
    });

    const tenantAudits = auditLogs.filter(
      l =>
        (l.tenantId === sub.tenantId || l.tenantName === sub.tenantName) &&
        (l.action.includes('Plan Changed') ||
          l.action.includes('Cancelled') ||
          l.action.includes('Renewed'))
    );

    tenantAudits.forEach(log => {
      if (log.action.includes('Plan Changed')) {
        entries.push({
          id: `audit-${log.id}`,
          activity: 'Plan Changed',
          detail: log.details,
          date: log.timestamp.slice(0, 10),
          amount: sub.amount,
          paymentStatus: 'paid',
          statusLabel: 'Recorded',
        });
      } else if (log.action.includes('Cancelled')) {
        entries.push({
          id: `audit-${log.id}`,
          activity: 'Subscription Cancelled',
          detail: log.details,
          date: log.timestamp.slice(0, 10),
          amount: 0,
          paymentStatus: 'cancelled',
          statusLabel: 'Cancelled',
        });
      }
    });

    if (!entries.some(e => e.activity === 'Subscription Activated')) {
      entries.push({
        id: `init-${sub.id}`,
        activity: 'Subscription Activated',
        detail: `${sub.planName}`,
        date: sub.startDate,
        amount: sub.amount,
        paymentStatus: sub.effectiveStatus === 'trial' ? 'pending' : 'paid',
        statusLabel: sub.effectiveStatus === 'trial' ? 'Trial' : 'Paid',
      });
    }

    if (sub.cancelledAt && !entries.some(e => e.activity === 'Subscription Cancelled')) {
      entries.push({
        id: `cancel-${sub.id}`,
        activity: 'Subscription Cancelled',
        detail: sub.cancellationReason || (sub.scheduledToCancel ? 'Scheduled at period end' : 'Cancelled by Admin'),
        date: sub.cancelledAt,
        amount: 0,
        paymentStatus: 'cancelled',
        statusLabel: 'Cancelled',
      });
    }

    if (sub.autoRenew && sub.effectiveStatus === 'active' && !sub.scheduledToCancel) {
      entries.push({
        id: `due-${sub.id}`,
        activity: 'Renewal Due',
        detail: `Upcoming renewal for ${sub.planName}`,
        date: sub.renewalDate || sub.expiryDate || todayIso,
        amount: sub.amount,
        paymentStatus: 'pending',
        statusLabel: 'Pending',
      });
    }

    return entries.sort((a, b) => b.date.localeCompare(a.date));
  };

  const openCancelModal = (sub: DerivedSubscription) => {
    setCancelTarget(sub);
    setCancelMode('period_end');
    setCancelReason('');
  };

  const handleConfirmCancel = () => {
    if (!cancelTarget) return;
    cancelTenantSubscription(cancelTarget.id, {
      mode: cancelMode,
      reason: cancelReason,
    });
    setCancelTarget(null);
    setCancelReason('');
  };

  const handleApplyPlanChange = () => {
    if (!upgradeTarget || !upgradePreview) return;
    const { plan, durationLabel, durationMonths, price, newExpiryDate } = upgradePreview;
    const previousPlan = upgradeTarget.planName;

    updateTenantSubscription(upgradeTarget.id, {
      planId: plan.id,
      planName: `${plan.name} (${durationLabel})`,
      interval: durationMonths >= 12 ? 'yearly' : 'monthly',
      durationLabel,
      durationMonths,
      startDate: todayIso,
      expiryDate: newExpiryDate,
      renewalDate: newExpiryDate,
      amount: price,
      status: 'active',
      autoRenew: true,
      cancellationMode: undefined,
      cancelledAt: undefined,
      cancellationReason: undefined,
    });

    addAuditLog({
      tenantId: upgradeTarget.tenantId,
      tenantName: upgradeTarget.tenantName,
      actor: 'Super Admin',
      role: 'platform_admin',
      action: 'Plan Changed',
      details: `Changed plan from ${previousPlan} to ${plan.name} (${durationLabel}) — ₹${price.toLocaleString('en-IN')}. New expiry: ${newExpiryDate}.`,
      ipAddress: '10.0.0.1',
      status: 'success',
    });

    showToast(
      `${upgradeTarget.tenantName} moved to ${plan.name} (${durationLabel}) — ₹${price.toLocaleString('en-IN')}`,
      'success'
    );
    setConfirmPlanChange(false);
    setUpgradeTarget(null);
  };

  const canCancel = (s: DerivedSubscription) =>
    (s.effectiveStatus === 'active' || s.effectiveStatus === 'trial') && !s.scheduledToCancel;

  const columns: Column<DerivedSubscription>[] = [
    {
      key: 'tenantName',
      header: 'Business',
      sortable: true,
      render: s => (
        <div>
          <span className="font-bold text-slate-900 block">{s.tenantName}</span>
          <span className="font-mono text-[10px] text-slate-400">{formatBusinessId(s.tenantId)}</span>
        </div>
      ),
    },
    {
      key: 'planName',
      header: 'Plan',
      sortable: true,
      render: s => <span className="font-semibold text-slate-700">{s.planName}</span>,
    },
    {
      key: 'interval',
      header: 'Billing Cycle',
      sortable: true,
      render: s => (
        <span className="capitalize text-slate-600 font-medium">
          {s.durationLabel || s.interval}
        </span>
      ),
    },
    {
      key: 'startDate',
      header: 'Start Date',
      sortable: true,
      render: s => <span className="text-slate-500 font-mono">{s.startDate}</span>,
    },
    {
      key: 'expiryDate',
      header: 'Expiry Date',
      sortable: true,
      render: s => <span className="text-slate-700 font-mono font-semibold">{s.expiryDate || s.renewalDate}</span>,
    },
    {
      key: 'effectiveStatus',
      header: 'Status',
      sortable: true,
      render: s => (
        <div className="space-y-0.5">
          <StatusBadge status={s.effectiveStatus} size="sm" />
          {s.scheduledToCancel && (
            <p className="text-[10px] font-medium text-amber-700">
              Cancels {s.expiryDate || s.renewalDate}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      sortable: true,
      align: 'right',
      render: s => (
        <span className="font-bold text-slate-900">
          {s.durationLabel
            ? s.amount === 0
              ? '₹0 (Trial)'
              : `₹${s.amount.toLocaleString('en-IN')} / ${s.durationLabel}`
            : `₹${s.amount.toLocaleString('en-IN')}/${s.interval === 'yearly' ? 'yr' : 'mo'}`}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: s => (
        <div className="inline-flex items-center gap-1.5">
          <Button size="sm" variant="ghost" leftIcon={Eye} onClick={() => setSelectedSub(s)}>
            Details
          </Button>
          <Button size="sm" variant="secondary" leftIcon={ArrowUpRight} onClick={() => openUpgradeModal(s)}>
            Change Plan
          </Button>
          {canCancel(s) && (
            <Button
              size="sm"
              variant="danger-outline"
              leftIcon={Ban}
              onClick={() => openCancelModal(s)}
            >
              Cancel
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subscriptions"
        subtitle="Track active, trial, expired, and cancelled tenant subscriptions."
        breadcrumbs={[
          { label: 'Admin', to: '/admin/dashboard' },
          { label: 'Subscriptions' },
        ]}
        actions={
          <ExportButton
            size="md"
            getExportOptions={() => ({
              title: 'Subscriptions Report',
              fileBaseName: 'subscriptions',
              sheetName: 'Subscriptions',
              subtitle: 'Business subscription agreements matching active filters.',
              orientation: 'landscape',
              filters: [
                {
                  label: 'Status',
                  value: STATUS_TABS.find(t => t.value === statusFilter)?.label || statusFilter,
                },
                ...(search.trim() ? [{ label: 'Search', value: search.trim() }] : []),
              ],
              rows: filteredSubscriptions,
              columns: [
                { header: 'Business ID', accessor: s => formatBusinessId(s.tenantId), width: 14 },
                { header: 'Business Name', accessor: s => s.tenantName, width: 24 },
                { header: 'Owner Name', accessor: s => tenantById.get(s.tenantId)?.ownerName || '—', width: 20 },
                { header: 'Subscription Plan', accessor: s => s.planName, width: 24 },
                { header: 'Duration', accessor: s => s.durationLabel || s.interval, type: 'status', width: 15 },
                { header: 'Start Date', accessor: s => s.startDate, type: 'date', width: 14 },
                { header: 'End Date', accessor: s => s.expiryDate || s.renewalDate, type: 'date', width: 14 },
                { header: 'Renewal Date', accessor: s => s.renewalDate, type: 'date', width: 14 },
                { header: 'Subscription Status', accessor: s => s.effectiveStatus, type: 'status', width: 16 },
                {
                  header: 'Payment Status',
                  accessor: s =>
                    tenantById.get(s.tenantId)?.paymentStatus ||
                    (s.effectiveStatus === 'active' ? 'paid' : s.effectiveStatus === 'trial' ? 'trial' : 'pending'),
                  type: 'status',
                  width: 15,
                },
                { header: 'Cancelled Date', accessor: s => s.cancelledAt || '—', type: 'date', width: 15 },
                { header: 'Cancellation Reason', accessor: s => s.cancellationReason || '—', width: 28 },
              ],
            })}
          />
        }
      />

      {/* Status Tabs (Active, Trial, Expired, Cancelled only) */}
      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-thin border-b border-slate-200 pb-2">
        {STATUS_TABS.map(tab => {
          const count =
            tab.value === 'all'
              ? derivedSubscriptions.length
              : derivedSubscriptions.filter(s => s.effectiveStatus === tab.value).length;
          const active = statusFilter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                active
                  ? 'bg-primary-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                  active ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search business or plan..."
          className="w-full sm:w-72"
        />
        <span className="text-xs text-slate-500">
          Showing <strong className="text-slate-900">{filteredSubscriptions.length}</strong> subscriptions
        </span>
      </div>

      <DataTable
        data={filteredSubscriptions}
        columns={columns}
        keyExtractor={s => s.id}
        pageSize={8}
        emptyTitle="No subscriptions found"
        emptyDescription="Try switching the status tab or clearing your search."
      />

      {/* Subscription Details & Renewal History Modal */}
      <Modal
        isOpen={!!selectedSub}
        onClose={() => setSelectedSub(null)}
        title={selectedSub?.tenantName}
        subtitle="Subscription agreement and renewal history"
        footer={
          <>
            <Button variant="secondary" onClick={() => setSelectedSub(null)}>
              Close
            </Button>
            {selectedSub && canCancel(selectedSub) && (
              <Button
                variant="danger-outline"
                leftIcon={Ban}
                onClick={() => {
                  const target = selectedSub;
                  setSelectedSub(null);
                  openCancelModal(target);
                }}
              >
                Cancel Subscription
              </Button>
            )}
            {selectedSub && (
              <Button
                onClick={() => {
                  const target = selectedSub;
                  setSelectedSub(null);
                  openUpgradeModal(target);
                }}
              >
                Upgrade / Downgrade Plan
              </Button>
            )}
          </>
        }
      >
        {selectedSub && (
          <div className="space-y-5 text-xs">
            <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <div>
                <p className="text-slate-400">Business Name</p>
                <p className="font-bold text-slate-900 mt-0.5">{selectedSub.tenantName}</p>
                <p className="font-mono text-[10px] text-slate-500 mt-0.5">{formatBusinessId(selectedSub.tenantId)}</p>
              </div>
              {selectedSub.status === 'trial' && (() => {
                const effExpiry = trialExtensions[selectedSub.id] || selectedSub.expiryDate || selectedSub.renewalDate;
                const remDays = getRemainingTrialDays(effExpiry);
                return (
                  <div className="col-span-2 p-3 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-bold text-amber-900">
                        14-Day Free Trial · {remDays} {remDays === 1 ? 'Day' : 'Days'} Remaining
                      </p>
                      <p className="text-[11px] text-amber-800 mt-0.5">
                        Start: {formatTrialDisplayDate(selectedSub.startDate)} · End: {formatTrialDisplayDate(effExpiry)}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setExtendTarget(selectedSub);
                        setExtendDays('7');
                      }}
                    >
                      Extend Trial
                    </Button>
                  </div>
                );
              })()}
              <div>
                <p className="text-slate-400">Current Plan</p>
                <p className="font-bold text-slate-900 mt-0.5">{selectedSub.planName}</p>
              </div>
              <div>
                <p className="text-slate-400">Subscription Duration</p>
                <p className="font-semibold text-slate-800 mt-0.5">
                  {selectedSub.durationLabel || (selectedSub.durationMonths ? `${selectedSub.durationMonths} Month${selectedSub.durationMonths > 1 ? 's' : ''}` : 'Fixed Term')}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Subscription Price</p>
                <p className="font-bold text-slate-900 mt-0.5">
                  {selectedSub.amount === 0
                    ? '₹0 (Free Trial)'
                    : `₹${selectedSub.amount.toLocaleString('en-IN')}`}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Subscription Status</p>
                <div className="mt-0.5">
                  <StatusBadge status={selectedSub.effectiveStatus} size="sm" />
                </div>
              </div>
              <div>
                <p className="text-slate-400">Start Date</p>
                <p className="font-mono text-slate-800 mt-0.5">{selectedSub.startDate}</p>
              </div>
              <div>
                <p className="text-slate-400">Expiry Date</p>
                <p className="font-mono font-bold text-slate-800 mt-0.5">
                  {selectedSub.expiryDate || selectedSub.renewalDate}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Next Renewal Date</p>
                <p className="font-mono text-slate-800 mt-0.5">
                  {selectedSub.autoRenew &&
                  selectedSub.effectiveStatus === 'active' &&
                  !selectedSub.scheduledToCancel
                    ? selectedSub.renewalDate || selectedSub.expiryDate
                    : 'Not Scheduled'}
                </p>
              </div>
            </div>

            {(selectedSub.cancelledAt || selectedSub.scheduledToCancel) && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 space-y-1">
                <div className="flex items-center gap-1.5 font-bold">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    {selectedSub.cancellationMode === 'period_end' && selectedSub.scheduledToCancel
                      ? `Scheduled to cancel on ${selectedSub.expiryDate || selectedSub.renewalDate}`
                      : `Cancelled on ${selectedSub.cancelledAt || '—'}`}
                  </span>
                </div>
                {selectedSub.scheduledToCancel && (
                  <p className="text-[11px] text-amber-800">
                    Owner Dashboard access continues until the paid expiry date, then stops automatically.
                  </p>
                )}
                {selectedSub.cancellationReason && (
                  <p className="text-[11px] text-amber-800">
                    <strong>Reason:</strong> {selectedSub.cancellationReason}
                  </p>
                )}
              </div>
            )}

            <div>
              <h4 className="font-bold text-slate-900 flex items-center gap-1.5 mb-2.5">
                <RefreshCw className="w-3.5 h-3.5 text-primary-600" />
                Renewal History
              </h4>
              <div className="space-y-2">
                {buildRenewalHistory(selectedSub).map(ev => (
                  <div key={ev.id} className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-100 bg-white">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800">{ev.activity}</p>
                        <p className="text-[11px] text-slate-500 truncate">{ev.detail}</p>
                        <p className="text-[10px] font-mono text-slate-400 mt-0.5">{ev.date}</p>
                      </div>
                    </div>
                    <div className="text-right shrink-0 space-y-1">
                      <p className="font-bold text-slate-900">
                        {ev.amount > 0 ? `₹${ev.amount.toLocaleString('en-IN')}` : '—'}
                      </p>
                      <StatusBadge
                        status={ev.paymentStatus === 'cancelled' ? 'expired' : ev.paymentStatus}
                        label={ev.statusLabel}
                        size="sm"
                        withDot={false}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Cancel Subscription Modal */}
      <Modal
        isOpen={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        title="Cancel Subscription"
        subtitle={cancelTarget ? `Manage cancellation for ${cancelTarget.tenantName}` : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={() => setCancelTarget(null)}>
              Keep Subscription
            </Button>
            <Button variant="danger" onClick={handleConfirmCancel}>
              Confirm Cancellation
            </Button>
          </>
        }
      >
        {cancelTarget && (
          <div className="space-y-4 text-xs">
            <div className="space-y-2.5">
              <label
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                  cancelMode === 'period_end'
                    ? 'bg-primary-50/70 border-primary-400 ring-2 ring-primary-100'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="cancel-mode"
                  checked={cancelMode === 'period_end'}
                  onChange={() => setCancelMode('period_end')}
                  className="mt-0.5 text-primary-600 focus:ring-primary-500"
                />
                <div>
                  <p className="font-bold text-slate-900">Cancel at end of current period (Recommended)</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Business keeps Owner Dashboard access until{' '}
                    <strong className="text-slate-800">{cancelTarget.expiryDate || cancelTarget.renewalDate}</strong>.
                    Access stops automatically after expiry.
                  </p>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                  cancelMode === 'immediate'
                    ? 'bg-rose-50/70 border-rose-400 ring-2 ring-rose-100'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="cancel-mode"
                  checked={cancelMode === 'immediate'}
                  onChange={() => setCancelMode('immediate')}
                  className="mt-0.5 text-rose-600 focus:ring-rose-500"
                />
                <div>
                  <p className="font-bold text-slate-900">Cancel immediately</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Marks subscription as Cancelled right away and stops Owner Dashboard access immediately.
                  </p>
                </div>
              </label>
            </div>

            <Textarea
              label="Cancellation Reason (Optional)"
              rows={3}
              value={cancelReason}
              onChange={e => setCancelReason(e.target.value)}
              placeholder="e.g. Business requested closure, switching plan, or non-renewal"
            />
          </div>
        )}
      </Modal>

      {/* Upgrade / Downgrade Plan Modal */}
      <Modal
        isOpen={!!upgradeTarget}
        onClose={() => {
          setUpgradeTarget(null);
          setConfirmPlanChange(false);
        }}
        title="Upgrade / Downgrade Plan"
        subtitle={upgradeTarget ? `Modify subscription plan for ${upgradeTarget.tenantName}` : undefined}
        footer={
          confirmPlanChange ? (
            <>
              <Button variant="secondary" onClick={() => setConfirmPlanChange(false)}>
                Back
              </Button>
              <Button onClick={handleApplyPlanChange}>Confirm Plan Change</Button>
            </>
          ) : (
            <>
              <Button
                variant="secondary"
                onClick={() => {
                  setUpgradeTarget(null);
                  setConfirmPlanChange(false);
                }}
              >
                Cancel
              </Button>
              <Button
                disabled={!upgradePreview}
                onClick={() => setConfirmPlanChange(true)}
              >
                Review &amp; Confirm
              </Button>
            </>
          )
        }
      >
        <div className="space-y-4 text-xs">
          <Select
            label="Target Plan"
            value={nextPlanId}
            disabled={confirmPlanChange}
            onChange={e => {
              setNextPlanId(e.target.value);
              setConfirmPlanChange(false);
            }}
            options={availablePlans.map(p => {
              const duration = p.durationLabel || `${p.durationMonths || 1} Month`;
              const price = typeof p.price === 'number' ? p.price : p.priceMonthly;
              return {
                label: `${p.name} – ${duration} – ₹${price.toLocaleString('en-IN')}`,
                value: p.id,
              };
            })}
          />

          {upgradePreview && (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-2 gap-3">
              <div>
                <p className="text-slate-400 font-medium">Target Plan</p>
                <p className="font-bold text-slate-900 mt-0.5">{upgradePreview.plan.name}</p>
              </div>
              <div>
                <p className="text-slate-400 font-medium">Subscription Duration</p>
                <p className="font-bold text-slate-900 mt-0.5">{upgradePreview.durationLabel}</p>
              </div>
              <div>
                <p className="text-slate-400 font-medium">Plan Price</p>
                <p className="font-bold text-slate-900 mt-0.5">
                  ₹{upgradePreview.price.toLocaleString('en-IN')}
                </p>
              </div>
              <div>
                <p className="text-slate-400 font-medium">New Expiry Date</p>
                <p className="font-bold font-mono text-slate-900 mt-0.5">
                  {upgradePreview.newExpiryDate}
                </p>
              </div>
              <div className="col-span-2 pt-2.5 border-t border-slate-200 flex items-center justify-between">
                <span className="font-semibold text-slate-600">Applicable Payment Amount</span>
                <span className="text-sm font-bold text-primary-700">
                  ₹{upgradePreview.payableAmount.toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          )}

          {confirmPlanChange && upgradeTarget && upgradePreview && (
            <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Confirm changing <strong>{upgradeTarget.tenantName}</strong> from{' '}
                <strong>{upgradeTarget.planName}</strong> to{' '}
                <strong>
                  {upgradePreview.plan.name} ({upgradePreview.durationLabel})
                </strong>{' '}
                for <strong>₹{upgradePreview.payableAmount.toLocaleString('en-IN')}</strong>. New expiry date:{' '}
                <strong className="font-mono">{upgradePreview.newExpiryDate}</strong>.
              </p>
            </div>
          )}
        </div>
      </Modal>
      {/* Extend Trial Modal */}
      <Modal
        isOpen={!!extendTarget}
        onClose={() => setExtendTarget(null)}
        title="Extend Free Trial"
        subtitle={extendTarget ? `Add extra trial days for ${extendTarget.tenantName}` : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={() => setExtendTarget(null)}>Cancel</Button>
            <Button
              onClick={() => {
                if (!extendTarget) return;
                const days = Math.max(1, Number(extendDays) || 7);
                const baseIso = (trialExtensions[extendTarget.id] || extendTarget.expiryDate || extendTarget.renewalDate || new Date().toISOString().slice(0, 10)).slice(0, 10);
                const dt = new Date(`${baseIso}T00:00:00`);
                dt.setDate(dt.getDate() + days);
                const nextIso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
                const nextMap = { ...trialExtensions, [extendTarget.id]: nextIso };
                setTrialExtensions(nextMap);
                localStorage.setItem('billflow_trial_extensions', JSON.stringify(nextMap));
                showToast(`Extended trial for ${extendTarget.tenantName} by ${days} days (until ${nextIso})`, 'success');
                setExtendTarget(null);
              }}
            >
              Confirm Extension
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <p className="text-slate-600">
            Select how many additional days to grant to this business&apos;s free trial.
          </p>
          <input
            type="number"
            min={1}
            max={90}
            value={extendDays}
            onChange={e => setExtendDays(e.target.value)}
            className="input-base text-sm font-mono"
          />
        </div>
      </Modal>
    </div>
  );
};

export default AdminSubscriptionsPage;
