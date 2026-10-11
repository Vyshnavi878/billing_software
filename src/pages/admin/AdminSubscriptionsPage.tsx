import React, { useState, useMemo } from 'react';
import { CreditCard, Calendar, Check, Clock, AlertTriangle, RefreshCw } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  SearchInput, FilterDropdown, StatusBadge, DataTable,
  ResponsiveDataCard,
} from '../../components/ui';
import type { TenantSubscription, SubscriptionStatus } from '../../types';

export const AdminSubscriptionsPage: React.FC = () => {
  const { tenantSubscriptions } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Filters required by user:
  // Active, Trial, Past due, Expired, Cancelled, Suspended
  const statusOptions = [
    { label: 'All Subscriptions', value: 'all' },
    { label: 'Active', value: 'active' },
    { label: 'Trial', value: 'trial' },
    { label: 'Past due', value: 'past_due' },
    { label: 'Expired', value: 'expired' },
    { label: 'Cancelled', value: 'cancelled' },
    { label: 'Suspended', value: 'suspended' },
  ];

  const filteredSubscriptions = useMemo(() => {
    return tenantSubscriptions.filter(s => {
      const q = search.toLowerCase();
      const matchSearch =
        !search ||
        s.tenantName.toLowerCase().includes(q) ||
        s.planName.toLowerCase().includes(q);

      const matchStatus = statusFilter === 'all' || s.status === statusFilter;

      return matchSearch && matchStatus;
    });
  }, [tenantSubscriptions, search, statusFilter]);

  // Columns per user request:
  // - Business
  // - Plan
  // - Billing frequency
  // - Start date
  // - Renewal date
  // - Expiry date
  // - Status
  // - Amount
  const columns = [
    {
      key: 'tenantName',
      header: 'Business',
      sortable: true,
      render: (s: TenantSubscription) => (
        <span className="font-bold text-slate-900 text-xs block">{s.tenantName}</span>
      ),
    },
    {
      key: 'planName',
      header: 'Plan',
      sortable: true,
      render: (s: TenantSubscription) => (
        <span className="font-semibold text-slate-700 text-xs">{s.planName}</span>
      ),
    },
    {
      key: 'interval',
      header: 'Billing Frequency',
      sortable: true,
      render: (s: TenantSubscription) => (
        <span className="capitalize text-slate-600 font-medium text-xs">{s.interval}</span>
      ),
    },
    {
      key: 'startDate',
      header: 'Start Date',
      sortable: true,
      render: (s: TenantSubscription) => (
        <span className="text-slate-500 font-mono text-xs">{s.startDate}</span>
      ),
    },
    {
      key: 'renewalDate',
      header: 'Renewal Date',
      sortable: true,
      render: (s: TenantSubscription) => (
        <span className="text-slate-700 font-mono text-xs font-semibold">{s.renewalDate}</span>
      ),
    },
    {
      key: 'expiryDate',
      header: 'Expiry Date',
      sortable: true,
      render: (s: TenantSubscription) => (
        <span className="text-slate-500 font-mono text-xs">{s.expiryDate || s.renewalDate}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (s: TenantSubscription) => (
        <StatusBadge status={s.status} size="sm" />
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      sortable: true,
      align: 'right' as const,
      render: (s: TenantSubscription) => (
        <span className="font-bold text-slate-900 text-xs">
          ₹{s.amount.toLocaleString('en-IN')}/{s.interval === 'yearly' ? 'yr' : 'mo'}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-xl font-bold text-slate-900">Subscriptions Management</h1>
        <p className="text-xs text-slate-500 mt-1">
          Monitor recurring subscriptions, grace period dunning, and merchant billing contracts
        </p>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="flex-1">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search subscriptions by business name or plan..."
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FilterDropdown
            label="Status"
            options={statusOptions}
            selectedValue={statusFilter}
            onChange={setStatusFilter}
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
        <DataTable
          data={filteredSubscriptions}
          columns={columns}
          keyExtractor={s => s.id}
          pageSize={8}
          emptyTitle="No subscriptions match filter"
          emptyDescription="Try selecting a different status filter or resetting your search."
          onEmptyAction={() => {
            setSearch('');
            setStatusFilter('all');
          }}
          emptyActionLabel="Reset Filters"
          renderMobileCard={s => (
            <ResponsiveDataCard
              title={s.tenantName}
              subtitle={s.planName}
              badge={<StatusBadge status={s.status} size="sm" />}
              fields={[
                {
                  label: 'Billing',
                  value: `₹${s.amount.toLocaleString('en-IN')}/${s.interval === 'yearly' ? 'yr' : 'mo'}`,
                  highlight: true,
                },
                { label: 'Frequency', value: s.interval.toUpperCase() },
                { label: 'Renewal Date', value: s.renewalDate },
                { label: 'Expiry Date', value: s.expiryDate || s.renewalDate },
              ]}
            />
          )}
        />
      </div>
    </div>
  );
};

export default AdminSubscriptionsPage;
