import React, { useState, useMemo } from 'react';
import {
  Tag, Plus, Edit2, CheckCircle2, Clock, X,
  Percent, DollarSign, Copy,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  SearchInput, FilterDropdown, StatusBadge, DataTable,
  ResponsiveDataCard,
} from '../../components/ui';
import type { AdminCoupon } from '../../types';

export const AdminCouponsPage: React.FC = () => {
  const { adminCoupons, addCoupon, updateCoupon, toggleCouponStatus, showToast } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<AdminCoupon | null>(null);

  // Form Fields
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState<number>(20);
  const [validFrom, setValidFrom] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [usageLimit, setUsageLimit] = useState<number>(100);
  const [applicablePlans, setApplicablePlans] = useState<string[]>(['growth', 'enterprise']);
  const [description, setDescription] = useState('');
  const [couponStatus, setCouponStatus] = useState<'active' | 'inactive'>('active');

  const filteredCoupons = useMemo(() => {
    return adminCoupons.filter(c => {
      const q = search.toLowerCase();
      const matchSearch =
        !search ||
        c.code.toLowerCase().includes(q) ||
        (c.description && c.description.toLowerCase().includes(q));

      const matchStatus = statusFilter === 'all' || c.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [adminCoupons, search, statusFilter]);

  const handleOpenAddModal = () => {
    setEditingCoupon(null);
    setCode('');
    setDiscountType('percentage');
    setDiscountValue(20);
    setValidFrom(new Date().toISOString().slice(0, 10));
    setValidUntil(new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10));
    setUsageLimit(100);
    setApplicablePlans(['starter', 'growth', 'enterprise']);
    setDescription('');
    setCouponStatus('active');
    setShowModal(true);
  };

  const handleOpenEditModal = (c: AdminCoupon) => {
    setEditingCoupon(c);
    setCode(c.code);
    setDiscountType(c.discountType);
    setDiscountValue(c.discountValue);
    setValidFrom(c.validFrom);
    setValidUntil(c.validUntil);
    setUsageLimit(c.usageLimit);
    setApplicablePlans(c.applicablePlans);
    setDescription(c.description || '');
    setCouponStatus(c.status === 'expired' ? 'inactive' : c.status);
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      showToast('Coupon code is required', 'error');
      return;
    }

    if (editingCoupon) {
      updateCoupon({
        ...editingCoupon,
        code: code.trim().toUpperCase(),
        discountType,
        discountValue: Number(discountValue),
        validFrom,
        validUntil,
        usageLimit: Number(usageLimit),
        applicablePlans,
        description,
        status: couponStatus,
      });
    } else {
      addCoupon({
        code: code.trim().toUpperCase(),
        discountType,
        discountValue: Number(discountValue),
        validFrom,
        validUntil,
        usageLimit: Number(usageLimit),
        applicablePlans,
        description,
        status: couponStatus,
      });
    }

    setShowModal(false);
  };

  const handleCopyCode = (cCode: string) => {
    navigator.clipboard?.writeText(cCode);
    showToast(`Coupon code "${cCode}" copied to clipboard`);
  };

  const columns = [
    {
      key: 'code',
      header: 'Coupon Code',
      sortable: true,
      render: (c: AdminCoupon) => (
        <div className="flex items-center gap-2">
          <span className="font-mono font-bold text-xs text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-2.5 py-1 rounded-lg">
            {c.code}
          </span>
          <button
            type="button"
            onClick={() => handleCopyCode(c.code)}
            className="p-1 text-slate-400 hover:text-slate-700 rounded transition-colors"
            title="Copy code"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
    {
      key: 'discountValue',
      header: 'Discount',
      sortable: true,
      render: (c: AdminCoupon) => (
        <span className="font-bold text-slate-900 text-xs">
          {c.discountType === 'percentage' ? `${c.discountValue}% OFF` : `₹${c.discountValue} FLAT OFF`}
        </span>
      ),
    },
    {
      key: 'usageLimit',
      header: 'Usage Limit',
      render: (c: AdminCoupon) => (
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] text-slate-500 font-medium">
            <span>{c.usedCount} used</span>
            <span>of {c.usageLimit}</span>
          </div>
          <div className="w-24 h-1.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-indigo-600 rounded-full"
              style={{ width: `${Math.min(100, (c.usedCount / c.usageLimit) * 100)}%` }}
            />
          </div>
        </div>
      ),
    },
    {
      key: 'validDates',
      header: 'Validity Period',
      render: (c: AdminCoupon) => (
        <span className="text-slate-500 font-mono text-xs">
          {c.validFrom} to {c.validUntil}
        </span>
      ),
    },
    {
      key: 'applicablePlans',
      header: 'Applicable Plans',
      render: (c: AdminCoupon) => (
        <span className="capitalize text-slate-600 text-xs">
          {c.applicablePlans.join(', ')}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'State',
      sortable: true,
      render: (c: AdminCoupon) => <StatusBadge status={c.status} size="sm" />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right' as const,
      render: (c: AdminCoupon) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => handleOpenEditModal(c)}
            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            title="Edit Coupon"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => toggleCouponStatus(c.id)}
            className={`px-2 py-1 text-[11px] font-semibold rounded-lg border transition-colors cursor-pointer ${
              c.status === 'active'
                ? 'text-rose-600 bg-rose-50 border-rose-200 hover:bg-rose-100'
                : 'text-emerald-600 bg-emerald-50 border-emerald-200 hover:bg-emerald-100'
            }`}
          >
            {c.status === 'active' ? 'Deactivate' : 'Activate'}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Promotional Coupons</h1>
          <p className="text-xs text-slate-500 mt-1">
            Create discount vouchers and campaign codes for merchant subscription acquisition
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenAddModal}
          className="btn-primary text-xs py-2 px-4 shadow-sm shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Create Coupon</span>
        </button>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="flex-1">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search coupons by code or campaign..."
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FilterDropdown
            label="Coupon State"
            options={[
              { label: 'All Coupons', value: 'all' },
              { label: 'Active', value: 'active' },
              { label: 'Inactive', value: 'inactive' },
              { label: 'Expired', value: 'expired' },
            ]}
            selectedValue={statusFilter}
            onChange={setStatusFilter}
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
        <DataTable
          data={filteredCoupons}
          columns={columns}
          keyExtractor={c => c.id}
          pageSize={8}
          emptyTitle="No coupons found"
          emptyDescription="Create your first subscription promotion code to incentivize store signups."
          renderMobileCard={c => (
            <ResponsiveDataCard
              title={c.code}
              subtitle={c.description}
              badge={<StatusBadge status={c.status} size="sm" />}
              fields={[
                {
                  label: 'Discount',
                  value: c.discountType === 'percentage' ? `${c.discountValue}% OFF` : `₹${c.discountValue} OFF`,
                  highlight: true,
                },
                { label: 'Usage', value: `${c.usedCount} of ${c.usageLimit}` },
                { label: 'Valid Until', value: c.validUntil },
                { label: 'Plans', value: c.applicablePlans.join(', ') },
              ]}
              actions={
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenEditModal(c)}
                    className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-slate-200 text-slate-700"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleCouponStatus(c.id)}
                    className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-indigo-50 text-indigo-700"
                  >
                    Toggle State
                  </button>
                </div>
              }
            />
          )}
        />
      </div>

      {/* Coupon Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-md w-full p-6 animate-scale-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">
                {editingCoupon ? `Edit Coupon "${editingCoupon.code}"` : 'Create Coupon Code'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Coupon Code *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. DIWALI30"
                  value={code}
                  onChange={e => setCode(e.target.value.toUpperCase())}
                  className="input-base py-2 text-xs font-mono font-bold uppercase"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Discount Type</label>
                  <select
                    value={discountType}
                    onChange={e => setDiscountType(e.target.value as any)}
                    className="input-base py-2 text-xs"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Flat Amount (₹)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Discount Value *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={discountValue}
                    onChange={e => setDiscountValue(Number(e.target.value))}
                    className="input-base py-2 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Valid From</label>
                  <input
                    type="date"
                    required
                    value={validFrom}
                    onChange={e => setValidFrom(e.target.value)}
                    className="input-base py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Valid Until</label>
                  <input
                    type="date"
                    required
                    value={validUntil}
                    onChange={e => setValidUntil(e.target.value)}
                    className="input-base py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Usage Limit</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={usageLimit}
                    onChange={e => setUsageLimit(Number(e.target.value))}
                    className="input-base py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Status</label>
                  <select
                    value={couponStatus}
                    onChange={e => setCouponStatus(e.target.value as any)}
                    className="input-base py-2 text-xs"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Campaign Description</label>
                <textarea
                  rows={2}
                  placeholder="Internal marketing note"
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="input-base py-2 text-xs resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-secondary text-xs py-2 px-4"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary text-xs py-2 px-4">
                  {editingCoupon ? 'Save Changes' : 'Create Coupon'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCouponsPage;
