import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2, IndianRupee, CreditCard, AlertTriangle, Clock, ArrowRight,
  TrendingUp, TrendingDown, ShieldCheck, AlertCircle, ExternalLink,
  Ban, Plus, LifeBuoy, Wallet, Activity, Calendar,
  ChevronDown, Check,
} from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar,
  PieChart, Pie, Cell, XAxis, YAxis, Tooltip, CartesianGrid, Legend,
} from 'recharts';
import { useApp } from '../../context/AppContext';
import { StatCard, StatusBadge, Button, EmptyState } from '../../components/ui';
import { RegisterNewBusinessModal } from '../../components/admin/RegisterNewBusinessModal';
import { formatBusinessId } from '../../utils/businessId';
import {
  mockPlatformStats,
  mockRevenueChartData,
  mockRegistrationsChartData,
} from '../../data/multiTenantData';
import {
  mockSupportTickets,
  mockSubscriptionActivities,
  mockPaymentOutcomeTrend,
  mockTrialVsPaidTrend,
} from '../../data/adminDashboardData';

type RangePreset =
  | 'today'
  | '7d'
  | '1m'
  | '3m'
  | '6m'
  | '12m'
  | '2y'
  | '5y'
  | 'custom';

const RANGE_OPTIONS: { value: RangePreset; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '1m', label: 'Last 1 Month' },
  { value: '3m', label: 'Last 3 Months' },
  { value: '6m', label: 'Last 6 Months' },
  { value: '12m', label: 'Last 12 Months' },
  { value: '2y', label: 'Last 2 Years' },
  { value: '5y', label: 'Last 5 Years' },
  { value: 'custom', label: 'Custom Date Range' },
];

const PLAN_COLORS = ['#6366f1', '#4f46e5', '#9333ea', '#0ea5e9', '#10b981'];

const BUSINESS_PLAN_CATEGORIES = [
  { key: 'basic_1m', name: 'Basic – 1 Month' },
  { key: 'standard_3m', name: 'Standard – 3 Months' },
  { key: 'premium_6m', name: 'Premium – 6 Months' },
  { key: 'annual_1y', name: 'Annual – 1 Year' },
  { key: 'three_year_3y', name: '3-Year Plan – 3 Years' },
] as const;

type BusinessPlanKey = (typeof BUSINESS_PLAN_CATEGORIES)[number]['key'];

const classifySubscriptionPlan = (sub: {
  planId: string;
  planName: string;
  durationMonths?: number;
  interval: 'monthly' | 'yearly';
}): BusinessPlanKey | null => {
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

  return null;
};

const formatINR = (amount: number) => `₹${Math.round(amount).toLocaleString('en-IN')}`;

const formatDisplayDate = (date: Date) =>
  date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

const toInputDate = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const getPresetDateBounds = (preset: RangePreset): { start: Date; end: Date } => {
  const end = new Date();
  const start = new Date(end);
  switch (preset) {
    case 'today':
      return { start, end };
    case '7d':
      start.setDate(end.getDate() - 6);
      return { start, end };
    case '1m':
      start.setMonth(end.getMonth() - 1);
      return { start, end };
    case '3m':
      start.setMonth(end.getMonth() - 3);
      return { start, end };
    case '6m':
      start.setMonth(end.getMonth() - 6);
      return { start, end };
    case '12m':
      start.setFullYear(end.getFullYear() - 1);
      return { start, end };
    case '2y':
      start.setFullYear(end.getFullYear() - 2);
      return { start, end };
    case '5y':
      start.setFullYear(end.getFullYear() - 5);
      return { start, end };
    default:
      start.setMonth(end.getMonth() - 3);
      return { start, end };
  }
};

