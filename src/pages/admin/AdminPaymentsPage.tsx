import React, { useState, useMemo } from 'react';
import {
  Receipt, Download, Eye, CheckCircle2, AlertCircle,
  CreditCard, Search, X, Printer,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  SearchInput, FilterDropdown, StatusBadge, DataTable,
  ResponsiveDataCard,
} from '../../components/ui';
import type { AdminSubscriptionPayment } from '../../types';

export const AdminPaymentsPage: React.FC = () => {
  const { adminSubscriptionPayments, showToast } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Receipt modal state
  const [selectedReceipt, setSelectedReceipt] = useState<AdminSubscriptionPayment | null>(null);

  const statusOptions = [
    { label: 'All Payments', value: 'all' },
    { label: 'Succeeded', value: 'succeeded' },
    { label: 'Failed', value: 'failed' },
    { label: 'Pending', value: 'pending' },
  ];

  const filteredPayments = useMemo(() => {
    return adminSubscriptionPayments.filter(p => {
      const q = search.toLowerCase();
      const matchSearch =
        !search ||
        p.reference.toLowerCase().includes(q) ||
        p.tenantName.toLowerCase().includes(q) ||
        p.planName.toLowerCase().includes(q) ||
        p.method.toLowerCase().includes(q);

      const matchStatus = statusFilter === 'all' || p.status === statusFilter;

      return matchSearch && matchStatus;
    });
  }, [adminSubscriptionPayments, search, statusFilter]);

  const handleDownloadReceipt = (p: AdminSubscriptionPayment) => {
    showToast(`Subscription receipt for ${p.reference} downloaded`);
  };

  // Columns per user requirements:
  // - Payment reference
  // - Business
  // - Plan
  // - Amount
  // - Payment date
  // - Payment method
  // - Status
  // - Receipt action
  const columns = [
    {
      key: 'reference',
      header: 'Payment Reference',
      sortable: true,
      render: (p: AdminSubscriptionPayment) => (
        <span className="font-bold text-slate-900 font-mono text-xs">{p.reference}</span>
      ),
    },
    {
      key: 'tenantName',
      header: 'Business',
      sortable: true,
      render: (p: AdminSubscriptionPayment) => (
        <span className="font-semibold text-slate-800 text-xs">{p.tenantName}</span>
      ),
    },
    {
      key: 'planName',
      header: 'Plan',
      sortable: true,
      render: (p: AdminSubscriptionPayment) => (
        <span className="text-slate-600 text-xs">{p.planName}</span>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      sortable: true,
      align: 'right' as const,
      render: (p: AdminSubscriptionPayment) => (
        <span className="font-bold text-slate-900 text-xs">
          ₹{p.amount.toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      key: 'date',
      header: 'Payment Date',
      sortable: true,
      render: (p: AdminSubscriptionPayment) => (
        <span className="text-slate-500 font-mono text-xs">{p.date}</span>
      ),
    },
    {
      key: 'method',
      header: 'Payment Method',
      render: (p: AdminSubscriptionPayment) => (
        <span className="uppercase text-[11px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
          {p.method.replace('_', ' ')}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (p: AdminSubscriptionPayment) => (
        <StatusBadge status={p.status} size="sm" />
      ),
    },
    {
      key: 'actions',
      header: 'Receipt Action',
      align: 'right' as const,
      render: (p: AdminSubscriptionPayment) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedReceipt(p)}
            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            title="View Receipt"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handleDownloadReceipt(p)}
            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            title="Download PDF"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-xl font-bold text-slate-900">Subscription Payments</h1>
        <p className="text-xs text-slate-500 mt-1">
          Platform-level billing collection history for multi-tenant SaaS subscriptions (separate from store customer bills)
        </p>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="flex-1">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search by payment reference, business name, or plan..."
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FilterDropdown
            label="Payment Status"
            options={statusOptions}
            selectedValue={statusFilter}
            onChange={setStatusFilter}
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
        <DataTable
          data={filteredPayments}
          columns={columns}
          keyExtractor={p => p.id}
          pageSize={8}
          emptyTitle="No subscription payments found"
          emptyDescription="No records match your selected criteria."
          onEmptyAction={() => {
            setSearch('');
            setStatusFilter('all');
          }}
          emptyActionLabel="Clear Filters"
          renderMobileCard={p => (
            <ResponsiveDataCard
              title={p.tenantName}
              subtitle={p.reference}
              badge={<StatusBadge status={p.status} size="sm" />}
              fields={[
                { label: 'Amount', value: `₹${p.amount.toLocaleString('en-IN')}`, highlight: true },
                { label: 'Date', value: p.date },
                { label: 'Plan', value: p.planName },
                { label: 'Method', value: p.method.toUpperCase() },
              ]}
              actions={
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedReceipt(p)}
                    className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
                  >
                    View Receipt
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadReceipt(p)}
                    className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                  >
                    Download
                  </button>
                </div>
              }
            />
          )}
        />
      </div>

      {/* Receipt View Modal */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-md w-full p-6 animate-scale-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-indigo-600" />
                <h3 className="font-bold text-slate-900 text-sm">Subscription Tax Receipt</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="py-4 space-y-4 text-xs">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Receipt Ref</span>
                  <span className="font-mono font-bold text-slate-900">{selectedReceipt.reference}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Business Subscriber</span>
                  <span className="font-bold text-slate-900">{selectedReceipt.tenantName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Plan Tier</span>
                  <span className="font-semibold text-indigo-700">{selectedReceipt.planName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Billing Date</span>
                  <span className="font-mono text-slate-700">{selectedReceipt.date}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Payment Channel</span>
                  <span className="uppercase font-semibold text-slate-800">{selectedReceipt.method}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-200">
                  <span className="font-bold text-slate-800">Total Billed</span>
                  <span className="font-bold text-base text-slate-900">₹{selectedReceipt.amount.toLocaleString('en-IN')}</span>
                </div>
              </div>

              {selectedReceipt.failureReason && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                  <strong>Declined Reason:</strong> {selectedReceipt.failureReason}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="btn-secondary text-xs py-2 px-4"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => handleDownloadReceipt(selectedReceipt)}
                className="btn-primary text-xs py-2 px-4 shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPaymentsPage;
