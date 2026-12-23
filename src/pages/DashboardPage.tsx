import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, Legend,
} from 'recharts';
import {
  IndianRupee, FileText, Users, Clock, TrendingUp, TrendingDown,
  Package, AlertTriangle, Calendar, Sparkles, ArrowRight,
  ShoppingCart, ArrowDownLeft, ArrowUpRight, Wallet, CheckCircle2,
  AlertCircle, ShieldAlert,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { StatCard, StatusBadge, Button } from '../components/ui';
import {
  DEFAULT_FREE_TRIAL_DAYS,
  formatTrialDisplayDate,
  getRemainingTrialDays,
  getTrialReminderTier,
} from '../utils/trialUtils';
import { mockPurchases } from '../data/ownerDashboardData';

const fc = (v: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(v);

const fShort = (v: number) => {
  const abs = Math.abs(v);
  const sign = v < 0 ? '-' : '';
  if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(1)}L`;
  if (abs >= 1000) return `${sign}₹${(abs / 1000).toFixed(0)}K`;
  return `${sign}₹${abs}`;
};

type GlobalDateRange = '1m' | '3m' | '6m' | '1y' | 'custom';

const RANGE_OPTIONS: { key: GlobalDateRange; label: string }[] = [
  { key: '1m', label: 'Last 1 Month' },
  { key: '3m', label: 'Last 3 Months' },
  { key: '6m', label: 'Last 6 Months' },
  { key: '1y', label: 'Last 1 Year' },
  { key: 'custom', label: 'Custom Date' },
];

const MODE_COLORS = ['#4f46e5', '#10b981', '#6366f1', '#f59e0b', '#0ea5e9', '#ec4899'];

const formatLocalIsoDate = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const parseLocalDate = (iso: string): Date => {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};

const getPresetBounds = (preset: Exclude<GlobalDateRange, 'custom'>) => {
  const end = new Date();
  end.setHours(0, 0, 0, 0);
  const start = new Date(end);
  if (preset === '1m') start.setMonth(end.getMonth() - 1);
  else if (preset === '3m') start.setMonth(end.getMonth() - 3);
  else if (preset === '6m') start.setMonth(end.getMonth() - 6);
  else start.setFullYear(end.getFullYear() - 1);
  return { start: formatLocalIsoDate(start), end: formatLocalIsoDate(end) };
};

const isWithinRange = (dateStr: string | undefined, start: string, end: string): boolean => {
  if (!dateStr) return false;
  const iso = dateStr.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  return (!start || iso >= start) && (!end || iso <= end);
};

const formatShortDate = (iso: string): string =>
  parseLocalDate(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

const formatMonthLabel = (d: Date): string =>
  d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });

const formatPaymentModeLabel = (method: string): string => {
  switch (method) {
    case 'upi':
      return 'UPI';
    case 'bank_transfer':
      return 'Bank Transfer';
    case 'cash':
      return 'Cash';
    case 'card':
      return 'Card';
    case 'cheque':
      return 'Cheque';
    default:
      return method.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  }
};

interface TimeBucket {
  key: string;
  label: string;
  start: string;
  end: string;
}

const buildTimeBuckets = (startIso: string, endIso: string, mode: GlobalDateRange): TimeBucket[] => {
  const start = parseLocalDate(startIso);
  const end = parseLocalDate(endIso);
  if (start > end) return [];

  const diffDays = Math.round((end.getTime() - start.getTime()) / 86400000) + 1;

  // Daily buckets for short custom ranges (<= 31 days)
  if (mode === 'custom' && diffDays <= 31) {
    const buckets: TimeBucket[] = [];
    const cursor = new Date(start);
    while (cursor <= end) {
      const iso = formatLocalIsoDate(cursor);
      buckets.push({
        key: iso,
        label: cursor.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
        start: iso,
        end: iso,
      });
      cursor.setDate(cursor.getDate() + 1);
    }
    return buckets;
  }

  // Weekly buckets for Last 1 Month or medium custom ranges (32–62 days)
  if (mode === '1m' || (mode === 'custom' && diffDays <= 62)) {
    const buckets: TimeBucket[] = [];
    const cursor = new Date(start);
    while (cursor <= end) {
      const bucketEnd = new Date(cursor);
      bucketEnd.setDate(cursor.getDate() + 6);
      if (bucketEnd > end) bucketEnd.setTime(end.getTime());
      const bStart = formatLocalIsoDate(cursor);
      const bEnd = formatLocalIsoDate(bucketEnd);
      buckets.push({
        key: bStart,
        label: `${formatShortDate(bStart)}`,
        start: bStart,
        end: bEnd,
      });
      cursor.setDate(cursor.getDate() + 7);
    }
    return buckets;
  }

  // Monthly buckets for Last 3 Months, Last 6 Months, Last 1 Year, or longer custom ranges
  const buckets: TimeBucket[] = [];
  const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
  const endMonth = new Date(end.getFullYear(), end.getMonth(), 1);
  while (cursor <= endMonth) {
    const mStart = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const mEnd = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0);
    const clippedStart = mStart < start ? start : mStart;
    const clippedEnd = mEnd > end ? end : mEnd;
    buckets.push({
      key: `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`,
      label: formatMonthLabel(cursor),
      start: formatLocalIsoDate(clippedStart),
      end: formatLocalIsoDate(clippedEnd),
    });
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return buckets;
};

const EmptyChartState: React.FC<{ message: string }> = ({ message }) => (
  <div className="h-full flex flex-col items-center justify-center text-center px-4">
    <Calendar className="w-7 h-7 text-slate-300 mb-2" aria-hidden="true" />
    <p className="text-xs font-semibold text-slate-500">{message}</p>
    <p className="text-[11px] text-slate-400 mt-0.5">Try expanding the global date range filter.</p>
  </div>
);

const DashboardPage: React.FC = () => {
  const {
    owner,
    ownerSubscription,
    invoices,
    payments,
    products,
    customers,
    expenses,
  } = useApp();
  const navigate = useNavigate();

  // Single shared global date range state (default: Last 3 Months)
  const initialBounds = useMemo(() => getPresetBounds('3m'), []);
  const [rangePreset, setRangePreset] = useState<GlobalDateRange>('3m');
  const [startDate, setStartDate] = useState(initialBounds.start);
  const [endDate, setEndDate] = useState(initialBounds.end);
  const [draftStart, setDraftStart] = useState(initialBounds.start);
  const [draftEnd, setDraftEnd] = useState(initialBounds.end);
  const [dateError, setDateError] = useState('');

  const todayIso = useMemo(() => formatLocalIsoDate(new Date()), []);

  const todayFormatted = useMemo(
    () =>
      new Date().toLocaleDateString('en-IN', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    []
  );

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const firstName = owner.name.split(' ')[0] || 'Owner';

  const handleSelectRange = (next: GlobalDateRange) => {
    setRangePreset(next);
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
      setDateError('Please select both Start Date and End Date.');
      return;
    }
    if (draftEnd < draftStart) {
      setDateError('End Date cannot be earlier than Start Date.');
      return;
    }
    setDateError('');
    setStartDate(draftStart);
    setEndDate(draftEnd);
  };

  const activeRangeLabel = useMemo(() => {
    if (rangePreset === '1m') return 'Last 1 Month';
    if (rangePreset === '3m') return 'Last 3 Months';
    if (rangePreset === '6m') return 'Last 6 Months';
    if (rangePreset === '1y') return 'Last 1 Year';
    return `${formatShortDate(startDate)} – ${formatShortDate(endDate)}`;
  }, [rangePreset, startDate, endDate]);

  // ─── Always-Current KPI Metrics (independent of selected reporting period) ───
  const todaysSales = useMemo(
    () =>
      invoices
        .filter(inv => inv.status !== 'cancelled' && inv.date.slice(0, 10) === todayIso)
        .reduce((sum, inv) => sum + inv.total, 0),
    [invoices, todayIso]
  );

  const todaysBillsCount = useMemo(
    () => invoices.filter(inv => inv.status !== 'cancelled' && inv.date.slice(0, 10) === todayIso).length,
    [invoices, todayIso]
  );

  const totalReceivables = useMemo(
    () => invoices.reduce((sum, inv) => sum + (inv.status !== 'cancelled' ? inv.balance : 0), 0),
    [invoices]
  );

  const pendingPaymentsCount = useMemo(
    () =>
      invoices.filter(
        i => i.status === 'pending' || i.status === 'partial' || i.status === 'overdue'
      ).length,
    [invoices]
  );

  const totalPayables = useMemo(
    () => mockPurchases.reduce((sum, p) => sum + p.balance, 0),
    []
  );

  const todaysExpenses = useMemo(
    () =>
      expenses
        .filter(e => e.date.slice(0, 10) === todayIso)
        .reduce((sum, e) => sum + e.amount, 0),
    [expenses, todayIso]
  );

  // Current-status lists (independent of selected date range)
  const overdueInvoices = useMemo(
    () => invoices.filter(i => i.status === 'overdue'),
    [invoices]
  );
  const lowStockItems = useMemo(
    () => products.filter(p => p.status === 'low_stock' || p.status === 'out_of_stock'),
    [products]
  );

  // ─── Date-Filtered Records (shared global date range) ─────────────────────────
  const filteredInvoices = useMemo(
    () =>
      invoices
        .filter(inv => inv.status !== 'cancelled' && isWithinRange(inv.date, startDate, endDate))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [invoices, startDate, endDate]
  );

  const filteredPayments = useMemo(
    () =>
      payments
        .filter(p => isWithinRange(p.date, startDate, endDate))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [payments, startDate, endDate]
  );

  const filteredPurchases = useMemo(
    () =>
      mockPurchases
        .filter(pur => isWithinRange(pur.date, startDate, endDate))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [startDate, endDate]
  );

  const filteredExpenses = useMemo(
    () =>
      expenses
        .filter(exp => isWithinRange(exp.date, startDate, endDate))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [expenses, startDate, endDate]
  );

  // ─── Date-Dependent KPI Metrics ───────────────────────────────────────────────
  const periodRevenue = useMemo(
    () => filteredInvoices.reduce((sum, inv) => sum + inv.total, 0),
    [filteredInvoices]
  );

  const periodPurchases = useMemo(
    () => filteredPurchases.reduce((sum, pur) => sum + pur.total, 0),
    [filteredPurchases]
  );

  const periodExpenses = useMemo(
    () => filteredExpenses.reduce((sum, exp) => sum + exp.amount, 0),
    [filteredExpenses]
  );

  const estimatedProfit = periodRevenue - periodExpenses - Math.round(periodPurchases * 0.4);

  // ─── Dynamic Chart Data (computed from actual records in selected range) ──────
  const timeBuckets = useMemo(
    () => buildTimeBuckets(startDate, endDate, rangePreset),
    [startDate, endDate, rangePreset]
  );

  const periodSeries = useMemo(
    () =>
      timeBuckets.map(bucket => {
        const rev = filteredInvoices
          .filter(inv => isWithinRange(inv.date, bucket.start, bucket.end))
          .reduce((sum, inv) => sum + inv.total, 0);
        const exp = filteredExpenses
          .filter(e => isWithinRange(e.date, bucket.start, bucket.end))
          .reduce((sum, e) => sum + e.amount, 0);
        return {
          label: bucket.label,
          revenue: rev,
          expenses: exp,
        };
      }),
    [timeBuckets, filteredInvoices, filteredExpenses]
  );

  const hasSalesOrExpenseData = useMemo(
    () => periodSeries.some(d => d.revenue > 0 || d.expenses > 0),
    [periodSeries]
  );

  const hasSalesData = useMemo(
    () => periodSeries.some(d => d.revenue > 0),
    [periodSeries]
  );

  const monthlyRevenueSeries = useMemo(() => {
    const start = parseLocalDate(startDate);
    const end = parseLocalDate(endDate);
    const buckets: TimeBucket[] = [];
    const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
    const endMonth = new Date(end.getFullYear(), end.getMonth(), 1);
    while (cursor <= endMonth) {
      const mStart = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
      const mEnd = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0);
      const clippedStart = mStart < start ? start : mStart;
      const clippedEnd = mEnd > end ? end : mEnd;
      buckets.push({
        key: `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`,
        label: formatMonthLabel(cursor),
        start: formatLocalIsoDate(clippedStart),
        end: formatLocalIsoDate(clippedEnd),
      });
      cursor.setMonth(cursor.getMonth() + 1);
    }
    return buckets.map(bucket => ({
      month: bucket.label,
      revenue: filteredInvoices
        .filter(inv => isWithinRange(inv.date, bucket.start, bucket.end))
        .reduce((sum, inv) => sum + inv.total, 0),
    }));
  }, [startDate, endDate, filteredInvoices]);

  const hasMonthlyRevenueData = useMemo(
    () => monthlyRevenueSeries.some(d => d.revenue > 0),
    [monthlyRevenueSeries]
  );

  const paymentModeDistribution = useMemo(() => {
    const totals = new Map<string, number>();
    filteredPayments.forEach(p => {
      const label = formatPaymentModeLabel(p.method);
      totals.set(label, (totals.get(label) || 0) + p.amount);
    });
    const totalAmount = Array.from(totals.values()).reduce((sum, v) => sum + v, 0);
    if (totalAmount <= 0) return [];
    return Array.from(totals.entries()).map(([name, amount]) => ({
      name,
      amount,
      share: Math.round((amount / totalAmount) * 1000) / 10,
    }));
  }, [filteredPayments]);

  const chartIntervalLabel = useMemo(() => {
    if (rangePreset === '1m') return 'Weekly breakdown (Last 1 Month)';
    if (rangePreset === '3m') return 'Monthly comparison (Last 3 Months)';
    if (rangePreset === '6m') return '6-month comparison';
    if (rangePreset === '1y') return '12-month comparison';
    const days = Math.round((parseLocalDate(endDate).getTime() - parseLocalDate(startDate).getTime()) / 86400000) + 1;
    if (days <= 31) return `Daily breakdown (${formatShortDate(startDate)} – ${formatShortDate(endDate)})`;
    if (days <= 62) return `Weekly breakdown (${formatShortDate(startDate)} – ${formatShortDate(endDate)})`;
    return `Monthly breakdown (${formatShortDate(startDate)} – ${formatShortDate(endDate)})`;
  }, [rangePreset, startDate, endDate]);

  // Latest 5 filtered records for Recent Activity panels
  const recentInvoices = filteredInvoices.slice(0, 5);
  const recentPayments = filteredPayments.slice(0, 5);
  const recentPurchases = filteredPurchases.slice(0, 5);
  const recentExpenses = filteredExpenses.slice(0, 5);

  const subIndicator = useMemo(() => {
    const {
      state,
      trialDaysRemaining = 0,
      gracePeriodDaysRemaining = 4,
      expiryDate,
      planName,
    } = ownerSubscription;

    if (state === 'suspended') {
      return {
        label: 'Suspended',
        detail: 'Account temporarily paused. Contact support to restore access.',
        icon: ShieldAlert,
        wrapper: 'bg-red-50 border-red-200 text-red-900',
        iconBg: 'bg-red-600 text-white',
        action: 'Contact Support',
        path: '/subscription/suspended',
      };
    }
    if (state === 'trial_expired' || (state === 'trial' && trialDaysRemaining <= 0)) {
      return {
        label: 'Trial Expired',
        detail: `Your 14-day free trial ended on ${ownerSubscription.trialExpiryDate || expiryDate}.`,
        icon: AlertCircle,
        wrapper: 'bg-rose-50 border-rose-200 text-rose-900',
        iconBg: 'bg-rose-600 text-white',
        action: 'Upgrade Now',
        path: '/subscription/required',
      };
    }
    if (state === 'expired_restricted') {
      return {
        label: 'Paid Expired',
        detail: `Your ${planName} subscription expired on ${expiryDate}.`,
        icon: AlertCircle,
        wrapper: 'bg-rose-50 border-rose-200 text-rose-900',
        iconBg: 'bg-rose-600 text-white',
        action: 'Renew Plan',
        path: '/subscription/required',
      };
    }
    if (state === 'grace_period') {
      return {
        label: 'Grace Period',
        detail: `${gracePeriodDaysRemaining} days remaining to renew before billing features lock.`,
        icon: AlertTriangle,
        wrapper: 'bg-orange-50 border-orange-200 text-orange-950',
        iconBg: 'bg-orange-500 text-white',
        action: 'Renew Now',
        path: '/subscription',
      };
    }
    if (state === 'trial') {
      return {
        label: 'Trial Active',
        detail: `${trialDaysRemaining} days remaining (expires ${ownerSubscription.trialExpiryDate || expiryDate}).`,
        icon: Sparkles,
        wrapper: 'bg-indigo-50/80 border-indigo-200 text-slate-900',
        iconBg: 'bg-primary-600 text-white',
        action: 'Choose Plan',
        path: '/subscription',
      };
    }
    return {
      label: 'Active Paid',
      detail: `${planName} · Active through ${expiryDate}.`,
      icon: CheckCircle2,
      wrapper: 'bg-emerald-50/80 border-emerald-200 text-emerald-950',
      iconBg: 'bg-emerald-600 text-white',
      action: 'Manage Plan',
      path: '/subscription',
    };
  }, [ownerSubscription]);

  const SubIcon = subIndicator.icon;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Greeting + Dynamic Date + Subscription Header Card */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 leading-tight">
            {greeting}, {firstName}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{todayFormatted}</span>
          </p>
        </div>

        <div className={`flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl border shadow-sm ${subIndicator.wrapper}`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${subIndicator.iconBg}`}>
              <SubIcon className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold leading-tight">{subIndicator.label}</p>
              <p className="text-[11px] opacity-80 truncate max-w-[260px]">{subIndicator.detail}</p>
            </div>
          </div>
          <Button size="sm" variant="secondary" onClick={() => navigate(subIndicator.path)} rightIcon={ArrowRight}>
            {subIndicator.action}
          </Button>
        </div>
      </div>

      {/* Global Dashboard Date Range Filter */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Calendar className="w-4 h-4 text-primary-600 shrink-0" aria-hidden="true" />
            <span className="font-bold text-slate-900">Reporting Period:</span>
            <span className="px-2 py-0.5 rounded-full bg-primary-50 text-primary-700 font-semibold border border-primary-100">
              {activeRangeLabel}
            </span>
            <span className="hidden sm:inline text-[11px] text-slate-400 font-mono">
              ({startDate} to {endDate})
            </span>
          </div>

          <div className="flex items-center gap-1 overflow-x-auto bg-slate-100 rounded-xl p-1 scrollbar-thin">
            {RANGE_OPTIONS.map(opt => (
              <button
                key={opt.key}
                type="button"
                onClick={() => handleSelectRange(opt.key)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  rangePreset === opt.key
                    ? 'bg-primary-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-white hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {rangePreset === 'custom' && (
          <div className="flex flex-wrap items-end gap-3 pt-2 border-t border-slate-100">
            <div>
              <label htmlFor="owner-start-date" className="block text-[11px] font-semibold text-slate-600 mb-1">
                Start Date
              </label>
              <input
                id="owner-start-date"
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
              <label htmlFor="owner-end-date" className="block text-[11px] font-semibold text-slate-600 mb-1">
                End Date
              </label>
              <input
                id="owner-end-date"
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
      </div>

      {/* 14-Day Free Trial Status Card (shown during active trial with 7/3/1-day reminders) */}
      {ownerSubscription.state === 'trial' && (() => {
        const trialStart = ownerSubscription.trialStartDate || ownerSubscription.startDate;
        const trialEnd = ownerSubscription.trialExpiryDate || ownerSubscription.expiryDate;
        const remainingDays = getRemainingTrialDays(trialEnd, ownerSubscription.trialDaysRemaining);
        const reminderTier = getTrialReminderTier(remainingDays);
        const progressPercent = Math.min(
          100,
          Math.max(0, Math.round(((DEFAULT_FREE_TRIAL_DAYS - remainingDays) / DEFAULT_FREE_TRIAL_DAYS) * 100))
        );

        const tone =
          reminderTier === '1d'
            ? {
                card: 'bg-rose-50/80 border-rose-300',
                badge: 'bg-rose-600 text-white',
                bar: 'bg-rose-600',
                reminder: 'Final reminder: Only 1 day remains in your free trial. Upgrade now to avoid interruption.',
                reminderStyle: 'bg-rose-100 text-rose-800 border-rose-200',
              }
            : reminderTier === '3d'
            ? {
                card: 'bg-orange-50/80 border-orange-300',
                badge: 'bg-orange-600 text-white',
                bar: 'bg-orange-500',
                reminder: `Action required: Only ${remainingDays} days remain in your free trial. Upgrade to continue full access.`,
                reminderStyle: 'bg-orange-100 text-orange-800 border-orange-200',
              }
            : reminderTier === '7d'
            ? {
                card: 'bg-amber-50/80 border-amber-300',
                badge: 'bg-amber-600 text-white',
                bar: 'bg-amber-500',
                reminder: `Reminder: ${remainingDays} days remaining in your free trial. Choose a paid plan before expiry.`,
                reminderStyle: 'bg-amber-100 text-amber-900 border-amber-200',
              }
            : {
                card: 'bg-gradient-to-r from-indigo-50 via-white to-purple-50 border-indigo-200',
                badge: 'bg-primary-600 text-white',
                bar: 'bg-primary-600',
                reminder: '',
                reminderStyle: '',
              };

        return (
          <div className={`rounded-2xl border p-5 shadow-sm space-y-4 ${tone.card}`}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 shadow-xs flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5 text-primary-600" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-sm font-bold text-slate-900">Trial Status</h2>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${tone.badge}`}>
                      Free Trial
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    Full access to all available BillFlow Cloud features during your {DEFAULT_FREE_TRIAL_DAYS}-day trial.
                  </p>
                </div>
              </div>

              <Button
                size="sm"
                rightIcon={ArrowRight}
                onClick={() => navigate('/subscription')}
                className="shrink-0"
              >
                Upgrade to Paid Plan
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-white border border-slate-200/80">
                <p className="text-slate-400 font-medium">Trial Start Date</p>
                <p className="font-bold text-slate-900 mt-0.5">{formatTrialDisplayDate(trialStart)}</p>
              </div>
              <div className="p-3 rounded-xl bg-white border border-slate-200/80">
                <p className="text-slate-400 font-medium">Trial End Date</p>
                <p className="font-bold text-slate-900 mt-0.5">{formatTrialDisplayDate(trialEnd)}</p>
              </div>
              <div className="p-3 rounded-xl bg-white border border-slate-200/80">
                <p className="text-slate-400 font-medium">Remaining Trial Days</p>
                <p className="font-bold text-primary-700 mt-0.5">
                  {remainingDays} {remainingDays === 1 ? 'Day' : 'Days'} Remaining
                </p>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-500">
                <span>Trial Progress</span>
                <span>{Math.max(0, DEFAULT_FREE_TRIAL_DAYS - remainingDays)} of {DEFAULT_FREE_TRIAL_DAYS} days used</span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-200/70 overflow-hidden">
                <div className={`h-full rounded-full transition-all ${tone.bar}`} style={{ width: `${progressPercent}%` }} />
              </div>
            </div>

            {tone.reminder && (
              <div className={`px-3.5 py-2 rounded-xl border text-xs font-medium flex items-center gap-2 ${tone.reminderStyle}`}>
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{tone.reminder}</span>
              </div>
            )}
          </div>
        );
      })()}

      {/* 10 Clickable Statistic Cards (7 Always-Current + 3 Date-Dependent) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
        <StatCard
          title="Today's Sales"
          value={fc(todaysSales)}
          subtitle="Current day total"
          icon={IndianRupee}
          iconColor="text-primary-600"
          iconBg="bg-primary-50 border-primary-100"
          onClick={() => navigate('/invoices')}
        />
        <StatCard
          title="Today's Bills"
          value={todaysBillsCount}
          subtitle="GST invoices issued today"
          icon={FileText}
          iconColor="text-indigo-600"
          iconBg="bg-indigo-50 border-indigo-100"
          onClick={() => navigate('/invoices')}
        />
        <StatCard
          title="Total Revenue"
          value={fc(periodRevenue)}
          subtitle={activeRangeLabel}
          icon={TrendingUp}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-50 border-emerald-100"
          onClick={() => navigate('/reports')}
        />
        <StatCard
          title="Pending Payments"
          value={pendingPaymentsCount}
          subtitle={fc(totalReceivables)}
          icon={Clock}
          iconColor="text-amber-600"
          iconBg="bg-amber-50 border-amber-100"
          onClick={() => navigate('/payments')}
        />
        <StatCard
          title="Total Customers"
          value={customers.length}
          subtitle="All active customers"
          icon={Users}
          iconColor="text-blue-600"
          iconBg="bg-blue-50 border-blue-100"
          onClick={() => navigate('/customers')}
        />
        <StatCard
          title="Total Receivables"
          value={fc(totalReceivables)}
          subtitle="Current balance due"
          icon={ArrowDownLeft}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-50 border-emerald-100"
          onClick={() => navigate('/invoices')}
        />
        <StatCard
          title="Total Payables"
          value={fc(totalPayables)}
          subtitle="Current due to suppliers"
          icon={ArrowUpRight}
          iconColor="text-rose-600"
          iconBg="bg-rose-50 border-rose-100"
          onClick={() => navigate('/purchases')}
        />
        <StatCard
          title="Today's Expenses"
          value={fc(todaysExpenses)}
          subtitle="Recorded today"
          icon={TrendingDown}
          iconColor="text-rose-600"
          iconBg="bg-rose-50 border-rose-100"
          onClick={() => navigate('/expenses')}
        />
        <StatCard
          title="Total Purchases"
          value={fc(periodPurchases)}
          subtitle={`${filteredPurchases.length} bills · ${activeRangeLabel}`}
          icon={ShoppingCart}
          iconColor="text-violet-600"
          iconBg="bg-violet-50 border-violet-100"
          onClick={() => navigate('/purchases')}
        />
        <StatCard
          title="Estimated Profit"
          value={fc(estimatedProfit)}
          subtitle={activeRangeLabel}
          icon={Wallet}
          iconColor="text-primary-600"
          iconBg="bg-primary-50 border-primary-100"
          onClick={() => navigate('/reports')}
        />
      </div>

      {/* Primary Charts Row: Sales Overview & Revenue vs Expenses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Sales Overview</h3>
            <p className="text-xs text-slate-500">{chartIntervalLabel}</p>
          </div>

          <div className="h-64 w-full">
            {!hasSalesData ? (
              <EmptyChartState message="No sales recorded in the selected date range." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={periodSeries} margin={{ top: 10, right: 10, left: -8, bottom: 0 }}>
                  <defs>
                    <linearGradient id="ownerSalesGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={fShort} />
                  <Tooltip formatter={(val: any) => [fc(Number(val)), 'Sales']} contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px', border: 'none' }} />
                  <Area type="monotone" dataKey="revenue" stroke="#4f46e5" strokeWidth={2.5} fill="url(#ownerSalesGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Revenue vs Expenses</h3>
            <p className="text-xs text-slate-500">{chartIntervalLabel} (INR)</p>
          </div>
          <div className="h-64 w-full">
            {!hasSalesOrExpenseData ? (
              <EmptyChartState message="No revenue or expenses recorded in the selected date range." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={periodSeries} margin={{ top: 10, right: 10, left: -8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={fShort} />
                  <Tooltip formatter={(val: any) => fc(Number(val))} contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px', border: 'none' }} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="revenue" name="Revenue" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="expenses" name="Expenses" fill="#fb7185" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Secondary Charts Row: Monthly Revenue & Payment Mode Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Monthly Revenue</h3>
            <p className="text-xs text-slate-500">{activeRangeLabel} · Monthly totals (INR)</p>
          </div>
          <div className="h-60 w-full">
            {!hasMonthlyRevenueData ? (
              <EmptyChartState message="No invoice revenue recorded in the selected date range." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyRevenueSeries} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={fShort} />
                  <Tooltip formatter={(val: any) => [fc(Number(val)), 'Revenue']} contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px', border: 'none' }} />
                  <Area type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2.5} fill="#10b981" fillOpacity={0.14} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Payment Mode Distribution</h3>
            <p className="text-xs text-slate-500">{activeRangeLabel} · Share of collections by mode</p>
          </div>
          <div className="h-60 w-full">
            {paymentModeDistribution.length === 0 ? (
              <EmptyChartState message="No payments collected in the selected date range." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={paymentModeDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="amount"
                    nameKey="name"
                  >
                    {paymentModeDistribution.map((entry, idx) => (
                      <Cell key={entry.name} fill={MODE_COLORS[idx % MODE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: any, _name: any, item: any) => [
                      `${fc(Number(val))} (${item?.payload?.share ?? 0}%)`,
                      item?.payload?.name ?? 'Mode',
                    ]}
                    contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px', border: 'none' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* 6 Operational Lists (3 × 2-column rows) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Invoices (Filtered by global date range) */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Recent Invoices</h3>
              <p className="text-[11px] text-slate-400">{activeRangeLabel} · Latest 5</p>
            </div>
            <button type="button" onClick={() => navigate('/invoices')} className="text-xs font-bold text-primary-600 hover:underline inline-flex items-center gap-1 cursor-pointer">
              View All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {recentInvoices.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No invoices found for {activeRangeLabel}.</p>
            ) : (
              recentInvoices.map(inv => (
                <div
                  key={inv.id}
                  onClick={() => navigate(`/invoices/${inv.id}`)}
                  className="py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 rounded-lg px-2 -mx-2 cursor-pointer transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{inv.customerName}</p>
                    <p className="text-[11px] text-slate-400 font-mono">{inv.invoiceNumber} · {inv.date}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-bold text-slate-900">{fc(inv.total)}</p>
                    <StatusBadge status={inv.status} size="sm" withDot={false} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Payments (Filtered by global date range) */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Recent Payments</h3>
              <p className="text-[11px] text-slate-400">{activeRangeLabel} · Latest 5</p>
            </div>
            <button type="button" onClick={() => navigate('/payments')} className="text-xs font-bold text-primary-600 hover:underline inline-flex items-center gap-1 cursor-pointer">
              View All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {recentPayments.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No payments found for {activeRangeLabel}.</p>
            ) : (
              recentPayments.map(p => (
                <div key={p.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{p.customerName}</p>
                    <p className="text-[11px] text-slate-400 uppercase">{p.invoiceNumber} · {formatPaymentModeLabel(p.method)}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-bold text-emerald-700">+{fc(p.amount)}</p>
                    <p className="text-[10px] font-mono text-slate-400">{p.date}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Purchases (Filtered by global date range) */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Recent Purchases</h3>
              <p className="text-[11px] text-slate-400">{activeRangeLabel} · Latest 5</p>
            </div>
            <button type="button" onClick={() => navigate('/purchases')} className="text-xs font-bold text-primary-600 hover:underline inline-flex items-center gap-1 cursor-pointer">
              View All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {recentPurchases.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No purchases found for {activeRangeLabel}.</p>
            ) : (
              recentPurchases.map(pur => (
                <div key={pur.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{pur.supplierName}</p>
                    <p className="text-[11px] text-slate-400 font-mono">{pur.billNumber} · {pur.date}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-bold text-slate-900">{fc(pur.total)}</p>
                    <StatusBadge status={pur.status} size="sm" withDot={false} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Low Stock Products (Current status — independent of date filter) */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Package className="w-4 h-4 text-amber-500" />
              <h3 className="text-sm font-bold text-slate-900">Low Stock Products</h3>
            </div>
            <button type="button" onClick={() => navigate('/inventory')} className="text-xs font-bold text-primary-600 hover:underline inline-flex items-center gap-1 cursor-pointer">
              Manage Stock <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {lowStockItems.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">All products are sufficiently stocked.</p>
            ) : (
              lowStockItems.map(item => (
                <div
                  key={item.id}
                  onClick={() => navigate(`/inventory/${item.id}`)}
                  className="py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 rounded-lg px-2 -mx-2 cursor-pointer transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{item.name}</p>
                    <p className="text-[11px] text-slate-400">SKU: {item.sku} · Min: {item.minStock} {item.unit}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-bold text-slate-900">{item.stock} {item.unit}</p>
                    <StatusBadge status={item.status} size="sm" withDot={false} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Overdue Invoices (Current status — independent of date filter) */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-rose-500" />
              <h3 className="text-sm font-bold text-slate-900">Overdue Invoices</h3>
            </div>
            <button type="button" onClick={() => navigate('/invoices')} className="text-xs font-bold text-primary-600 hover:underline inline-flex items-center gap-1 cursor-pointer">
              Follow Up <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {overdueInvoices.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No overdue invoices. Great collections!</p>
            ) : (
              overdueInvoices.map(inv => (
                <div
                  key={inv.id}
                  onClick={() => navigate(`/invoices/${inv.id}`)}
                  className="py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 rounded-lg px-2 -mx-2 cursor-pointer transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{inv.customerName}</p>
                    <p className="text-[11px] text-rose-600 font-mono">{inv.invoiceNumber} · Due {inv.dueDate}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-bold text-rose-700">{fc(inv.balance)}</p>
                    <StatusBadge status="overdue" size="sm" withDot={false} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Expenses (Filtered by global date range) */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Recent Expenses</h3>
              <p className="text-[11px] text-slate-400">{activeRangeLabel} · Latest 5</p>
            </div>
            <button type="button" onClick={() => navigate('/expenses')} className="text-xs font-bold text-primary-600 hover:underline inline-flex items-center gap-1 cursor-pointer">
              View All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {recentExpenses.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No expenses found for {activeRangeLabel}.</p>
            ) : (
              recentExpenses.map(exp => (
                <div key={exp.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{exp.title}</p>
                    <p className="text-[11px] text-slate-400">{exp.category} · {exp.date}</p>
                  </div>
                  <p className="text-xs font-bold text-rose-600 shrink-0">-{fc(exp.amount)}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
