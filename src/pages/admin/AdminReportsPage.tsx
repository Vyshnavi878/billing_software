import React, { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, LineChart, Line,
  PieChart, Pie, Cell, XAxis, YAxis, Tooltip, CartesianGrid, Legend,
} from 'recharts';
import {
  IndianRupee, TrendingUp, Percent, Users, Building2, CheckCircle2,
  Clock, AlertTriangle, AlertCircle, XCircle, Layers, CreditCard, Calendar,
} from 'lucide-react';
import {
  PageHeader, StatCard, StatusBadge, ExportButton, DataTable, Pagination,
  SearchInput, EmptyState, Button, type Column,
} from '../../components/ui';
import type { ExportOptions } from '../../utils/exportUtils';
import { formatBusinessId } from '../../utils/businessId';
import { formatTransactionId } from '../../utils/transactionId';
import { formatIsoDate } from '../../data/subscriptionPlanCatalog';
import { useApp } from '../../context/AppContext';
import { mockRevenueChartData, mockRegistrationsChartData } from '../../data/multiTenantData';
import { mockPaymentOutcomeTrend, mockTrialVsPaidTrend } from '../../data/adminDashboardData';
import type { AdminSubscriptionPayment, Tenant, TenantSubscription } from '../../types';

type ReportTab =
  | 'revenue'
  | 'registrations'
  | 'subscriptions'
  | 'trial_conversions'
  | 'expired'
  | 'failed_payments'
  | 'plan_revenue'
  | 'cancellations';

type DateRangeKey = '3m' | '6m' | '12m' | 'custom';

const REPORT_TABS: { id: ReportTab; label: string }[] = [
  { id: 'revenue', label: 'Revenue' },
  { id: 'registrations', label: 'Business Registrations' },
  { id: 'subscriptions', label: 'Subscription Performance' },
  { id: 'trial_conversions', label: 'Trial Conversions' },
  { id: 'expired', label: 'Expired Subscriptions' },
  { id: 'failed_payments', label: 'Failed Payments' },
  { id: 'plan_revenue', label: 'Plan-wise Revenue' },
  { id: 'cancellations', label: 'Cancellations' },
];

const PLAN_COLORS = ['#6366f1', '#4f46e5', '#9333ea', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#14b8a6'];
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

const formatINR = (amount: number) => `₹${Math.round(amount).toLocaleString('en-IN')}`;

const formatPaymentMethod = (method: AdminSubscriptionPayment['method']): string => {
  switch (method) {
    case 'upi':
      return 'UPI';
    case 'card':
      return 'Card';
    case 'net_banking':
      return 'Net Banking';
    case 'wire':
      return 'Wire Transfer';
    default:
      return String(method).replace(/_/g, ' ').toUpperCase();
  }
};

const getPresetBounds = (preset: '3m' | '6m' | '12m') => {
  const end = new Date();
  const start = new Date(end);
  if (preset === '3m') start.setMonth(end.getMonth() - 3);
  else if (preset === '6m') start.setMonth(end.getMonth() - 6);
  else start.setFullYear(end.getFullYear() - 1);
  return { start: formatIsoDate(start), end: formatIsoDate(end) };
};

const isInDateWindow = (dateStr: string | undefined, start: string, end: string): boolean => {
  if (!dateStr) return true;
  const iso = dateStr.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return true;
  if (start && iso < start) return false;
  if (end && iso > end) return false;
  return true;
};

const paginate = <T,>(items: T[], page: number, pageSize: number) => {
  const totalRecords = items.length;
  const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    page: safePage,
    pageSize,
    totalRecords,
    totalPages,
  };
};

const deriveSubStatus = (
  sub: TenantSubscription,
  tenant: Tenant | undefined,
  todayIso: string
): 'active' | 'trial' | 'expired' | 'cancelled' => {
  const expiry = (sub.expiryDate || sub.renewalDate || '').slice(0, 10);
  if (sub.status === 'cancelled' || sub.cancellationMode === 'immediate') return 'cancelled';
  if (sub.cancellationMode === 'period_end' && expiry && expiry < todayIso) return 'cancelled';
  if (sub.status === 'expired' || sub.status === 'past_due' || sub.status === 'suspended') {
    return 'expired';
  }
  if (tenant?.paymentStatus === 'failed' || tenant?.paymentStatus === 'overdue') return 'expired';
  if (expiry && expiry < todayIso) return 'expired';
  if (sub.status === 'trial') return 'trial';
  return 'active';
};

