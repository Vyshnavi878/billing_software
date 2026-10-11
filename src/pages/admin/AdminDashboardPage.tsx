import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2, DollarSign, Users, Activity,
  CreditCard, AlertTriangle, Clock, ArrowRight,
  TrendingUp, ShieldCheck, CheckCircle2, AlertCircle,
  ExternalLink,
} from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, Tooltip, CartesianGrid,
} from 'recharts';
import { useApp } from '../../context/AppContext';
import {
  StatCard, StatusBadge, DataTable, ResponsiveDataCard,
} from '../../components/ui';
import {
  mockPlatformStats, mockRevenueChartData, mockRegistrationsChartData,
} from '../../data/multiTenantData';
import type { Tenant, TenantSubscription, AdminSubscriptionPayment } from '../../types';

export const AdminDashboardPage: React.FC = () => {
  const {
    tenants, tenantSubscriptions, adminSubscriptionPayments,
    setCurrentTenant, setRole,
  } = useApp();
  const navigate = useNavigate();

  // Metrics calculation
  const totalBusinesses = tenants.length;
  const activeSubs = tenantSubscriptions.filter(s => s.status === 'active').length;
  const trialBusinesses = tenantSubscriptions.filter(s => s.status === 'trial').length;
  const expiredSubs = tenantSubscriptions.filter(s => s.status === 'expired' || s.status === 'past_due').length;
  const totalMrr = tenants.reduce((acc, t) => acc + (t.status === 'active' ? t.mrr : 0), 0);
  const failedPayments = adminSubscriptionPayments.filter(p => p.status === 'failed');

  // Expiring subscriptions (due in next 30 days)
  const expiringSubscriptions = tenantSubscriptions.filter(
    s => s.status === 'trial' || s.status === 'past_due' || (s.renewalDate && s.renewalDate <= '2026-10-31')
  );

  // Recent registrations
  const recentRegistrations = tenants.slice(0, 5);

  // Recent payments
  const recentPayments = adminSubscriptionPayments.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl shadow-xl border border-slate-800">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-semibold border border-indigo-500/30">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Platform SaaS Mission Control</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Platform Administrator Dashboard</h1>
          <p className="text-xs sm:text-sm text-slate-300">
            Real-time multi-tenant telemetry, subscription recurring revenues, and tenant lifecycle tracking.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/admin/businesses')}
            className="flex items-center gap-2 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-600/30 transition-all cursor-pointer"
          >
            <Building2 className="w-4 h-4" />
            <span>Manage Businesses</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/plans')}
            className="flex items-center gap-2 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold border border-slate-700 transition-all cursor-pointer"
          >
            <span>Subscription Plans</span>
          </button>
        </div>
      </div>

      {/* 6 Required Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
        <StatCard
          title="Total Businesses"
          value={totalBusinesses}
          subtitle="Registered accounts"
          icon={Building2}
          iconColor="text-indigo-600"
          iconBg="bg-indigo-50 border-indigo-100"
          onClick={() => navigate('/admin/businesses')}
        />
        <StatCard
          title="Active Subs"
          value={activeSubs}
          subtitle="Paid accounts"
          icon={CreditCard}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-50 border-emerald-100"
          onClick={() => navigate('/admin/subscriptions')}
        />
        <StatCard
          title="Trial Businesses"
          value={trialBusinesses}
          subtitle="14-day free trials"
          icon={Clock}
          iconColor="text-amber-600"
          iconBg="bg-amber-50 border-amber-100"
          onClick={() => navigate('/admin/subscriptions')}
        />
        <StatCard
          title="Expired / Past Due"
          value={expiredSubs}
          subtitle="Attention required"
          icon={AlertTriangle}
          iconColor="text-rose-600"
          iconBg="bg-rose-50 border-rose-100"
          onClick={() => navigate('/admin/subscriptions')}
        />
        <StatCard
          title="Monthly MRR"
          value={`₹${totalMrr.toLocaleString('en-IN')}`}
          change={mockPlatformStats.mrrGrowth}
          changePeriod="vs last month"
          icon={DollarSign}
          iconColor="text-blue-600"
          iconBg="bg-blue-50 border-blue-100"
        />
        <StatCard
          title="Failed Payments"
          value={failedPayments.length}
          subtitle="Dunning alerts"
          icon={AlertCircle}
          iconColor="text-red-600"
          iconBg="bg-red-50 border-red-100"
          onClick={() => navigate('/admin/payments')}
        />
      </div>

      {/* Failed Payment Alerts Banner if any failed */}
      {failedPayments.length > 0 && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-rose-900">
                Payment Collection Alert: {failedPayments.length} failed recurring transaction
              </h4>
              <p className="text-[11px] text-rose-700">
                {failedPayments[0].tenantName} (₹{failedPayments[0].amount.toLocaleString('en-IN')}) — {failedPayments[0].failureReason}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/admin/payments')}
            className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 shrink-0 cursor-pointer shadow-2xs"
          >
            Review Payments
          </button>
        </div>
      )}

      {/* Revenue & Registrations Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Subscription Revenue Chart */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Subscription MRR Trajectory</h3>
              <p className="text-xs text-slate-500">12-month platform recurring billing trend (INR)</p>
            </div>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              +14.8% YoY
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={mockRevenueChartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="mrrGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={val => `₹${val / 1000}k`}
                />
                <Tooltip
                  formatter={(val: any) => [`₹${Number(val).toLocaleString('en-IN')}`, 'MRR']}
                  contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#4f46e5" strokeWidth={2.5} fillOpacity={1} fill="url(#mrrGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* New Business Registrations Chart */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">New Business Registrations</h3>
              <p className="text-xs text-slate-500">Monthly merchant signups & onboarding volume</p>
            </div>
            <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200">
              24 Total Stores
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={mockRegistrationsChartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(val: any) => [`${val} businesses`, 'Signups']}
                  contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px' }}
                />
                <Bar dataKey="registrations" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Two Column Section: Recent Registrations & Recent Payments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Registrations */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Recent Business Registrations</h3>
              <p className="text-xs text-slate-500">Newly onboarded store tenants</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin/businesses')}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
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
                    <p className="text-[11px] text-slate-400 truncate">{b.ownerName} • {b.location}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusBadge status={b.plan} size="sm" />
                  <StatusBadge status={b.status} size="sm" withDot={false} />
                  <button
                    type="button"
                    onClick={() => navigate(`/admin/businesses/${b.id}`)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                    title="View details"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Subscription Payments */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Recent Subscription Payments</h3>
              <p className="text-xs text-slate-500">Platform billing collections</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin/payments')}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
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
                    ₹{p.amount.toLocaleString('en-IN')}
                  </span>
                  <StatusBadge status={p.status} size="sm" withDot={false} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Expiring Subscriptions Attention Section */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-500" />
            <h3 className="text-sm font-bold text-slate-900">Expiring & Trial Subscriptions</h3>
          </div>
          <button
            type="button"
            onClick={() => navigate('/admin/subscriptions')}
            className="text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            Manage Subscriptions →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {expiringSubscriptions.map(s => (
            <div key={s.id} className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/60 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 truncate">{s.tenantName}</p>
                <p className="text-[11px] text-slate-500 truncate">{s.planName} • Renewal: {s.renewalDate}</p>
              </div>
              <StatusBadge status={s.status} size="sm" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboardPage;