const sliceCountForPreset = (preset: RangePreset, customStart: string, customEnd: string): number => {
  switch (preset) {
    case 'today':
    case '7d':
    case '1m':
      return 1;
    case '3m':
      return 3;
    case '6m':
      return 6;
    case '12m':
    case '2y':
    case '5y':
      return 12;
    case 'custom':
      if (customStart && customEnd) {
        const diffDays = Math.max(
          1,
          Math.round((new Date(customEnd).getTime() - new Date(customStart).getTime()) / 86400000) + 1
        );
        return Math.min(12, Math.max(2, Math.ceil(diffDays / 30)));
      }
      return 3;
    default:
      return 3;
  }
};

const getChartSeries = (preset: RangePreset, customStart: string, customEnd: string) => {
  if (preset === 'today') {
    return {
      revenue: [
        { label: '9 AM', revenue: 2499 },
        { label: '12 PM', revenue: 5999 },
        { label: '3 PM', revenue: 2499 },
        { label: '6 PM', revenue: 999 },
      ],
      businesses: [
        { label: '9 AM', newBusinesses: 1, closedBusinesses: 0 },
        { label: '12 PM', newBusinesses: 0, closedBusinesses: 0 },
        { label: '3 PM', newBusinesses: 1, closedBusinesses: 0 },
        { label: '6 PM', newBusinesses: 0, closedBusinesses: 0 },
      ],
      growthPercent: 6.4,
    };
  }

  if (preset === '7d') {
    return {
      revenue: [
        { label: 'Mon', revenue: 12490 },
        { label: 'Tue', revenue: 18980 },
        { label: 'Wed', revenue: 9495 },
        { label: 'Thu', revenue: 21490 },
        { label: 'Fri', revenue: 24990 },
        { label: 'Sat', revenue: 15990 },
        { label: 'Sun', revenue: 8495 },
      ],
      businesses: [
        { label: 'Mon', newBusinesses: 1, closedBusinesses: 0 },
        { label: 'Tue', newBusinesses: 2, closedBusinesses: 0 },
        { label: 'Wed', newBusinesses: 0, closedBusinesses: 1 },
        { label: 'Thu', newBusinesses: 1, closedBusinesses: 0 },
        { label: 'Fri', newBusinesses: 2, closedBusinesses: 0 },
        { label: 'Sat', newBusinesses: 1, closedBusinesses: 0 },
        { label: 'Sun', newBusinesses: 1, closedBusinesses: 0 },
      ],
      growthPercent: 9.2,
    };
  }

  if (preset === '1m') {
    return {
      revenue: [
        { label: 'Week 1', revenue: 34200 },
        { label: 'Week 2', revenue: 36800 },
        { label: 'Week 3', revenue: 37900 },
        { label: 'Week 4', revenue: 39300 },
      ],
      businesses: [
        { label: 'Week 1', newBusinesses: 2, closedBusinesses: 0 },
        { label: 'Week 2', newBusinesses: 1, closedBusinesses: 1 },
        { label: 'Week 3', newBusinesses: 2, closedBusinesses: 0 },
        { label: 'Week 4', newBusinesses: 1, closedBusinesses: 0 },
      ],
      growthPercent: 11.5,
    };
  }

  if (preset === '2y') {
    return {
      revenue: [
        { label: 'Q1 25', revenue: 132000 },
        { label: 'Q2 25', revenue: 164000 },
        { label: 'Q3 25', revenue: 198000 },
        { label: 'Q4 25', revenue: 239100 },
        { label: 'Q1 26', revenue: 349100 },
        { label: 'Q2 26', revenue: 414300 },
        { label: 'Q3 26', revenue: 438800 },
        { label: 'Q4 26', revenue: 465200 },
      ],
      businesses: [
        { label: 'Q1 25', newBusinesses: 11, closedBusinesses: 1 },
        { label: 'Q2 25', newBusinesses: 14, closedBusinesses: 2 },
        { label: 'Q3 25', newBusinesses: 16, closedBusinesses: 1 },
        { label: 'Q4 25', newBusinesses: 15, closedBusinesses: 1 },
        { label: 'Q1 26', newBusinesses: 24, closedBusinesses: 2 },
        { label: 'Q2 26', newBusinesses: 15, closedBusinesses: 2 },
        { label: 'Q3 26', newBusinesses: 15, closedBusinesses: 1 },
        { label: 'Q4 26', newBusinesses: 18, closedBusinesses: 1 },
      ],
      growthPercent: 46.2,
    };
  }

  if (preset === '5y') {
    return {
      revenue: [
        { label: '2022', revenue: 384000 },
        { label: '2023', revenue: 742000 },
        { label: '2024', revenue: 1120000 },
        { label: '2025', revenue: 1418000 },
        { label: '2026', revenue: 1667400 },
      ],
      businesses: [
        { label: '2022', newBusinesses: 18, closedBusinesses: 3 },
        { label: '2023', newBusinesses: 34, closedBusinesses: 5 },
        { label: '2024', newBusinesses: 52, closedBusinesses: 6 },
        { label: '2025', newBusinesses: 69, closedBusinesses: 5 },
        { label: '2026', newBusinesses: 78, closedBusinesses: 6 },
      ],
      growthPercent: 17.6,
    };
  }

  const count = sliceCountForPreset(preset, customStart, customEnd);
  return {
    revenue: mockRevenueChartData.slice(-count).map(row => ({
      label: row.month,
      revenue: row.revenue,
    })),
    businesses: mockRegistrationsChartData.slice(-count).map(row => ({
      label: row.month,
      newBusinesses: row.registrations,
      closedBusinesses: row.churn,
    })),
    growthPercent:
      preset === '12m' ? 28.4 : preset === '6m' ? 19.2 : mockPlatformStats.mrrGrowth,
  };
};