export const AdminReportsPage: React.FC = () => {
  const { tenants, tenantSubscriptions, subscriptionPlans, adminSubscriptionPayments } = useApp();
  const todayIso = useMemo(() => formatIsoDate(new Date()), []);
  const tenantById = useMemo(() => new Map(tenants.map(t => [t.id, t])), [tenants]);
  const planById = useMemo(
    () => new Map(subscriptionPlans.map(p => [p.id, p])),
    [subscriptionPlans]
  );

  // Always resolve the latest plan from Plans & Pricing using permanent planId;
  // map legacy plan references dynamically to configured plans (never hardcode names).
  const resolvePlanObject = (planId?: string) => {
    if (!planId) return undefined;
    const direct = planById.get(planId);
    if (direct) return direct;
    const norm = planId.trim().toLowerCase();
    if (norm === 'plan-starter' || norm === 'starter') return subscriptionPlans[0];
    if (norm === 'plan-growth' || norm === 'growth') return subscriptionPlans[1];
    if (norm === 'plan-enterprise' || norm === 'enterprise') return subscriptionPlans[2];
    return undefined;
  };

  const resolvePlanName = (planId?: string, fallbackName?: string) => {
    const live = resolvePlanObject(planId);
    if (live) return live.name;
    if (fallbackName) {
      if (/\bstarter\b/i.test(fallbackName) && subscriptionPlans[0]) return subscriptionPlans[0].name;
      if (/\bgrowth\b/i.test(fallbackName) && subscriptionPlans[1]) return subscriptionPlans[1].name;
      if (/\benterprise\b/i.test(fallbackName) && subscriptionPlans[2]) return subscriptionPlans[2].name;
      return fallbackName;
    }
    return 'Unknown Plan';
  };

  const resolvePlanDuration = (planId?: string, durationLabel?: string, durationMonths?: number, interval?: string) => {
    const live = resolvePlanObject(planId);
    if (live?.durationLabel) return live.durationLabel;
    if (durationLabel) return durationLabel;
    if (durationMonths) return `${durationMonths} Month${durationMonths > 1 ? 's' : ''}`;
    if (interval === 'yearly') return 'Yearly (Historical)';
    if (interval === 'monthly') return 'Monthly (Historical)';
    return '—';
  };

  const currentMonth = useMemo(() => todayIso.slice(0, 7), [todayIso]);

  const [activeReport, setActiveReport] = useState<ReportTab>('revenue');
  const [range, setRange] = useState<DateRangeKey>('12m');
  const initialBounds = useMemo(() => getPresetBounds('12m'), []);
  const [startDate, setStartDate] = useState(initialBounds.start);
  const [endDate, setEndDate] = useState(initialBounds.end);
  const [draftStart, setDraftStart] = useState(initialBounds.start);
  const [draftEnd, setDraftEnd] = useState(initialBounds.end);
  const [dateError, setDateError] = useState('');

  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Reset search & pagination when switching report tabs or changing date range
  useEffect(() => {
    setCurrentPage(1);
  }, [activeReport, search, startDate, endDate, pageSize]);

  useEffect(() => {
    setSearch('');
  }, [activeReport]);

  const handleSelectRange = (next: DateRangeKey) => {
    setRange(next);
    setDateError('');
    if (next !== 'custom') {
      const bounds = getPresetBounds(next);
      setStartDate(bounds.start);
      setEndDate(bounds.end);
      setDraftStart(bounds.start);
      setDraftEnd(bounds.end);
    }
  };

  const handleApplyCustomDates = () => {
    if (!draftStart || !draftEnd) {
      setDateError('Select both From and To dates.');
      return;
    }
    if (draftEnd < draftStart) {
      setDateError('To Date cannot be earlier than From Date.');
      return;
    }
    setDateError('');
    setStartDate(draftStart);
    setEndDate(draftEnd);
  };

  const monthsCount = useMemo(() => {
    if (range === '3m') return 3;
    if (range === '6m') return 6;
    if (range === '12m') return 12;
    const diffDays = Math.max(
      1,
      Math.round((new Date(endDate).getTime() - new Date(startDate).getTime()) / 86400000) + 1
    );
    return Math.min(12, Math.max(2, Math.ceil(diffDays / 30)));
  }, [range, startDate, endDate]);

  const rangeLabel =
    range === '3m'
      ? 'Last 3 Months'
      : range === '6m'
      ? 'Last 6 Months'
      : range === '12m'
      ? 'Last 12 Months'
      : `${startDate} to ${endDate}`;

  // Trend series
  const revTrend = useMemo(() => mockRevenueChartData.slice(-monthsCount), [monthsCount]);
  const regTrend = useMemo(() => mockRegistrationsChartData.slice(-monthsCount), [monthsCount]);
  const payTrend = useMemo(() => mockPaymentOutcomeTrend.slice(-monthsCount), [monthsCount]);
  const tvpTrend = useMemo(() => mockTrialVsPaidTrend.slice(-monthsCount), [monthsCount]);

  // Derived subscription records with effective status (NO Grace Period)
  // and latest plan names resolved dynamically by permanent planId.
  const enrichedSubscriptions = useMemo(
    () =>
      tenantSubscriptions.map(sub => {
        const tenant = tenantById.get(sub.tenantId);
        return {
          ...sub,
          businessId: formatBusinessId(sub.tenantId),
          planName: resolvePlanName(sub.planId, sub.planName),
          durationDisplay: resolvePlanDuration(sub.planId, sub.durationLabel, sub.durationMonths, sub.interval),
          effectiveStatus: deriveSubStatus(sub, tenant, todayIso),
        };
      }),
    [tenantSubscriptions, tenantById, planById, todayIso]
  );

  // Filtered datasets for each tab
  const q = search.trim().toLowerCase();

  // 1. Business Registrations
  const regRows = useMemo(() => {
    return tenants
      .filter(t => isInDateWindow(t.createdAt, startDate, endDate))
      .filter(
        t =>
          !q ||
          formatBusinessId(t.id).toLowerCase().includes(q) ||
          t.name.toLowerCase().includes(q) ||
          t.ownerName.toLowerCase().includes(q) ||
          resolvePlanName(t.plan, undefined).toLowerCase().includes(q) ||
          t.status.toLowerCase().includes(q)
      );
  }, [tenants, startDate, endDate, q, subscriptionPlans, planById]);

  const regAllInPeriod = useMemo(
    () => tenants.filter(t => isInDateWindow(t.createdAt, startDate, endDate)),
    [tenants, startDate, endDate]
  );

  const registeredThisMonth = useMemo(
    () => tenants.filter(t => (t.createdAt || '').slice(0, 7) === currentMonth).length,
    [tenants, currentMonth]
  );

  // 2. Subscription Performance
  const subRows = useMemo(() => {
    return enrichedSubscriptions
      .filter(s => isInDateWindow(s.startDate, startDate, endDate))
      .filter(
        s =>
          !q ||
          s.businessId.toLowerCase().includes(q) ||
          s.tenantName.toLowerCase().includes(q) ||
          s.planName.toLowerCase().includes(q) ||
          s.effectiveStatus.toLowerCase().includes(q)
      );
  }, [enrichedSubscriptions, startDate, endDate, q]);

  const activeMrr = useMemo(() => {
    return enrichedSubscriptions
      .filter(s => s.effectiveStatus === 'active' && s.planId !== 'plan-trial')
      .reduce((sum, s) => {
        const months = s.durationMonths || (s.interval === 'yearly' ? 12 : 1);
        return sum + (months > 0 ? s.amount / months : s.amount);
      }, 0);
  }, [enrichedSubscriptions]);

  const subscriptionDistributionChart = useMemo(() => {
    const counts = new Map<string, { name: string; value: number }>();
    subscriptionPlans.forEach(p => counts.set(p.id, { name: p.name, value: 0 }));
    enrichedSubscriptions
      .filter(s => s.effectiveStatus === 'active' && s.planId !== 'plan-trial')
      .forEach(s => {
        const live = resolvePlanObject(s.planId);
        const key = live?.id || s.planId || s.planName;
        const name = live?.name || s.planName;
        if (!counts.has(key)) counts.set(key, { name, value: 0 });
        counts.get(key)!.value += 1;
      });
    return Array.from(counts.values())
      .filter(e => e.value > 0)
      .map((e, idx) => ({ ...e, color: PLAN_COLORS[idx % PLAN_COLORS.length] }));
  }, [subscriptionPlans, enrichedSubscriptions, planById]);

  const subscriptionStatusChart = useMemo(() => {
    const statuses: { key: 'active' | 'trial' | 'expired' | 'cancelled'; label: string; color: string }[] = [
      { key: 'active', label: 'Active', color: '#10b981' },
      { key: 'trial', label: 'Trial', color: '#f59e0b' },
      { key: 'expired', label: 'Expired', color: '#f43f5e' },
      { key: 'cancelled', label: 'Cancelled', color: '#64748b' },
    ];
    return statuses.map(st => ({
      status: st.label,
      count: enrichedSubscriptions.filter(s => s.effectiveStatus === st.key).length,
      color: st.color,
    }));
  }, [enrichedSubscriptions]);

  // 3. Trial Conversions
  const trialConversionRows = useMemo(() => {
    return tenants
      .filter(t => t.trialStartDate || t.status === 'trial')
      .filter(t => isInDateWindow(t.trialStartDate || t.createdAt, startDate, endDate))
      .map(t => {
        const sub = enrichedSubscriptions.find(s => s.tenantId === t.id);
        const converted = t.status === 'active' && sub?.effectiveStatus === 'active';
        return {
          id: t.id,
          businessName: t.name,
          trialStartDate: t.trialStartDate || t.createdAt,
          trialEndDate: t.trialExpiryDate || t.renewalDate,
          conversionDate: converted ? sub?.startDate || '—' : '—',
          convertedPlan: converted ? sub?.planName || '—' : '—',
          conversionStatus: converted
            ? 'Converted'
            : t.status === 'trial'
            ? 'In Trial'
            : 'Not Converted',
        };
      })
      .filter(
        r =>
          !q ||
          r.businessName.toLowerCase().includes(q) ||
          r.convertedPlan.toLowerCase().includes(q) ||
          r.conversionStatus.toLowerCase().includes(q)
      );
  }, [tenants, enrichedSubscriptions, startDate, endDate, q]);

  const trialCohortChart = useMemo(
    () =>
      tvpTrend.map(row => ({
        month: row.month,
        trialBusinesses: row.trial + Math.round(row.paid * 0.15),
        convertedPaid: Math.round(row.paid * 0.15),
      })),
    [tvpTrend]
  );

  const trialExpiryTrendChart = useMemo(() => {
    const map = new Map<string, number>();
    trialConversionRows.forEach(r => {
      const m = (r.trialEndDate || '').slice(0, 7) || 'Unknown';
      map.set(m, (map.get(m) || 0) + 1);
    });
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, expiring]) => ({ month, expiring }));
  }, [trialConversionRows]);

  // 4. Expired Subscriptions (NO Grace Period)
  const expiredRows = useMemo(() => {
    return enrichedSubscriptions
      .filter(s => s.effectiveStatus === 'expired')
      .filter(s => isInDateWindow(s.expiryDate || s.renewalDate, startDate, endDate))
      .filter(
        s =>
          !q ||
          s.businessId.toLowerCase().includes(q) ||
          s.tenantName.toLowerCase().includes(q) ||
          s.planName.toLowerCase().includes(q)
      );
  }, [enrichedSubscriptions, startDate, endDate, q]);

  const expiryTrendChart = useMemo(() => {
    const map = new Map<string, number>();
    expiredRows.forEach(s => {
      const m = (s.expiryDate || s.renewalDate || '').slice(0, 7) || 'Unknown';
      map.set(m, (map.get(m) || 0) + 1);
    });
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, count]) => ({ month, expired: count }));
  }, [expiredRows]);

  // 5. Failed Payments
  const failedPaymentRows = useMemo(() => {
    return adminSubscriptionPayments
      .filter(p => p.status === 'failed')
      .filter(p => isInDateWindow(p.date, startDate, endDate))
      .filter(
        p =>
          !q ||
          formatTransactionId(p.id).toLowerCase().includes(q) ||
          p.tenantName.toLowerCase().includes(q) ||
          (p.failureReason || '').toLowerCase().includes(q)
      );
  }, [adminSubscriptionPayments, startDate, endDate, q]);

  // 6. Plan-wise Revenue (100% dynamic from subscriptionPlans keyed by permanent planId;
  // preserves historical revenue for deactivated, archived, or legacy plan IDs)
  const planRevenueRows = useMemo(() => {
    interface PlanBucket {
      id: string;
      planName: string;
      duration: string;
      status: string;
      revenue: number;
      businesses: Set<string>;
    }

    const stats = new Map<string, PlanBucket>();

    // Seed every configured plan from Plans & Pricing so newly created & renamed plans appear automatically.
    subscriptionPlans.forEach(plan => {
      stats.set(plan.id, {
        id: plan.id,
        planName: plan.name,
        duration: plan.durationLabel || '—',
        status: plan.status || 'active',
        revenue: 0,
        businesses: new Set(),
      });
    });

    // Aggregate actual historical successful payment amounts by resolved planId.
    adminSubscriptionPayments
      .filter(p => p.status === 'succeeded' && isInDateWindow(p.date, startDate, endDate))
      .forEach(p => {
        if (p.planId === 'plan-trial') return;
        const livePlan = resolvePlanObject(p.planId);
        const bucketId = livePlan?.id || p.planId || `legacy:${resolvePlanName(p.planId, p.planName)}`;
        if (!stats.has(bucketId)) {
          stats.set(bucketId, {
            id: bucketId,
            planName: resolvePlanName(p.planId, p.planName),
            duration: resolvePlanDuration(p.planId, undefined, undefined, p.billingCycle),
            status: livePlan?.status || 'archived',
            revenue: 0,
            businesses: new Set(),
          });
        }
        const entry = stats.get(bucketId)!;
        entry.revenue += p.amount;
        entry.businesses.add(p.tenantId);
      });

    // Count active subscriptions linked to each resolved planId (without double-counting revenue).
    enrichedSubscriptions
      .filter(s => s.effectiveStatus === 'active' && s.planId !== 'plan-trial')
      .forEach(s => {
        const livePlan = resolvePlanObject(s.planId);
        const bucketId = livePlan?.id || s.planId || `legacy:${s.planName}`;
        if (!stats.has(bucketId)) {
          stats.set(bucketId, {
            id: bucketId,
            planName: resolvePlanName(s.planId, s.planName),
            duration: livePlan?.durationLabel || s.durationDisplay,
            status: livePlan?.status || 'archived',
            revenue: 0,
            businesses: new Set(),
          });
        }
        const entry = stats.get(bucketId)!;
        if (!entry.businesses.has(s.tenantId)) {
          entry.businesses.add(s.tenantId);
          if (entry.revenue === 0 && s.amount > 0) {
            entry.revenue += s.amount;
          }
        }
      });

    const buckets = Array.from(stats.values());
    const totalPlanRev = buckets.reduce((sum, e) => sum + e.revenue, 0);

    return buckets
      .map((entry, idx) => ({
        id: entry.id,
        planName: entry.planName,
        duration: entry.duration,
        status: entry.status,
        businesses: entry.businesses.size,
        revenue: entry.revenue,
        sharePercent: totalPlanRev > 0 ? Math.round((entry.revenue / totalPlanRev) * 1000) / 10 : 0,
        color: PLAN_COLORS[idx % PLAN_COLORS.length],
      }))
      .filter(
        r =>
          !q ||
          r.planName.toLowerCase().includes(q) ||
          r.duration.toLowerCase().includes(q)
      );
  }, [subscriptionPlans, planById, adminSubscriptionPayments, enrichedSubscriptions, startDate, endDate, q]);

  const planMonthlyRevenueTrend = useMemo(() => {
    const monthMap = new Map<string, Record<string, any>>();
    adminSubscriptionPayments
      .filter(p => p.status === 'succeeded' && p.planId !== 'plan-trial' && isInDateWindow(p.date, startDate, endDate))
      .forEach(p => {
        const month = (p.date || '').slice(0, 7) || 'Unknown';
        const pName = resolvePlanName(p.planId, p.planName);
        if (!monthMap.has(month)) monthMap.set(month, { month });
        const row = monthMap.get(month)!;
        row[pName] = (row[pName] || 0) + p.amount;
      });
    return Array.from(monthMap.values()).sort((a, b) => String(a.month).localeCompare(String(b.month)));
  }, [adminSubscriptionPayments, startDate, endDate, subscriptionPlans, planById]);

  // 7. Cancellations
  const cancellationRows = useMemo(() => {
    return enrichedSubscriptions
      .filter(s => s.effectiveStatus === 'cancelled' || s.cancellationMode === 'period_end')
      .filter(s => isInDateWindow(s.cancelledAt || s.expiryDate || s.renewalDate, startDate, endDate))
      .filter(
        s =>
          !q ||
          s.businessId.toLowerCase().includes(q) ||
          s.tenantName.toLowerCase().includes(q) ||
          s.planName.toLowerCase().includes(q) ||
          (s.cancellationReason || '').toLowerCase().includes(q)
      );
  }, [enrichedSubscriptions, startDate, endDate, q]);

  const cancellationTrendChart = useMemo(() => {
    const map = new Map<string, number>();
    cancellationRows.forEach(s => {
      const m = (s.cancelledAt || s.expiryDate || '').slice(0, 7) || 'Unknown';
      map.set(m, (map.get(m) || 0) + 1);
    });
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, count]) => ({ month, cancelled: count }));
  }, [cancellationRows]);

  const cancellationReasonsChart = useMemo(() => {
    const map = new Map<string, number>();
    cancellationRows.forEach(s => {
      const reason = s.cancellationReason?.trim() || 'Not specified';
      map.set(reason, (map.get(reason) || 0) + 1);
    });
    return Array.from(map.entries()).map(([reason, count]) => ({ reason, count }));
  }, [cancellationRows]);

  // 8. Revenue (resolve latest plan names dynamically by permanent planId)
  const revenuePayments = useMemo(() => {
    return adminSubscriptionPayments
      .filter(p => isInDateWindow(p.date, startDate, endDate))
      .map(p => ({
        ...p,
        planName: resolvePlanName(p.planId, p.planName),
      }))
      .filter(
        p =>
          !q ||
          formatTransactionId(p.id).toLowerCase().includes(q) ||
          p.tenantName.toLowerCase().includes(q) ||
          p.planName.toLowerCase().includes(q) ||
          p.method.toLowerCase().includes(q)
      );
  }, [adminSubscriptionPayments, planById, startDate, endDate, q]);

  const revenueByMethodChart = useMemo(() => {
    const map = new Map<string, number>();
    revenuePayments
      .filter(p => p.status === 'succeeded')
      .forEach(p => {
        const label = formatPaymentMethod(p.method);
        map.set(label, (map.get(label) || 0) + p.amount);
      });
    return Array.from(map.entries()).map(([method, amount]) => ({ method, amount }));
  }, [revenuePayments]);

  const revenueTotal = useMemo(
    () => revTrend.reduce((sum, r) => sum + r.revenue, 0),
    [revTrend]
  );
  const newMrrTotal = useMemo(
    () => revTrend.reduce((sum, r) => sum + r.newMrr, 0),
    [revTrend]
  );
  const activePaidBizCount = useMemo(
    () => enrichedSubscriptions.filter(s => s.effectiveStatus === 'active').length,
    [enrichedSubscriptions]
  );
  const avgRevenuePerBiz =
    activePaidBizCount > 0 ? Math.round(revenueTotal / activePaidBizCount) : 0;
  const revenueGrowthPct =
    revTrend.length >= 2 && revTrend[0].revenue > 0
      ? Math.round(((revTrend[revTrend.length - 1].revenue - revTrend[0].revenue) / revTrend[0].revenue) * 1000) / 10
      : 0;

  // Export configuration per active tab (always exports full filtered dataset!)
  const getReportExportOptions = (): ExportOptions<any> => {
    const reportLabel = REPORT_TABS.find(t => t.id === activeReport)?.label || 'Report';
    const filters = [
      { label: 'Report', value: reportLabel },
      { label: 'Date Range', value: rangeLabel },
      ...(search.trim() ? [{ label: 'Search', value: search.trim() }] : []),
    ];

    switch (activeReport) {
      case 'registrations':
        return {
          title: 'Business Registrations Report',
          fileBaseName: 'report-business-registrations',
          sheetName: 'Registrations',
          filters,
          rows: regRows,
          columns: [
            { header: 'Business ID', accessor: t => formatBusinessId(t.id), width: 14 },
            { header: 'Business Name', accessor: t => t.name, width: 24 },
            { header: 'Owner Name', accessor: t => t.ownerName, width: 20 },
            { header: 'Registration Date', accessor: t => t.createdAt, type: 'date', width: 16 },
            { header: 'Subscription Plan', accessor: t => resolvePlanName(t.plan, undefined), width: 18 },
            { header: 'Business Status', accessor: t => t.status, type: 'status', width: 14 },
          ],
        };
      case 'subscriptions':
        return {
          title: 'Subscription Performance Report',
          fileBaseName: 'report-subscription-performance',
          sheetName: 'Subscriptions',
          filters,
          rows: subRows,
          columns: [
            { header: 'Business Name', accessor: s => s.tenantName, width: 24 },
            { header: 'Business ID', accessor: s => s.businessId, width: 14 },
            { header: 'Subscription Plan', accessor: s => s.planName, width: 24 },
            { header: 'Duration', accessor: s => s.durationDisplay, width: 14 },
            { header: 'Start Date', accessor: s => s.startDate, type: 'date', width: 14 },
            { header: 'Expiry Date', accessor: s => s.expiryDate || s.renewalDate, type: 'date', width: 14 },
            { header: 'Subscription Status', accessor: s => s.effectiveStatus, type: 'status', width: 16 },
          ],
        };
      case 'trial_conversions':
        return {
          title: 'Trial Conversions Report',
          fileBaseName: 'report-trial-conversions',
          sheetName: 'Trial Conversions',
          filters,
          rows: trialConversionRows,
          columns: [
            { header: 'Business Name', accessor: r => r.businessName, width: 24 },
            { header: 'Trial Start Date', accessor: r => r.trialStartDate, type: 'date', width: 15 },
            { header: 'Trial End Date', accessor: r => r.trialEndDate, type: 'date', width: 15 },
            { header: 'Conversion Date', accessor: r => r.conversionDate, type: 'date', width: 15 },
            { header: 'Converted Plan', accessor: r => r.convertedPlan, width: 22 },
            { header: 'Conversion Status', accessor: r => r.conversionStatus, width: 16 },
          ],
        };
      case 'expired':
        return {
          title: 'Expired Subscriptions Report',
          fileBaseName: 'report-expired-subscriptions',
          sheetName: 'Expired',
          filters,
          rows: expiredRows,
          columns: [
            { header: 'Business Name', accessor: s => s.tenantName, width: 24 },
            { header: 'Business ID', accessor: s => s.businessId, width: 14 },
            { header: 'Subscription Plan', accessor: s => s.planName, width: 24 },
            { header: 'Expiry Date', accessor: s => s.expiryDate || s.renewalDate, type: 'date', width: 14 },
            { header: 'Amount', accessor: s => s.amount, type: 'currency', width: 15 },
            { header: 'Status', accessor: s => s.effectiveStatus, type: 'status', width: 14 },
          ],
        };
      case 'failed_payments':
        return {
          title: 'Failed Payments Report',
          fileBaseName: 'report-failed-payments',
          sheetName: 'Failed Payments',
          filters,
          rows: failedPaymentRows,
          columns: [
            { header: 'Transaction ID', accessor: p => formatTransactionId(p.id), width: 15 },
            { header: 'Business Name', accessor: p => p.tenantName, width: 24 },
            { header: 'Failure Reason', accessor: p => p.failureReason || 'Declined by issuer', width: 32 },
            { header: 'Amount', accessor: p => p.amount, type: 'currency', width: 15 },
            { header: 'Payment Date', accessor: p => p.date, type: 'date', width: 14 },
            { header: 'Payment Status', accessor: p => p.status, type: 'status', width: 14 },
          ],
        };
      case 'plan_revenue':
        return {
          title: 'Plan-wise Revenue Report',
          fileBaseName: 'report-plan-wise-revenue',
          sheetName: 'Plan Revenue',
          filters,
          rows: planRevenueRows,
          columns: [
            { header: 'Plan Name', accessor: r => r.planName, width: 18 },
            { header: 'Subscription Duration', accessor: r => r.duration, width: 18 },
            { header: 'Number of Businesses', accessor: r => r.businesses, type: 'number', width: 18 },
            { header: 'Total Revenue', accessor: r => r.revenue, type: 'currency', width: 18 },
            { header: 'Revenue Percentage', accessor: r => `${r.sharePercent}%`, width: 16 },
          ],
        };
      case 'cancellations':
        return {
          title: 'Cancellations Report',
          fileBaseName: 'report-cancellations',
          sheetName: 'Cancellations',
          filters,
          rows: cancellationRows,
          columns: [
            { header: 'Business Name', accessor: s => s.tenantName, width: 24 },
            { header: 'Business ID', accessor: s => s.businessId, width: 14 },
            { header: 'Subscription Plan', accessor: s => s.planName, width: 24 },
            { header: 'Cancellation Date', accessor: s => s.cancelledAt || '—', type: 'date', width: 16 },
            { header: 'Cancellation Reason', accessor: s => s.cancellationReason || 'Not specified', width: 28 },
            { header: 'Subscription Status', accessor: s => s.effectiveStatus, type: 'status', width: 16 },
          ],
        };
      case 'revenue':
      default:
        return {
          title: 'Revenue Report',
          fileBaseName: 'report-revenue',
          sheetName: 'Revenue',
          orientation: 'landscape',
          filters,
          rows: revenuePayments,
          columns: [
            { header: 'Transaction ID', accessor: p => formatTransactionId(p.id), width: 15 },
            { header: 'Business Name', accessor: p => p.tenantName, width: 24 },
            { header: 'Subscription Plan', accessor: p => p.planName, width: 22 },
            { header: 'Payment Date', accessor: p => p.date, type: 'date', width: 14 },
            { header: 'Payment Method', accessor: p => formatPaymentMethod(p.method), width: 16 },
            { header: 'Amount', accessor: p => p.amount, type: 'currency', width: 15 },
            { header: 'Payment Status', accessor: p => p.status, type: 'status', width: 14 },
          ],
        };
    }
  };

  // Pagination helpers for the active tab
  const renderPaginatedTable = <T extends Record<string, any>>(
    allRows: T[],
    columns: Column<T>[],
    keyExtractor: (item: T) => string,
    itemLabel: string,
    emptyTitle: string,
    emptyDescription: string
  ) => {
    const paged = paginate(allRows, currentPage, pageSize);
    return (
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={`Search ${itemLabel}...`}
            className="w-full sm:w-72"
          />
          <span className="text-xs text-slate-500">
            {paged.totalRecords} {paged.totalRecords === 1 ? 'record' : 'records'}
          </span>
        </div>

        <DataTable
          data={paged.items}
          columns={columns}
          keyExtractor={keyExtractor}
          enablePagination={false}
          emptyTitle={emptyTitle}
          emptyDescription={emptyDescription}
        />

        {paged.totalRecords > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 shadow-sm">
            <Pagination
              currentPage={paged.page}
              totalItems={paged.totalRecords}
              pageSize={paged.pageSize}
              pageSizeOptions={PAGE_SIZE_OPTIONS}
              onPageChange={setCurrentPage}
              onPageSizeChange={size => {
                setPageSize(size);
                setCurrentPage(1);
              }}
              itemLabel={itemLabel}
            />
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics"
        subtitle="Comprehensive platform reports with independent metrics, date filters, and exports."
        breadcrumbs={[
          { label: 'Admin', to: '/admin/dashboard' },
          { label: 'Reports & Analytics' },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center bg-white border border-slate-200 rounded-xl p-1">
              {([
                { key: '3m', label: 'Last 3 Months' },
                { key: '6m', label: 'Last 6 Months' },
                { key: '12m', label: 'Last 12 Months' },
                { key: 'custom', label: 'Custom Date' },
              ] as { key: DateRangeKey; label: string }[]).map(opt => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => handleSelectRange(opt.key)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    range === opt.key ? 'bg-primary-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <ExportButton size="md" getExportOptions={getReportExportOptions} />
          </div>
        }
      />

      {range === 'custom' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="report-from-date" className="block text-[11px] font-semibold text-slate-600 mb-1">
              From Date
            </label>
            <input
              id="report-from-date"
              type="date"
              value={draftStart}
              onChange={e => {
                setDraftStart(e.target.value);
                setDateError('');
              }}
              className="input-base py-1.5 text-xs"
            />
          </div>
          <div>
            <label htmlFor="report-to-date" className="block text-[11px] font-semibold text-slate-600 mb-1">
              To Date
            </label>
            <input
              id="report-to-date"
              type="date"
              value={draftEnd}
              min={draftStart || undefined}
              onChange={e => {
                setDraftEnd(e.target.value);
                setDateError('');
              }}
              className="input-base py-1.5 text-xs"
            />
          </div>
          <Button size="sm" leftIcon={Calendar} onClick={handleApplyCustomDates}>
            Apply
          </Button>
          {dateError && <p className="text-xs font-medium text-rose-600">{dateError}</p>}
        </div>
      )}

      {/* 8 Report Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-thin border-b border-slate-200 pb-2">
        {REPORT_TABS.map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveReport(tab.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              activeReport === tab.id
                ? 'bg-primary-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 1. Business Registrations */}
      {activeReport === 'registrations' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <StatCard title="Total Registered Businesses" value={tenants.length} icon={Building2} iconColor="text-indigo-600" iconBg="bg-indigo-50 border-indigo-100" />
            <StatCard title="New Businesses" value={regAllInPeriod.length} subtitle={rangeLabel} icon={Users} iconColor="text-primary-600" iconBg="bg-primary-50 border-primary-100" />
            <StatCard title="Businesses Registered This Month" value={registeredThisMonth} subtitle={currentMonth} icon={Calendar} iconColor="text-violet-600" iconBg="bg-violet-50 border-violet-100" />
            <StatCard title="Active Businesses" value={tenants.filter(t => t.status === 'active').length} icon={CheckCircle2} iconColor="text-emerald-600" iconBg="bg-emerald-50 border-emerald-100" />
            <StatCard title="Trial Businesses" value={tenants.filter(t => t.status === 'trial').length} icon={Clock} iconColor="text-amber-600" iconBg="bg-amber-50 border-amber-100" />
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Business Registrations vs Churn</h3>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={regTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px', border: 'none' }} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="registrations" name="New Registrations" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="churn" name="Churned Businesses" fill="#fb7185" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {renderPaginatedTable(
            regRows,
            [
              { key: 'id', header: 'Business ID', sortable: true, render: t => <span className="font-mono font-bold text-slate-900">{formatBusinessId(t.id)}</span> },
              { key: 'name', header: 'Business Name', sortable: true, render: t => <span className="font-semibold text-slate-900">{t.name}</span> },
              { key: 'ownerName', header: 'Owner Name', sortable: true, render: t => t.ownerName },
              { key: 'createdAt', header: 'Registration Date', sortable: true, render: t => <span className="font-mono text-slate-500">{t.createdAt}</span> },
              { key: 'plan', header: 'Subscription Plan', render: t => <span className="font-medium text-slate-700">{resolvePlanName(t.plan, undefined)}</span> },
              { key: 'status', header: 'Business Status', sortable: true, render: t => <StatusBadge status={t.status} size="sm" /> },
            ],
            t => t.id,
            'businesses',
            'No businesses registered',
            'No business registrations match the selected date range and search.'
          )}
        </div>
      )}

      {/* 2. Subscription Performance */}
      {activeReport === 'subscriptions' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Total Subscriptions" value={enrichedSubscriptions.length} icon={Layers} iconColor="text-indigo-600" iconBg="bg-indigo-50 border-indigo-100" />
            <StatCard title="Active Subscriptions" value={enrichedSubscriptions.filter(s => s.effectiveStatus === 'active').length} icon={CheckCircle2} iconColor="text-emerald-600" iconBg="bg-emerald-50 border-emerald-100" />
            <StatCard title="Monthly Recurring Revenue" value={formatINR(activeMrr)} icon={IndianRupee} iconColor="text-primary-600" iconBg="bg-primary-50 border-primary-100" />
            <StatCard title="Expired Subscriptions" value={enrichedSubscriptions.filter(s => s.effectiveStatus === 'expired').length} icon={AlertTriangle} iconColor="text-rose-600" iconBg="bg-rose-50 border-rose-100" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {subscriptionPlans.map(plan => {
              const count = enrichedSubscriptions.filter(
                s => s.effectiveStatus === 'active' && resolvePlanObject(s.planId)?.id === plan.id
              ).length;
              return (
                <StatCard
                  key={plan.id}
                  title={`${plan.name} Subscribers`}
                  value={count}
                  subtitle={plan.durationLabel || undefined}
                  icon={Users}
                  iconColor="text-indigo-600"
                  iconBg="bg-indigo-50 border-indigo-100"
                />
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-slate-900">Subscription Distribution</h3>
              {subscriptionDistributionChart.length === 0 ? (
                <EmptyState title="No active subscriptions" description="No active paid subscriptions found for configured plans." />
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={subscriptionDistributionChart} cx="50%" cy="50%" innerRadius={52} outerRadius={80} dataKey="value" nameKey="name" paddingAngle={3}>
                        {subscriptionDistributionChart.map(entry => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px', border: 'none' }} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-slate-900">Subscription Status Breakdown</h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={subscriptionStatusChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px', border: 'none' }} />
                    <Bar dataKey="count" name="Subscriptions" radius={[6, 6, 0, 0]}>
                      {subscriptionStatusChart.map(entry => (
                        <Cell key={entry.status} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Subscription Performance (Paid vs Trial)</h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={tvpTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px', border: 'none' }} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="paid" name="Active Paid Accounts" stackId="a" fill="#4f46e5" />
                  <Bar dataKey="trial" name="Active Trials" stackId="a" fill="#f59e0b" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {renderPaginatedTable(
            subRows,
            [
              { key: 'tenantName', header: 'Business Name', sortable: true, render: s => <span className="font-bold text-slate-900">{s.tenantName}</span> },
              { key: 'businessId', header: 'Business ID', sortable: true, render: s => <span className="font-mono text-slate-600">{s.businessId}</span> },
              { key: 'planName', header: 'Subscription Plan', sortable: true, render: s => s.planName },
              { key: 'durationDisplay', header: 'Duration', render: s => s.durationDisplay },
              { key: 'startDate', header: 'Start Date', sortable: true, render: s => <span className="font-mono text-slate-500">{s.startDate}</span> },
              { key: 'expiryDate', header: 'Expiry Date', sortable: true, render: s => <span className="font-mono text-slate-700">{s.expiryDate || s.renewalDate}</span> },
              { key: 'effectiveStatus', header: 'Subscription Status', sortable: true, render: s => <StatusBadge status={s.effectiveStatus} size="sm" /> },
            ],
            s => s.id,
            'subscriptions',
            'No subscriptions found',
            'No subscription records match the selected date range and search.'
          )}
        </div>
      )}

      {/* 3. Trial Conversions */}
      {activeReport === 'trial_conversions' && (() => {
        const totalTrials = trialConversionRows.length;
        const convertedCount = trialConversionRows.filter(r => r.conversionStatus === 'Converted').length;
        const pendingTrials = trialConversionRows.filter(r => r.conversionStatus === 'In Trial').length;
        const convRate = totalTrials > 0 ? Math.round((convertedCount / totalTrials) * 1000) / 10 : 0;

        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard title="Total Trial Businesses" value={totalTrials} icon={Clock} iconColor="text-amber-600" iconBg="bg-amber-50 border-amber-100" />
              <StatCard title="Converted Trials" value={convertedCount} icon={CheckCircle2} iconColor="text-emerald-600" iconBg="bg-emerald-50 border-emerald-100" />
              <StatCard title="Conversion Rate" value={`${convRate}%`} icon={Percent} iconColor="text-blue-600" iconBg="bg-blue-50 border-blue-100" />
              <StatCard title="Pending Trials" value={pendingTrials} icon={Clock} iconColor="text-indigo-600" iconBg="bg-indigo-50 border-indigo-100" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-slate-900">Trial Conversion Cohort Trend</h3>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={trialCohortChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                      <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px', border: 'none' }} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Bar dataKey="trialBusinesses" name="Trial Businesses" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="convertedPaid" name="Converted Paid Businesses" fill="#10b981" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-slate-900">Trial Expiry Trend</h3>
                {trialExpiryTrendChart.length === 0 ? (
                  <EmptyState title="No expiring trials" description="No trial expiry dates fall within the selected date range." />
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={trialExpiryTrendChart}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                        <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px', border: 'none' }} />
                        <Line type="monotone" dataKey="expiring" name="Expiring Trials" stroke="#f59e0b" strokeWidth={2.5} dot={{ r: 4 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>

            {renderPaginatedTable(
              trialConversionRows,
              [
                { key: 'businessName', header: 'Business Name', sortable: true, render: r => <span className="font-bold text-slate-900">{r.businessName}</span> },
                { key: 'trialStartDate', header: 'Trial Start Date', sortable: true, render: r => <span className="font-mono text-slate-500">{r.trialStartDate}</span> },
                { key: 'trialEndDate', header: 'Trial End Date', sortable: true, render: r => <span className="font-mono text-slate-600">{r.trialEndDate}</span> },
                { key: 'conversionDate', header: 'Conversion Date', render: r => <span className="font-mono text-slate-500">{r.conversionDate}</span> },
                { key: 'convertedPlan', header: 'Converted Plan', render: r => r.convertedPlan },
                {
                  key: 'conversionStatus',
                  header: 'Conversion Status',
                  render: r => (
                    <StatusBadge
                      status={r.conversionStatus === 'Converted' ? 'active' : r.conversionStatus === 'In Trial' ? 'trial' : 'expired'}
                      label={r.conversionStatus}
                      size="sm"
                    />
                  ),
                },
              ],
              r => r.id,
              'trials',
              'No trial records found',
              'No trial conversion records match the selected date range and search.'
            )}
          </div>
        );
      })()}

      {/* 4. Expired Subscriptions */}
      {activeReport === 'expired' && (() => {
        const totalExpired = expiredRows.length;
        const expiredThisMonth = expiredRows.filter(
          s => (s.expiryDate || s.renewalDate || '').slice(0, 7) === currentMonth
        ).length;
        const suspendedCount = tenants.filter(t => t.status === 'suspended').length;

        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <StatCard title="Total Expired Subscriptions" value={totalExpired} icon={AlertTriangle} iconColor="text-rose-600" iconBg="bg-rose-50 border-rose-100" />
              <StatCard title="Expired This Month" value={expiredThisMonth} subtitle={currentMonth} icon={Calendar} iconColor="text-amber-600" iconBg="bg-amber-50 border-amber-100" />
              <StatCard title="Suspended Businesses" value={suspendedCount} icon={XCircle} iconColor="text-slate-600" iconBg="bg-slate-100 border-slate-200" />
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-slate-900">Monthly Subscription Expiry Trend</h3>
              {expiryTrendChart.length === 0 ? (
                <EmptyState title="No expirations in this period" description="No expired subscriptions match the selected date range." />
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={expiryTrendChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                      <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px', border: 'none' }} />
                      <Line type="monotone" dataKey="expired" name="Expired Subscriptions" stroke="#f43f5e" strokeWidth={2.5} dot={{ r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {renderPaginatedTable(
              expiredRows,
              [
                { key: 'tenantName', header: 'Business Name', sortable: true, render: s => <span className="font-bold text-slate-900">{s.tenantName}</span> },
                { key: 'businessId', header: 'Business ID', sortable: true, render: s => <span className="font-mono text-slate-600">{s.businessId}</span> },
                { key: 'planName', header: 'Subscription Plan', render: s => s.planName },
                { key: 'expiryDate', header: 'Expiry Date', sortable: true, render: s => <span className="font-mono text-slate-600">{s.expiryDate || s.renewalDate}</span> },
                { key: 'amount', header: 'Amount', align: 'right', sortable: true, render: s => <span className="font-bold">{formatINR(s.amount)}</span> },
                { key: 'effectiveStatus', header: 'Status', render: s => <StatusBadge status={s.effectiveStatus} size="sm" /> },
              ],
              s => s.id,
              'expired subscriptions',
              'No expired subscriptions',
              'No expired subscriptions found for the selected date range.'
            )}
          </div>
        );
      })()}

      {/* 5. Failed Payments */}
      {activeReport === 'failed_payments' && (() => {
        const failedAmount = failedPaymentRows.reduce((sum, p) => sum + p.amount, 0);
        const paymentsInWindow = adminSubscriptionPayments.filter(p => isInDateWindow(p.date, startDate, endDate));
        const failedRate =
          paymentsInWindow.length > 0
            ? Math.round((failedPaymentRows.length / paymentsInWindow.length) * 1000) / 10
            : 0;
        const pendingPaymentsCount = paymentsInWindow.filter(p => p.status === 'pending').length;

        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard title="Total Failed Payments" value={failedPaymentRows.length} icon={AlertCircle} iconColor="text-rose-600" iconBg="bg-rose-50 border-rose-100" />
              <StatCard title="Failed Payment Amount" value={formatINR(failedAmount)} icon={IndianRupee} iconColor="text-red-600" iconBg="bg-red-50 border-red-100" />
              <StatCard title="Failed Payment Rate" value={`${failedRate}%`} icon={Percent} iconColor="text-amber-600" iconBg="bg-amber-50 border-amber-100" />
              <StatCard title="Pending Payments" value={pendingPaymentsCount} icon={Clock} iconColor="text-indigo-600" iconBg="bg-indigo-50 border-indigo-100" />
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900 mb-3">Payment Success vs Failure</h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={payTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px', border: 'none' }} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="succeeded" name="Succeeded" fill="#10b981" radius={[5, 5, 0, 0]} />
                    <Bar dataKey="failed" name="Failed" fill="#f43f5e" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {renderPaginatedTable(
              failedPaymentRows,
              [
                { key: 'id', header: 'Transaction ID', sortable: true, render: p => <span className="font-mono font-bold">{formatTransactionId(p.id)}</span> },
                { key: 'tenantName', header: 'Business Name', sortable: true, render: p => <span className="font-semibold text-slate-900">{p.tenantName}</span> },
                { key: 'failureReason', header: 'Failure Reason', render: p => <span className="text-rose-600">{p.failureReason || 'Declined by issuer'}</span> },
                { key: 'amount', header: 'Amount', align: 'right', sortable: true, render: p => <span className="font-bold">{formatINR(p.amount)}</span> },
                { key: 'date', header: 'Payment Date', sortable: true, render: p => <span className="font-mono text-slate-500">{p.date}</span> },
                { key: 'status', header: 'Payment Status', render: p => <StatusBadge status={p.status} size="sm" /> },
              ],
              p => p.id,
              'failed payments',
              'No failed payments',
              'All subscription payments succeeded for the selected period.'
            )}
          </div>
        );
      })()}

      {/* 6. Plan-wise Revenue (Dynamic from Plans & Pricing by permanent planId) */}
      {activeReport === 'plan_revenue' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {planRevenueRows.map(row => (
              <StatCard
                key={row.id}
                title={`${row.planName} Revenue`}
                value={formatINR(row.revenue)}
                subtitle={row.duration}
                icon={IndianRupee}
                iconColor="text-primary-600"
                iconBg="bg-primary-50 border-primary-100"
              />
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900 mb-3">Revenue Contribution by Plan</h3>
              {planRevenueRows.every(r => r.revenue === 0) ? (
                <EmptyState title="No plan revenue recorded" description="No paid transactions match the configured plans for this date range." />
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={planRevenueRows} cx="50%" cy="50%" innerRadius={52} outerRadius={80} dataKey="revenue" nameKey="planName" paddingAngle={3}>
                        {planRevenueRows.map(entry => (
                          <Cell key={entry.id} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val: any, name: any) => [formatINR(Number(val)), name]} contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px', border: 'none' }} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900 mb-3">Plan-wise Monthly Revenue Trend</h3>
              {planMonthlyRevenueTrend.length === 0 ? (
                <EmptyState title="No monthly trend data" description="No successful plan payments fall in the selected date range." />
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={planMonthlyRevenueTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                      <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={v => `₹${Math.round(v / 1000)}k`} />
                      <Tooltip formatter={(val: any, name: any) => [formatINR(Number(val)), name]} contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px', border: 'none' }} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      {planRevenueRows.map(row => (
                        <Bar key={row.id} dataKey={row.planName} stackId="plan" fill={row.color} />
                      ))}
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {renderPaginatedTable(
            planRevenueRows,
            [
              { key: 'planName', header: 'Plan Name', sortable: true, render: r => <span className="font-bold text-slate-900">{r.planName}</span> },
              { key: 'duration', header: 'Subscription Duration', render: r => r.duration },
              { key: 'businesses', header: 'Number of Businesses', sortable: true, render: r => r.businesses },
              { key: 'revenue', header: 'Total Revenue', align: 'right', sortable: true, render: r => <span className="font-bold">{formatINR(r.revenue)}</span> },
              { key: 'sharePercent', header: 'Revenue Percentage', align: 'right', render: r => `${r.sharePercent}%` },
            ],
            r => r.id,
            'plans',
            'No matching plans',
            'Try clearing your search filter.'
          )}
        </div>
      )}

      {/* 7. Cancellations */}
      {activeReport === 'cancellations' && (() => {
        const totalCancelled = cancellationRows.length;
        const cancelledThisMonth = cancellationRows.filter(
          s => (s.cancelledAt || s.expiryDate || '').slice(0, 7) === currentMonth
        ).length;
        const cancelRate =
          enrichedSubscriptions.length > 0
            ? Math.round((totalCancelled / enrichedSubscriptions.length) * 1000) / 10
            : 0;

        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <StatCard title="Total Cancellations" value={totalCancelled} icon={XCircle} iconColor="text-rose-600" iconBg="bg-rose-50 border-rose-100" />
              <StatCard title="Cancellations This Month" value={cancelledThisMonth} subtitle={currentMonth} icon={Calendar} iconColor="text-red-600" iconBg="bg-red-50 border-red-100" />
              <StatCard title="Cancellation Rate" value={`${cancelRate}%`} icon={Percent} iconColor="text-amber-600" iconBg="bg-amber-50 border-amber-100" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
              {subscriptionPlans.map(plan => {
                const count = cancellationRows.filter(
                  s => resolvePlanObject(s.planId)?.id === plan.id
                ).length;
                return (
                  <StatCard
                    key={plan.id}
                    title={`Cancelled ${plan.name} Subscriptions`}
                    value={count}
                    subtitle={plan.durationLabel || undefined}
                    icon={XCircle}
                    iconColor="text-rose-600"
                    iconBg="bg-rose-50 border-rose-100"
                  />
                );
              })}
            </div>

            {totalCancelled > 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                  <h3 className="text-sm font-bold text-slate-900 mb-3">Monthly Cancellation Trend</h3>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={cancellationTrendChart}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                        <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px', border: 'none' }} />
                        <Bar dataKey="cancelled" name="Cancelled" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                  <h3 className="text-sm font-bold text-slate-900 mb-3">Cancellation Reasons</h3>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={cancellationReasonsChart} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                        <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                        <YAxis type="category" dataKey="reason" width={120} tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px', border: 'none' }} />
                        <Bar dataKey="count" name="Subscriptions" fill="#6366f1" radius={[0, 6, 6, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}

            {renderPaginatedTable(
              cancellationRows,
              [
                { key: 'tenantName', header: 'Business Name', sortable: true, render: s => <span className="font-bold text-slate-900">{s.tenantName}</span> },
                { key: 'businessId', header: 'Business ID', sortable: true, render: s => <span className="font-mono text-slate-600">{s.businessId}</span> },
                { key: 'planName', header: 'Subscription Plan', render: s => s.planName },
                { key: 'cancelledAt', header: 'Cancellation Date', render: s => <span className="font-mono text-slate-500">{s.cancelledAt || '—'}</span> },
                { key: 'cancellationReason', header: 'Cancellation Reason', render: s => s.cancellationReason || 'Not specified' },
                { key: 'effectiveStatus', header: 'Subscription Status', render: s => <StatusBadge status={s.effectiveStatus} size="sm" /> },
              ],
              s => s.id,
              'cancellations',
              'No cancelled subscriptions',
              'There are no subscription cancellations recorded for the selected date range.'
            )}
          </div>
        );
      })()}

      {/* 8. Revenue */}
      {activeReport === 'revenue' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Total Revenue" value={formatINR(revenueTotal)} subtitle={rangeLabel} icon={IndianRupee} iconColor="text-primary-600" iconBg="bg-primary-50 border-primary-100" />
            <StatCard title="New MRR Added" value={formatINR(newMrrTotal)} icon={TrendingUp} iconColor="text-emerald-600" iconBg="bg-emerald-50 border-emerald-100" />
            <StatCard title="Average Revenue per Business" value={formatINR(avgRevenuePerBiz)} icon={CreditCard} iconColor="text-indigo-600" iconBg="bg-indigo-50 border-indigo-100" />
            <StatCard title="Revenue Growth" value={`${revenueGrowthPct >= 0 ? '+' : ''}${revenueGrowthPct}%`} icon={Percent} iconColor="text-blue-600" iconBg="bg-blue-50 border-blue-100" />
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Monthly Revenue Trend</h3>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={v => `₹${Math.round(v / 1000)}k`} />
                  <Tooltip formatter={(val: any) => [formatINR(Number(val)), 'Revenue']} contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px', border: 'none' }} />
                  <Area type="monotone" dataKey="revenue" stroke="#4f46e5" strokeWidth={2.5} fill="#6366f1" fillOpacity={0.18} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900 mb-3">Revenue by Payment Method</h3>
              {revenueByMethodChart.length === 0 ? (
                <EmptyState title="No payments in range" description="No successful subscription payments found for this date range." />
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={revenueByMethodChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                      <XAxis dataKey="method" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={v => `₹${Math.round(v / 1000)}k`} />
                      <Tooltip formatter={(val: any) => [formatINR(Number(val)), 'Collected']} contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px', border: 'none' }} />
                      <Bar dataKey="amount" name="Revenue" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900 mb-3">Successful vs Failed Payments</h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={payTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px', border: 'none' }} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="succeeded" name="Succeeded" fill="#10b981" radius={[5, 5, 0, 0]} />
                    <Bar dataKey="failed" name="Failed" fill="#f43f5e" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {renderPaginatedTable(
            revenuePayments,
            [
              { key: 'id', header: 'Transaction ID', sortable: true, render: p => <span className="font-mono font-bold">{formatTransactionId(p.id)}</span> },
              { key: 'tenantName', header: 'Business Name', sortable: true, render: p => <span className="font-semibold text-slate-900">{p.tenantName}</span> },
              { key: 'planName', header: 'Subscription Plan', render: p => p.planName },
              { key: 'date', header: 'Payment Date', sortable: true, render: p => <span className="font-mono text-slate-500">{p.date}</span> },
              { key: 'method', header: 'Payment Method', render: p => formatPaymentMethod(p.method) },
              { key: 'amount', header: 'Amount', align: 'right', sortable: true, render: p => <span className="font-bold">{formatINR(p.amount)}</span> },
              { key: 'status', header: 'Payment Status', sortable: true, render: p => <StatusBadge status={p.status} size="sm" /> },
            ],
            p => p.id,
            'transactions',
            'No transactions found',
            'No subscription transactions match the selected date range and search.'
          )}
        </div>
      )}
    </div>
  );
};

export default AdminReportsPage;