const ACTIVITY_BADGE: Record<'success' | 'warning' | 'failed', { badge: string; dot: string }> = {
  success: { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  warning: { badge: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500' },
  failed: { badge: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500' },
};

export const AdminDashboardPage: React.FC = () => {
  const { tenants, tenantSubscriptions, adminSubscriptionPayments } = useApp();
  const navigate = useNavigate();

  // Global Date-Range Filter (default: Last 3 Months)
  const initialBounds = getPresetDateBounds('3m');
  const [selectedPreset, setSelectedPreset] = useState<RangePreset>('3m');
  const [appliedStart, setAppliedStart] = useState<string>(toInputDate(initialBounds.start));
  const [appliedEnd, setAppliedEnd] = useState<string>(toInputDate(initialBounds.end));
  const [draftStart, setDraftStart] = useState<string>(toInputDate(initialBounds.start));
  const [draftEnd, setDraftEnd] = useState<string>(toInputDate(initialBounds.end));
  const [dateError, setDateError] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setFilterOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFilterOpen(false);
    };
    if (filterOpen) {
      document.addEventListener('mousedown', handleOutside);
      document.addEventListener('keydown', handleEsc);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [filterOpen]);

  const handleSelectPreset = (preset: RangePreset) => {
    setSelectedPreset(preset);
    setDateError('');
    if (preset === 'custom') {
      setDraftStart(appliedStart);
      setDraftEnd(appliedEnd);
      return;
    }
    const { start, end } = getPresetDateBounds(preset);
    const s = toInputDate(start);
    const e = toInputDate(end);
    setAppliedStart(s);
    setAppliedEnd(e);
    setDraftStart(s);
    setDraftEnd(e);
    setFilterOpen(false);
  };

  const handleApplyCustom = () => {
    if (!draftStart || !draftEnd) {
      setDateError('Please select both From Date and To Date.');
      return;
    }
    if (draftEnd < draftStart) {
      setDateError('To Date cannot be earlier than From Date.');
      return;
    }
    setDateError('');
    setAppliedStart(draftStart);
    setAppliedEnd(draftEnd);
    setSelectedPreset('custom');
    setFilterOpen(false);
  };

  const activePresetLabel =
    RANGE_OPTIONS.find(o => o.value === selectedPreset)?.label || 'Last 3 Months';
  const formattedRangeText =
    appliedStart && appliedEnd
      ? `${formatDisplayDate(new Date(appliedStart + 'T00:00:00'))} – ${formatDisplayDate(new Date(appliedEnd + 'T00:00:00'))}`
      : activePresetLabel;

  // Period-aware chart series
  const chartSeries = useMemo(
    () => getChartSeries(selectedPreset, appliedStart, appliedEnd),
    [selectedPreset, appliedStart, appliedEnd]
  );
  const secondarySlice = sliceCountForPreset(selectedPreset, appliedStart, appliedEnd);
  const paymentOutcomeSeries = useMemo(
    () => mockPaymentOutcomeTrend.slice(-secondarySlice),
    [secondarySlice]
  );
  const trialVsPaidSeries = useMemo(
    () => mockTrialVsPaidTrend.slice(-secondarySlice),
    [secondarySlice]
  );

  // Lifetime KPI metrics (do not change when switching date filter)
  const totalBusinesses = tenants.length;
  const activeSubscriptions = tenantSubscriptions.filter(s => s.status === 'active').length;
  const trialBusinesses = tenants.filter(t => t.status === 'trial').length;
  const expiredBusinesses = tenants.filter(t => t.status === 'expired').length;
  const suspendedBusinesses = tenants.filter(t => t.status === 'suspended').length;
  const totalMrr = tenants.reduce((sum, t) => sum + (t.status === 'active' ? t.mrr : 0), 0);
  const totalRevenueLast12Months = mockRevenueChartData.reduce((sum, r) => sum + r.revenue, 0);
  const failedPayments = adminSubscriptionPayments.filter(p => p.status === 'failed');

  const newBusinessesCount = chartSeries.businesses.reduce((sum, r) => sum + r.newBusinesses, 0);
  const isPositiveGrowth = chartSeries.growthPercent >= 0;

  // Business Plans distribution (computed dynamically from active subscription records)
  const planDistribution = useMemo(() => {
    const counts: Record<BusinessPlanKey, number> = {
      basic_1m: 0,
      standard_3m: 0,
      premium_6m: 0,
      annual_1y: 0,
      three_year_3y: 0,
    };

    const latestByTenant = new Map<string, (typeof tenantSubscriptions)[number]>();
    tenantSubscriptions.forEach(sub => {
      if (!latestByTenant.has(sub.tenantId)) {
        latestByTenant.set(sub.tenantId, sub);
      }
    });

    latestByTenant.forEach(sub => {
      if (sub.status !== 'active') return;
      const key = classifySubscriptionPlan(sub);
      if (key) counts[key] += 1;
    });

    return BUSINESS_PLAN_CATEGORIES.map((category, idx) => ({
      key: category.key,
      name: category.name,
      value: counts[category.key],
      color: PLAN_COLORS[idx % PLAN_COLORS.length],
    }));
  }, [tenantSubscriptions]);

  const totalSubscribedBusinesses = useMemo(
    () => planDistribution.reduce((sum, item) => sum + item.value, 0),
    [planDistribution]
  );

  const paymentTotals = useMemo(
    () =>
      paymentOutcomeSeries.reduce(
        (acc, row) => ({
          succeeded: acc.succeeded + row.succeeded,
          failed: acc.failed + row.failed,
        }),
        { succeeded: 0, failed: 0 }
      ),
    [paymentOutcomeSeries]
  );

  const expiringSubscriptions = tenantSubscriptions.filter(
    s => s.status === 'trial' || s.status === 'past_due' || (s.renewalDate && s.renewalDate <= '2026-10-31')
  );
  const recentRegistrations = tenants.slice(0, 5);
  const recentPayments = adminSubscriptionPayments.slice(0, 5);
  const recentTickets = mockSupportTickets.slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Top Banner + Heading + Global Date-Range Filter + 4 Quick Actions */}
      <div className="flex flex-col gap-5 p-5 sm:p-6 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl shadow-xl border border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-semibold border border-indigo-500/30">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Platform SaaS Mission Control</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Admin Dashboard</h1>
            <p className="text-xs sm:text-sm text-slate-300">
              Real-time multi-tenant telemetry, recurring INR revenues, trials, and merchant health.
            </p>
          </div>

          {/* Global Date-Range Filter (Default: Last 3 Months) */}
          <div className="flex flex-col lg:items-end gap-1.5 shrink-0" ref={filterRef}>
            <div className="relative">
              <button
                type="button"
                onClick={() => setFilterOpen(prev => !prev)}
                aria-expanded={filterOpen}
                aria-haspopup="listbox"
                className="inline-flex items-center gap-2 px-3.5 py-2 bg-white/10 hover:bg-white/15 border border-white/15 rounded-xl text-xs font-semibold text-white transition-all cursor-pointer w-full sm:w-auto justify-between"
              >
                <span className="inline-flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-indigo-300 shrink-0" aria-hidden="true" />
                  <span>{activePresetLabel}</span>
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-300 transition-transform ${filterOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              {filterOpen && (
                <div
                  role="listbox"
                  aria-label="Global date range filter"
                  className="absolute right-0 top-full mt-2 w-72 sm:w-80 bg-white text-slate-900 border border-slate-200 rounded-2xl shadow-2xl p-3 z-40 animate-scale-in"
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-2 pb-1.5">
                    Select Date Range
                  </p>
                  <div className="space-y-0.5 max-h-60 overflow-y-auto scrollbar-thin">
                    {RANGE_OPTIONS.map(option => {
                      const isSelected = selectedPreset === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => handleSelectPreset(option.value)}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-primary-50 text-primary-700 font-bold'
                              : 'text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <span>{option.label}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-primary-600 shrink-0" aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>

                  {selectedPreset === 'custom' && (
                    <div className="mt-3 pt-3 border-t border-slate-100 space-y-3">
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label htmlFor="admin-from-date" className="block text-[11px] font-semibold text-slate-600 mb-1">
                            From Date
                          </label>
                          <input
                            id="admin-from-date"
                            type="date"
                            value={draftStart}
                            max={draftEnd || undefined}
                            onChange={e => {
                              setDraftStart(e.target.value);
                              setDateError('');
                            }}
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:border-primary-500"
                          />
                        </div>
                        <div>
                          <label htmlFor="admin-to-date" className="block text-[11px] font-semibold text-slate-600 mb-1">
                            To Date
                          </label>
                          <input
                            id="admin-to-date"
                            type="date"
                            value={draftEnd}
                            min={draftStart || undefined}
                            onChange={e => {
                              setDraftEnd(e.target.value);
                              setDateError('');
                            }}
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:border-primary-500"
                          />
                        </div>
                      </div>
                      {dateError && (
                        <p role="alert" className="text-[11px] font-medium text-rose-600">
                          {dateError}
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={handleApplyCustom}
                        className="w-full py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <p className="text-[11px] text-slate-300">
              Showing: <span className="font-semibold text-white">{formattedRangeText}</span>
            </p>
          </div>
        </div>

        {/* 4 Quick Actions (Preserved) */}
        <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-white/10">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
            Quick Actions:
          </span>
          <button
            type="button"
            onClick={() => setShowRegisterModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-600/30 transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Business</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/plans')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white/10 hover:bg-white/15 text-white rounded-xl text-xs font-semibold border border-white/15 transition-all cursor-pointer"
          >
            <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Create Subscription Plan</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/payments')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white/10 hover:bg-white/15 text-white rounded-xl text-xs font-semibold border border-white/15 transition-all cursor-pointer"
          >
            <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
            <span>View Payments</span>
          </button>
        </div>
      </div>

      {/* Exactly 8 KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatCard
          title="Total Businesses"
          value={totalBusinesses}
          subtitle="All registered stores."
          icon={Building2}
          iconColor="text-indigo-600"
          iconBg="bg-indigo-50 border-indigo-100"
          onClick={() => navigate('/admin/businesses')}
        />
        <StatCard
          title="Active Subscriptions"
          value={activeSubscriptions}
          subtitle="Currently paid subscriptions."
          icon={CreditCard}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-50 border-emerald-100"
          onClick={() => navigate('/admin/subscriptions')}
        />
        <StatCard
          title="Trial Businesses"
          value={trialBusinesses}
          subtitle="Businesses using 14-day free trials."
          icon={Clock}
          iconColor="text-amber-600"
          iconBg="bg-amber-50 border-amber-100"
          onClick={() => navigate('/admin/subscriptions')}
        />
        <StatCard
          title="Expired Businesses"
          value={expiredBusinesses}
          subtitle="Subscriptions requiring renewal."
          icon={AlertTriangle}
          iconColor="text-rose-600"
          iconBg="bg-rose-50 border-rose-100"
          onClick={() => navigate('/admin/subscriptions')}
        />
        <StatCard
          title="Suspended Businesses"
          value={suspendedBusinesses}
          subtitle="Suspended or paused accounts."
          icon={Ban}
          iconColor="text-slate-600"
          iconBg="bg-slate-100 border-slate-200"
          onClick={() => navigate('/admin/businesses')}
        />
        <StatCard
          title="Monthly MRR"
          value={formatINR(totalMrr)}
          change={mockPlatformStats.mrrGrowth}
          changePeriod="Monthly recurring revenue."
          icon={IndianRupee}
          iconColor="text-primary-600"
          iconBg="bg-primary-50 border-primary-100"
          onClick={() => navigate('/admin/reports')}
        />
        <StatCard
          title="Total Revenue"
          value={formatINR(totalRevenueLast12Months)}
          subtitle="Revenue collected in the last 12 months."
          icon={Wallet}
          iconColor="text-blue-600"
          iconBg="bg-blue-50 border-blue-100"
          onClick={() => navigate('/admin/payments')}
        />
        <StatCard
          title="Failed Payments"
          value={failedPayments.length}
          subtitle="Payments requiring attention."
          icon={AlertCircle}
          iconColor="text-red-600"
          iconBg="bg-red-50 border-red-100"
          onClick={() => navigate('/admin/payments')}
        />
      </div>

      {/* Failed Payment Alerts Banner (Preserved) */}
      {failedPayments.length > 0 && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <AlertCircle className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-rose-900">
                Failed Payment Alert: {failedPayments.length} recurring transaction{failedPayments.length > 1 ? 's' : ''} require attention
              </h4>
              <p className="text-[11px] text-rose-700 mt-0.5">
                {failedPayments[0].tenantName} ({formatINR(failedPayments[0].amount)}) — {failedPayments[0].failureReason}
              </p>
            </div>
          </div>
          <Button size="sm" variant="danger" onClick={() => navigate('/admin/payments')} className="shrink-0">
            Review Failed Payments
          </Button>
        </div>
      )}

      {/* Primary Charts Row: Monthly Revenue & New & Closed Businesses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Monthly Revenue</h3>
              <p className="text-xs text-slate-500">Money received from subscriptions each month.</p>
            </div>
            <span
              className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                isPositiveGrowth
                  ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                  : 'text-rose-700 bg-rose-50 border-rose-200'
              }`}
            >
              {isPositiveGrowth ? (
                <TrendingUp className="w-3 h-3" aria-hidden="true" />
              ) : (
                <TrendingDown className="w-3 h-3" aria-hidden="true" />
              )}
              {isPositiveGrowth ? `+${chartSeries.growthPercent}%` : `${chartSeries.growthPercent}%`}
            </span>
          </div>

          {chartSeries.revenue.length === 0 ? (
            <EmptyState title="No revenue data" description="No successful payments found for this date range." />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartSeries.revenue} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="mrrGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={val =>
                      val >= 100000 ? `₹${(val / 100000).toFixed(1)}L` : `₹${Math.round(val / 1000)}k`
                    }
                  />
                  <Tooltip
                    formatter={(val: any) => [formatINR(Number(val)), 'Revenue']}
                    contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px', border: 'none' }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#4f46e5" strokeWidth={2.5} fillOpacity={1} fill="url(#mrrGradient)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">New &amp; Closed Businesses</h3>
              <p className="text-xs text-slate-500">New businesses joining vs. businesses leaving.</p>
            </div>
            <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200">
              {newBusinessesCount} New Businesses
            </span>
          </div>

          {chartSeries.businesses.length === 0 ? (
            <EmptyState title="No business activity" description="No new or closed businesses for this date range." />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartSeries.businesses} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(val: any, name: any) => [`${val} businesses`, name]}
                    contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px', border: 'none' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="newBusinesses" name="New Businesses" fill="#6366f1" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="closedBusinesses" name="Closed Businesses" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Secondary Charts Row: Business Plans, Trial vs Paid Businesses, Payment Success vs Failure (All Preserved) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Business Plans */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Business Plans</h3>
            <p className="text-xs text-slate-500">Number of businesses using each subscription plan.</p>
          </div>
          {totalSubscribedBusinesses === 0 ? (
            <EmptyState
              title="No active subscriptions"
              description="No businesses are currently subscribed to these plans."
            />
          ) : (
            <div className="min-h-56 w-full flex flex-col justify-between gap-2">
              <div className="h-40 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={planDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={46}
                      outerRadius={70}
                      paddingAngle={3}
                      dataKey="value"
                      nameKey="name"
                    >
                      {planDistribution.map(entry => (
                        <Cell key={`plan-cell-${entry.key}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: any, name: any) => {
                        const count = Number(val) || 0;
                        return [`${count} ${count === 1 ? 'business' : 'businesses'}`, name];
                      }}
                      contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px', border: 'none' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-slate-600">
                {planDistribution.map(entry => (
                  <li key={entry.key} className="flex items-center justify-between gap-2 min-w-0">
                    <span className="inline-flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: entry.color }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{entry.name}</span>
                    </span>
                    <span className="font-semibold text-slate-900 tabular-nums shrink-0">
                      {entry.value}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Trial vs Paid Businesses (Preserved) */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Trial vs Paid Businesses</h3>
            <p className="text-xs text-slate-500">{activePresetLabel} account mix</p>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trialVsPaidSeries} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px', border: 'none' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="paid" name="Paid" stackId="a" fill="#4f46e5" />
                <Bar dataKey="trial" name="Trial" stackId="a" fill="#f59e0b" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Payment Success vs Failure (Preserved) */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Payment Success vs Failure</h3>
              <p className="text-xs text-slate-500">{activePresetLabel} collection rate</p>
            </div>
            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
              {paymentTotals.succeeded + paymentTotals.failed > 0
                ? `${Math.round((paymentTotals.succeeded / (paymentTotals.succeeded + paymentTotals.failed)) * 1000) / 10}%`
                : '0%'}
            </span>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={paymentOutcomeSeries} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px', border: 'none' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="succeeded" name="Succeeded" fill="#10b981" radius={[5, 5, 0, 0]} />
                <Bar dataKey="failed" name="Failed" fill="#f43f5e" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Business Registrations (Preserved) & Recent Business Activities (Renamed) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Recent Business Registrations</h3>
              <p className="text-xs text-slate-500">Newly onboarded store accounts</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin/businesses')}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {recentRegistrations.map(b => (
              <div key={b.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-slate-100 font-bold text-slate-700 flex items-center justify-center shrink-0 text-xs">
                    {b.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{b.name}</p>
                    <p className="text-[11px] text-slate-400 truncate">
                      <span className="font-mono text-slate-500">{formatBusinessId(b.id)}</span> • {b.ownerName} • {b.location}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusBadge
                    status={b.plan}
                    label={b.plan === 'starter' ? 'Basic Plan' : b.plan === 'growth' ? 'Standard Plan' : 'Premium Plan'}
                    size="sm"
                  />
                  <StatusBadge status={b.status} size="sm" withDot={false} />
                  <button
                    type="button"
                    onClick={() => navigate(`/admin/businesses/${b.id}`)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                    aria-label={`View details for ${b.name}`}
                  >
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary-600" aria-hidden="true" />
              <div>
                <h3 className="text-sm font-bold text-slate-900">Recent Business Activities</h3>
                <p className="text-xs text-slate-500">Latest updates from registered businesses.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin/subscriptions')}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {mockSubscriptionActivities.map(act => {
              const style = ACTIVITY_BADGE[act.status];
              return (
                <div key={act.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-slate-900">{act.businessName}</span>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold ${style.badge}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
                        {act.action}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{act.details}</p>
                    {act.plan && (
                      <p className="text-[10px] text-slate-400 mt-0.5">Plan: {act.plan}</p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    {typeof act.amount === 'number' && (
                      <span className="block text-xs font-bold text-slate-900">
                        {formatINR(act.amount)}
                      </span>
                    )}
                    <span className="text-[10px] text-slate-400">{act.timestamp}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Payments & Recent Support Tickets (All Preserved) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Recent Payments</h3>
              <p className="text-xs text-slate-500">Latest subscription billing collections</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin/payments')}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {recentPayments.map(p => (
              <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-slate-900 truncate">{p.tenantName}</span>
                    <span className="text-[10px] font-mono text-slate-400">{p.reference}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {p.date} • {p.planName} ({p.billingCycle})
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-bold text-xs text-slate-900 block">
                    {formatINR(p.amount)}
                  </span>
                  <StatusBadge status={p.status} size="sm" withDot={false} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <LifeBuoy className="w-4 h-4 text-primary-600" aria-hidden="true" />
              <div>
                <h3 className="text-sm font-bold text-slate-900">Recent Support Tickets</h3>
                <p className="text-xs text-slate-500">Latest business issues &amp; requests</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin/support')}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Open Desk</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {recentTickets.map(ticket => (
              <button
                key={ticket.id}
                type="button"
                onClick={() => navigate('/admin/support')}
                className="w-full py-3 flex items-start justify-between gap-3 text-left hover:bg-slate-50/70 rounded-xl px-2 -mx-2 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-mono font-semibold text-slate-500">
                      {ticket.ticketNumber}
                    </span>
                    <span className="text-xs font-bold text-slate-900 truncate">
                      {ticket.businessName}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 truncate mt-0.5">{ticket.subject}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {ticket.category} • Managed by Admin
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <StatusBadge status={ticket.status} label={ticket.statusLabel} size="sm" withDot={false} />
                  <span className="text-[10px] text-slate-400">{ticket.updatedAt}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Expiring & Trial Subscriptions (Preserved) */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-500" aria-hidden="true" />
            <h3 className="text-sm font-bold text-slate-900">Expiring &amp; Trial Subscriptions</h3>
          </div>
          <button
            type="button"
            onClick={() => navigate('/admin/subscriptions')}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
          >
            Manage Subscriptions →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {expiringSubscriptions.map(s => (
            <div
              key={s.id}
              onClick={() => navigate('/admin/subscriptions')}
              role="button"
              tabIndex={0}
              onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && navigate('/admin/subscriptions')}
              className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/70 hover:bg-slate-100/70 hover:border-slate-200 transition-colors flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 truncate">{s.tenantName}</p>
                <p className="text-[11px] text-slate-500 truncate">
                  {s.planName} • Renewal: {s.renewalDate}
                </p>
              </div>
              <StatusBadge status={s.status} size="sm" />
            </div>
          ))}
        </div>
      </div>

      {/* Shared Register New Business Modal */}
      <RegisterNewBusinessModal
        isOpen={showRegisterModal}
        onClose={() => setShowRegisterModal(false)}
      />
    </div>
  );
};

export default AdminDashboardPage;
