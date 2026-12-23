import React, { useState, useMemo, useEffect } from 'react';
import {
  Plus, Edit2, Eye, X, Copy, AlertCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  SearchInput, FilterDropdown, StatusBadge, DataTable, Pagination,
  ResponsiveDataCard, ExportButton, Modal, Button,
} from '../../components/ui';
import { formatIsoDate } from '../../data/subscriptionPlanCatalog';
import type { AdminCoupon } from '../../types';

type DerivedCouponStatus = 'active' | 'inactive' | 'expired' | 'exhausted';

type DerivedCoupon = AdminCoupon & {
  effectiveStatus: DerivedCouponStatus;
};

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

interface PaginatedCouponsResponse {
  items: DerivedCoupon[];
  page: number;
  pageSize: number;
  totalRecords: number;
  totalPages: number;
}

/**
 * Mirrors a server-side paginated coupons endpoint contract.
 * Replace this body with a FastAPI fetch call when the backend API is connected.
 */
const queryPaginatedCoupons = (
  filtered: DerivedCoupon[],
  page: number,
  pageSize: number
): PaginatedCouponsResponse => {
  const totalRecords = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    items: filtered.slice(start, start + pageSize),
    page: safePage,
    pageSize,
    totalRecords,
    totalPages,
  };
};

const resolveCouponStatus = (coupon: AdminCoupon, todayIso: string): DerivedCouponStatus => {
  if (coupon.validUntil && coupon.validUntil < todayIso) {
    return 'expired';
  }
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    return 'exhausted';
  }
  if (coupon.status === 'inactive') {
    return 'inactive';
  }
  return 'active';
};

export const AdminCouponsPage: React.FC = () => {
  const {
    adminCoupons,
    subscriptionPlans,
    addCoupon,
    updateCoupon,
    toggleCouponStatus,
    showToast,
  } = useApp();

  const todayIso = useMemo(() => formatIsoDate(new Date()), []);

  const activePlans = useMemo(
    () => subscriptionPlans.filter(p => (p.status || 'active') === 'active'),
    [subscriptionPlans]
  );

  const planById = useMemo(
    () => new Map(subscriptionPlans.map(p => [p.id, p])),
    [subscriptionPlans]
  );

  const formatPlanOptionLabel = (plan: (typeof subscriptionPlans)[number]) => {
    return plan.durationLabel ? `${plan.name} – ${plan.durationLabel}` : plan.name;
  };

  const formatApplicablePlans = (planIds: string[]): string => {
    if (!planIds || planIds.length === 0) return 'None';
    if (
      activePlans.length > 0 &&
      activePlans.every(ap => planIds.includes(ap.id))
    ) {
      return 'All Plans';
    }
    return planIds
      .map(id => {
        const plan = planById.get(id);
        return plan ? formatPlanOptionLabel(plan) : id;
      })
      .join(', ');
  };

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Reset pagination to page 1 whenever search, status filter, or page size changes.
  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, pageSize]);

  // Modal States
  const [showModal, setShowModal] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<DerivedCoupon | null>(null);
  const [viewCoupon, setViewCoupon] = useState<DerivedCoupon | null>(null);

  // Form Fields
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState<string>('20');
  const [maxDiscountAmount, setMaxDiscountAmount] = useState<string>('');
  const [minPurchaseAmount, setMinPurchaseAmount] = useState<string>('');
  const [validFrom, setValidFrom] = useState(todayIso);
  const [validUntil, setValidUntil] = useState('');
  const [usageLimit, setUsageLimit] = useState<string>('');
  const [usagePerBusiness, setUsagePerBusiness] = useState<string>('');
  const [applicablePlans, setApplicablePlans] = useState<string[]>([]);
  const [couponStatus, setCouponStatus] = useState<'active' | 'inactive'>('active');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const derivedCoupons = useMemo<DerivedCoupon[]>(
    () =>
      adminCoupons.map(c => ({
        ...c,
        effectiveStatus: resolveCouponStatus(c, todayIso),
      })),
    [adminCoupons, todayIso]
  );

  const filteredCoupons = useMemo(() => {
    return derivedCoupons.filter(c => {
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        c.code.toLowerCase().includes(q) ||
        (c.description && c.description.toLowerCase().includes(q)) ||
        formatApplicablePlans(c.applicablePlans).toLowerCase().includes(q);

      const matchStatus = statusFilter === 'all' || c.effectiveStatus === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [derivedCoupons, search, statusFilter, activePlans, planById]);

  const paginatedCoupons = useMemo(
    () => queryPaginatedCoupons(filteredCoupons, currentPage, pageSize),
    [filteredCoupons, currentPage, pageSize]
  );

  const allActiveSelected =
    activePlans.length > 0 && activePlans.every(p => applicablePlans.includes(p.id));

  const toggleAllPlans = () => {
    if (allActiveSelected) {
      setApplicablePlans([]);
    } else {
      setApplicablePlans(activePlans.map(p => p.id));
    }
    setErrors(prev => ({ ...prev, applicablePlans: '' }));
  };

  const togglePlanSelection = (planId: string) => {
    setApplicablePlans(prev =>
      prev.includes(planId) ? prev.filter(id => id !== planId) : [...prev, planId]
    );
    setErrors(prev => ({ ...prev, applicablePlans: '' }));
  };

  const handleOpenAddModal = () => {
    setEditingCoupon(null);
    setCode('');
    setDescription('');
    setDiscountType('percentage');
    setDiscountValue('20');
    setMaxDiscountAmount('');
    setMinPurchaseAmount('');
    setValidFrom(todayIso);
    const plus60 = new Date();
    plus60.setDate(plus60.getDate() + 60);
    setValidUntil(formatIsoDate(plus60));
    setUsageLimit('');
    setUsagePerBusiness('');
    setApplicablePlans(activePlans.map(p => p.id));
    setCouponStatus('active');
    setErrors({});
    setShowModal(true);
  };

  const handleOpenEditModal = (c: DerivedCoupon) => {
    setEditingCoupon(c);
    setCode(c.code);
    setDescription(c.description || '');
    setDiscountType(c.discountType);
    setDiscountValue(String(c.discountValue));
    setMaxDiscountAmount(
      typeof c.maxDiscountAmount === 'number' ? String(c.maxDiscountAmount) : ''
    );
    setMinPurchaseAmount(
      typeof c.minPurchaseAmount === 'number' ? String(c.minPurchaseAmount) : ''
    );
    setValidFrom(c.validFrom);
    setValidUntil(c.validUntil);
    setUsageLimit(c.usageLimit !== null ? String(c.usageLimit) : '');
    setUsagePerBusiness(
      typeof c.usagePerBusiness === 'number' ? String(c.usagePerBusiness) : ''
    );
    setApplicablePlans(c.applicablePlans.filter(id => activePlans.some(p => p.id === id)));
    setCouponStatus(c.status === 'inactive' ? 'inactive' : 'active');
    setErrors({});
    setShowModal(true);
  };

  const validateForm = (): Record<string, string> => {
    const errs: Record<string, string> = {};
    const cleanCode = code.trim().toUpperCase();

    if (!cleanCode) {
      errs.code = 'Coupon code is required.';
    } else {
      const duplicate = adminCoupons.some(
        c => c.id !== editingCoupon?.id && c.code.trim().toUpperCase() === cleanCode
      );
      if (duplicate) {
        errs.code = `Coupon code "${cleanCode}" already exists (case-insensitive).`;
      }
    }

    const discVal = Number(discountValue);
    if (discountValue.trim() === '' || !Number.isFinite(discVal) || discVal <= 0) {
      errs.discountValue = 'Discount value must be greater than zero.';
    } else if (discountType === 'percentage' && discVal > 100) {
      errs.discountValue = 'Percentage discount cannot exceed 100%.';
    }

    const minPurchase =
      minPurchaseAmount.trim() !== '' ? Number(minPurchaseAmount) : undefined;
    if (minPurchase !== undefined && (!Number.isFinite(minPurchase) || minPurchase < 0)) {
      errs.minPurchaseAmount = 'Minimum purchase amount must be 0 or greater.';
    }

    if (discountType === 'percentage' && maxDiscountAmount.trim() !== '') {
      const maxDisc = Number(maxDiscountAmount);
      if (!Number.isFinite(maxDisc) || maxDisc <= 0) {
        errs.maxDiscountAmount = 'Maximum discount amount must be greater than zero.';
      }
    }

    if (discountType === 'fixed' && Number.isFinite(discVal) && discVal > 0) {
      if (minPurchase !== undefined && minPurchase > 0 && discVal > minPurchase) {
        errs.discountValue = `Flat discount (₹${discVal}) cannot exceed minimum purchase amount (₹${minPurchase}).`;
      }
      const selectedPlanPrices = applicablePlans
        .map(id => {
          const p = planById.get(id);
          return p ? (typeof p.price === 'number' ? p.price : p.priceMonthly) : undefined;
        })
        .filter((v): v is number => typeof v === 'number');
      if (selectedPlanPrices.length > 0) {
        const minPlanPrice = Math.min(...selectedPlanPrices);
        if (discVal > minPlanPrice) {
          errs.discountValue = `Flat discount (₹${discVal}) exceeds the lowest selected plan price (₹${minPlanPrice.toLocaleString('en-IN')}).`;
        }
      }
    }

    if (!validFrom) errs.validFrom = 'Valid From date is required.';
    if (!validUntil) errs.validUntil = 'Valid Until date is required.';
    if (validFrom && validUntil && validUntil <= validFrom) {
      errs.validUntil = 'Valid Until date must be later than Valid From date.';
    }

    if (usageLimit.trim() !== '') {
      const ul = Number(usageLimit);
      if (!Number.isInteger(ul) || ul <= 0) {
        errs.usageLimit = 'Total usage limit must be a positive whole number.';
      } else if (editingCoupon && ul < editingCoupon.usedCount) {
        errs.usageLimit = `Cannot set usage limit below current redemptions (${editingCoupon.usedCount}).`;
      }
    }

    if (usagePerBusiness.trim() !== '') {
      const upb = Number(usagePerBusiness);
      if (!Number.isInteger(upb) || upb <= 0) {
        errs.usagePerBusiness = 'Usage per business must be a positive whole number.';
      }
    }

    const validSelectedPlans = applicablePlans.filter(id =>
      activePlans.some(p => p.id === id)
    );
    if (validSelectedPlans.length === 0) {
      errs.applicablePlans = 'Select at least one active subscription plan.';
    }

    return errs;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateForm();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      showToast('Please fix the highlighted coupon validation errors.', 'error');
      return;
    }

    const parsedUsageLimit = usageLimit.trim() !== '' ? Number(usageLimit) : null;
    const parsedMaxDiscount =
      discountType === 'percentage' && maxDiscountAmount.trim() !== ''
        ? Number(maxDiscountAmount)
        : undefined;
    const parsedMinPurchase =
      minPurchaseAmount.trim() !== '' ? Number(minPurchaseAmount) : undefined;
    const parsedUsagePerBusiness =
      usagePerBusiness.trim() !== '' ? Number(usagePerBusiness) : undefined;
    const validSelectedPlans = applicablePlans.filter(id =>
      activePlans.some(p => p.id === id)
    );

    const basePayload = {
      code: code.trim().toUpperCase(),
      discountType,
      discountValue: Number(discountValue),
      maxDiscountAmount: parsedMaxDiscount,
      minPurchaseAmount: parsedMinPurchase,
      validFrom,
      validUntil,
      usageLimit: parsedUsageLimit,
      usagePerBusiness: parsedUsagePerBusiness,
      applicablePlans: validSelectedPlans,
      description: description.trim() || undefined,
      status: couponStatus,
    };

    if (editingCoupon) {
      updateCoupon({
        ...editingCoupon,
        ...basePayload,
      });
    } else {
      addCoupon(basePayload);
    }

    setShowModal(false);
  };

  const handleCopyCode = (cCode: string) => {
    navigator.clipboard?.writeText(cCode);
    showToast(`Coupon code "${cCode}" copied to clipboard`);
  };

  const getStatusBadgeProps = (status: DerivedCouponStatus) => {
    if (status === 'exhausted') return { status: 'warning', label: 'Exhausted' };
    if (status === 'expired') return { status: 'expired', label: 'Expired' };
    if (status === 'inactive') return { status: 'inactive', label: 'Inactive' };
    return { status: 'active', label: 'Active' };
  };

  const columns = [
    {
      key: 'code',
      header: 'Coupon Code',
      sortable: true,
      render: (c: DerivedCoupon) => (
        <div className="flex items-center gap-2">
          <span className="font-mono font-bold text-xs text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-2.5 py-1 rounded-lg">
            {c.code}
          </span>
          <button
            type="button"
            onClick={() => handleCopyCode(c.code)}
            className="p-1 text-slate-400 hover:text-slate-700 rounded transition-colors cursor-pointer"
            title="Copy code"
            aria-label={`Copy coupon ${c.code}`}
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
      render: (c: DerivedCoupon) => (
        <div>
          <span className="font-bold text-slate-900 text-xs block">
            {c.discountType === 'percentage'
              ? `${c.discountValue}% OFF`
              : `₹${c.discountValue.toLocaleString('en-IN')} FLAT OFF`}
          </span>
          {c.discountType === 'percentage' && typeof c.maxDiscountAmount === 'number' && (
            <span className="text-[10px] text-slate-400">
              Max ₹{c.maxDiscountAmount.toLocaleString('en-IN')}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'usageLimit',
      header: 'Usage Limit',
      render: (c: DerivedCoupon) => (
        <div className="space-y-1">
          <div className="text-[11px] text-slate-600 font-medium">
            {c.usageLimit !== null
              ? `${c.usedCount} / ${c.usageLimit} used`
              : `${c.usedCount} used (Unlimited)`}
          </div>
          {c.usageLimit !== null && (
            <div className="w-24 h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  c.usedCount >= c.usageLimit ? 'bg-amber-500' : 'bg-indigo-600'
                }`}
                style={{ width: `${Math.min(100, (c.usedCount / c.usageLimit) * 100)}%` }}
              />
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'validDates',
      header: 'Validity Period',
      render: (c: DerivedCoupon) => (
        <span className="text-slate-500 font-mono text-xs">
          {c.validFrom} to {c.validUntil}
        </span>
      ),
    },
    {
      key: 'applicablePlans',
      header: 'Applicable Plans',
      render: (c: DerivedCoupon) => (
        <span className="text-slate-600 text-xs max-w-[200px] block truncate" title={formatApplicablePlans(c.applicablePlans)}>
          {formatApplicablePlans(c.applicablePlans)}
        </span>
      ),
    },
    {
      key: 'effectiveStatus',
      header: 'State',
      sortable: true,
      render: (c: DerivedCoupon) => {
        const badge = getStatusBadgeProps(c.effectiveStatus);
        return <StatusBadge status={badge.status} label={badge.label} size="sm" />;
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right' as const,
      render: (c: DerivedCoupon) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => setViewCoupon(c)}
            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            title="View Details"
            aria-label={`View details for ${c.code}`}
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handleOpenEditModal(c)}
            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            title="Edit Coupon"
            aria-label={`Edit ${c.code}`}
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          {c.effectiveStatus === 'active' && (
            <button
              type="button"
              onClick={() => toggleCouponStatus(c.id)}
              className="px-2 py-1 text-[11px] font-semibold rounded-lg border text-rose-600 bg-rose-50 border-rose-200 hover:bg-rose-100 transition-colors cursor-pointer"
            >
              Deactivate
            </button>
          )}
          {c.effectiveStatus === 'inactive' && (
            <button
              type="button"
              onClick={() => toggleCouponStatus(c.id)}
              className="px-2 py-1 text-[11px] font-semibold rounded-lg border text-emerald-600 bg-emerald-50 border-emerald-200 hover:bg-emerald-100 transition-colors cursor-pointer"
            >
              Activate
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
          <h1 className="text-xl font-bold text-slate-900">Promotional Coupons</h1>
          <p className="text-xs text-slate-500 mt-1">
            Create discount vouchers and campaign codes for merchant subscription acquisition
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <ExportButton
            size="md"
            getExportOptions={() => ({
              title: 'Coupons & Offers Report',
              fileBaseName: 'coupons-offers',
              sheetName: 'Coupons',
              subtitle: 'Promotional discount vouchers matching active filters.',
              orientation: 'landscape',
              filters: [
                { label: 'Status', value: statusFilter === 'all' ? 'All Coupons' : statusFilter },
                ...(search.trim() ? [{ label: 'Search', value: search.trim() }] : []),
              ],
              rows: filteredCoupons,
              columns: [
                { header: 'Coupon Code', accessor: c => c.code, width: 18 },
                { header: 'Discount Type', accessor: c => c.discountType, type: 'status', width: 15 },
                {
                  header: 'Discount Value',
                  accessor: c =>
                    c.discountType === 'percentage'
                      ? `${c.discountValue}%`
                      : `₹${c.discountValue.toLocaleString('en-IN')}`,
                  width: 16,
                },
                {
                  header: 'Usage',
                  accessor: c =>
                    c.usageLimit !== null
                      ? `${c.usedCount} / ${c.usageLimit} used`
                      : `${c.usedCount} used`,
                  width: 18,
                },
                { header: 'Valid From', accessor: c => c.validFrom, type: 'date', width: 14 },
                { header: 'Valid Until', accessor: c => c.validUntil, type: 'date', width: 14 },
                {
                  header: 'Applicable Plans',
                  accessor: c => formatApplicablePlans(c.applicablePlans),
                  width: 30,
                },
                { header: 'Coupon Status', accessor: c => c.effectiveStatus, type: 'status', width: 14 },
              ],
            })}
          />
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="btn-primary text-xs py-2 px-4 shadow-sm shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Create Coupon</span>
          </button>
        </div>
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
              { label: 'Exhausted', value: 'exhausted' },
            ]}
            selectedValue={statusFilter}
            onChange={setStatusFilter}
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
        <DataTable
          data={paginatedCoupons.items}
          columns={columns}
          keyExtractor={c => c.id}
          enablePagination={false}
          emptyTitle="No coupons found"
          emptyDescription="Create your first subscription promotion code to incentivize store signups."
          renderMobileCard={c => {
            const badge = getStatusBadgeProps(c.effectiveStatus);
            return (
              <ResponsiveDataCard
                title={c.code}
                subtitle={c.description}
                badge={<StatusBadge status={badge.status} label={badge.label} size="sm" />}
                fields={[
                  {
                    label: 'Discount',
                    value:
                      c.discountType === 'percentage'
                        ? `${c.discountValue}% OFF`
                        : `₹${c.discountValue.toLocaleString('en-IN')} OFF`,
                    highlight: true,
                  },
                  {
                    label: 'Usage',
                    value:
                      c.usageLimit !== null
                        ? `${c.usedCount} / ${c.usageLimit} used`
                        : `${c.usedCount} used`,
                  },
                  { label: 'Valid Until', value: c.validUntil },
                  { label: 'Plans', value: formatApplicablePlans(c.applicablePlans) },
                ]}
                actions={
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setViewCoupon(c)}
                      className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-slate-200 text-slate-700"
                    >
                      Details
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(c)}
                      className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-slate-200 text-slate-700"
                    >
                      Edit
                    </button>
                    {c.effectiveStatus === 'active' && (
                      <button
                        type="button"
                        onClick={() => toggleCouponStatus(c.id)}
                        className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-rose-50 text-rose-700"
                      >
                        Deactivate
                      </button>
                    )}
                    {c.effectiveStatus === 'inactive' && (
                      <button
                        type="button"
                        onClick={() => toggleCouponStatus(c.id)}
                        className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-emerald-50 text-emerald-700"
                      >
                        Activate
                      </button>
                    )}
                  </div>
                }
              />
            );
          }}
        />
        {paginatedCoupons.totalRecords > 0 && (
          <div className="mt-4 pt-3 border-t border-slate-200">
            <Pagination
              currentPage={paginatedCoupons.page}
              totalItems={paginatedCoupons.totalRecords}
              pageSize={paginatedCoupons.pageSize}
              pageSizeOptions={PAGE_SIZE_OPTIONS}
              onPageChange={setCurrentPage}
              onPageSizeChange={size => {
                setPageSize(size);
                setCurrentPage(1);
              }}
              itemLabel="coupons"
            />
          </div>
        )}
      </div>

      {/* View Coupon Details Modal */}
      <Modal
        isOpen={!!viewCoupon}
        onClose={() => setViewCoupon(null)}
        title={viewCoupon ? `Coupon Details — ${viewCoupon.code}` : undefined}
        subtitle={viewCoupon?.description}
        footer={
          <>
            <Button variant="secondary" onClick={() => setViewCoupon(null)}>
              Close
            </Button>
            {viewCoupon && (
              <Button
                onClick={() => {
                  const target = viewCoupon;
                  setViewCoupon(null);
                  handleOpenEditModal(target);
                }}
              >
                Edit Coupon
              </Button>
            )}
          </>
        }
      >
        {viewCoupon && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <div>
                <p className="text-slate-400">Coupon Code</p>
                <p className="font-mono font-bold text-slate-900 mt-0.5">{viewCoupon.code}</p>
              </div>
              <div>
                <p className="text-slate-400">Status</p>
                <div className="mt-0.5">
                  <StatusBadge
                    status={getStatusBadgeProps(viewCoupon.effectiveStatus).status}
                    label={getStatusBadgeProps(viewCoupon.effectiveStatus).label}
                    size="sm"
                  />
                </div>
              </div>
              <div>
                <p className="text-slate-400">Discount</p>
                <p className="font-bold text-slate-900 mt-0.5">
                  {viewCoupon.discountType === 'percentage'
                    ? `${viewCoupon.discountValue}% OFF`
                    : `₹${viewCoupon.discountValue.toLocaleString('en-IN')} Flat OFF`}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Usage</p>
                <p className="font-bold text-slate-900 mt-0.5">
                  {viewCoupon.usageLimit !== null
                    ? `${viewCoupon.usedCount} / ${viewCoupon.usageLimit} used`
                    : `${viewCoupon.usedCount} used (Unlimited)`}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Validity Period</p>
                <p className="font-mono text-slate-800 mt-0.5">
                  {viewCoupon.validFrom} to {viewCoupon.validUntil}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Usage Per Business</p>
                <p className="font-semibold text-slate-800 mt-0.5">
                  {viewCoupon.usagePerBusiness ?? 'Unlimited'}
                </p>
              </div>
              {typeof viewCoupon.maxDiscountAmount === 'number' && (
                <div>
                  <p className="text-slate-400">Maximum Discount</p>
                  <p className="font-semibold text-slate-800 mt-0.5">
                    ₹{viewCoupon.maxDiscountAmount.toLocaleString('en-IN')}
                  </p>
                </div>
              )}
              {typeof viewCoupon.minPurchaseAmount === 'number' && (
                <div>
                  <p className="text-slate-400">Minimum Purchase</p>
                  <p className="font-semibold text-slate-800 mt-0.5">
                    ₹{viewCoupon.minPurchaseAmount.toLocaleString('en-IN')}
                  </p>
                </div>
              )}
              <div className="col-span-2">
                <p className="text-slate-400">Applicable Plans</p>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {formatApplicablePlans(viewCoupon.applicablePlans)}
                </p>
              </div>
            </div>

            {viewCoupon.effectiveStatus === 'expired' && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>This coupon has passed its validity end date and cannot be redeemed.</span>
              </div>
            )}

            {viewCoupon.effectiveStatus === 'exhausted' && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>This coupon has reached its total usage limit and cannot be redeemed.</span>
              </div>
            )}

            {viewCoupon.legacyPlansNote && (
              <p className="text-[11px] text-slate-500 italic">{viewCoupon.legacyPlansNote}</p>
            )}
          </div>
        )}
      </Modal>

      {/* Create / Edit Coupon Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-xl w-full p-6 max-h-[90vh] overflow-y-auto scrollbar-thin animate-scale-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">
                {editingCoupon ? `Edit Coupon "${editingCoupon.code}"` : 'Create Coupon Code'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 pt-4" noValidate>
              {/* Basic Information */}
              <section className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Basic Information
                </h4>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Coupon Code <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. DIWALI30"
                    value={code}
                    onChange={e => {
                      setCode(e.target.value.toUpperCase());
                      setErrors(prev => ({ ...prev, code: '' }));
                    }}
                    className={`input-base py-2 text-xs font-mono font-bold uppercase ${
                      errors.code ? 'border-rose-400 focus:border-rose-500' : ''
                    }`}
                  />
                  {errors.code && (
                    <p role="alert" className="text-[11px] text-rose-600 font-medium mt-1">
                      {errors.code}
                    </p>
                  )}
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Campaign Description (Optional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Internal marketing note"
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    className="input-base py-2 text-xs resize-none"
                  />
                </div>
              </section>

              {/* Discount Details */}
              <section className="space-y-3 pt-2 border-t border-slate-100">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Discount Details
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Discount Type <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={discountType}
                      onChange={e => {
                        setDiscountType(e.target.value as 'percentage' | 'fixed');
                        setErrors(prev => ({ ...prev, discountValue: '', maxDiscountAmount: '' }));
                      }}
                      className="input-base py-2 text-xs"
                    >
                      <option value="percentage">Percentage (%)</option>
                      <option value="fixed">Flat Amount (₹)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Discount Value <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={discountValue}
                      onChange={e => {
                        setDiscountValue(e.target.value);
                        setErrors(prev => ({ ...prev, discountValue: '' }));
                      }}
                      className={`input-base py-2 text-xs font-mono ${
                        errors.discountValue ? 'border-rose-400 focus:border-rose-500' : ''
                      }`}
                    />
                    {errors.discountValue && (
                      <p role="alert" className="text-[11px] text-rose-600 font-medium mt-1">
                        {errors.discountValue}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {discountType === 'percentage' && (
                    <div>
                      <label className="text-xs font-semibold text-slate-700 block mb-1">
                        Maximum Discount Amount (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={maxDiscountAmount}
                        onChange={e => {
                          setMaxDiscountAmount(e.target.value);
                          setErrors(prev => ({ ...prev, maxDiscountAmount: '' }));
                        }}
                        placeholder="Optional cap"
                        className={`input-base py-2 text-xs font-mono ${
                          errors.maxDiscountAmount ? 'border-rose-400 focus:border-rose-500' : ''
                        }`}
                      />
                      {errors.maxDiscountAmount && (
                        <p role="alert" className="text-[11px] text-rose-600 font-medium mt-1">
                          {errors.maxDiscountAmount}
                        </p>
                      )}
                    </div>
                  )}

                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Minimum Purchase Amount (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={minPurchaseAmount}
                      onChange={e => {
                        setMinPurchaseAmount(e.target.value);
                        setErrors(prev => ({ ...prev, minPurchaseAmount: '' }));
                      }}
                      placeholder="Optional"
                      className={`input-base py-2 text-xs font-mono ${
                        errors.minPurchaseAmount ? 'border-rose-400 focus:border-rose-500' : ''
                      }`}
                    />
                    {errors.minPurchaseAmount && (
                      <p role="alert" className="text-[11px] text-rose-600 font-medium mt-1">
                        {errors.minPurchaseAmount}
                      </p>
                    )}
                  </div>
                </div>
              </section>

              {/* Validity & Usage */}
              <section className="space-y-3 pt-2 border-t border-slate-100">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Validity &amp; Usage
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Valid From <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={validFrom}
                      onChange={e => {
                        setValidFrom(e.target.value);
                        setErrors(prev => ({ ...prev, validFrom: '', validUntil: '' }));
                      }}
                      className={`input-base py-2 text-xs ${
                        errors.validFrom ? 'border-rose-400 focus:border-rose-500' : ''
                      }`}
                    />
                    {errors.validFrom && (
                      <p role="alert" className="text-[11px] text-rose-600 font-medium mt-1">
                        {errors.validFrom}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Valid Until <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={validUntil}
                      onChange={e => {
                        setValidUntil(e.target.value);
                        setErrors(prev => ({ ...prev, validUntil: '' }));
                      }}
                      className={`input-base py-2 text-xs ${
                        errors.validUntil ? 'border-rose-400 focus:border-rose-500' : ''
                      }`}
                    />
                    {errors.validUntil && (
                      <p role="alert" className="text-[11px] text-rose-600 font-medium mt-1">
                        {errors.validUntil}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Total Usage Limit (Optional)
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={usageLimit}
                      onChange={e => {
                        setUsageLimit(e.target.value);
                        setErrors(prev => ({ ...prev, usageLimit: '' }));
                      }}
                      placeholder="Leave blank for unlimited"
                      className={`input-base py-2 text-xs ${
                        errors.usageLimit ? 'border-rose-400 focus:border-rose-500' : ''
                      }`}
                    />
                    {errors.usageLimit && (
                      <p role="alert" className="text-[11px] text-rose-600 font-medium mt-1">
                        {errors.usageLimit}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Usage Per Business (Optional)
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={usagePerBusiness}
                      onChange={e => {
                        setUsagePerBusiness(e.target.value);
                        setErrors(prev => ({ ...prev, usagePerBusiness: '' }));
                      }}
                      placeholder="e.g. 1"
                      className={`input-base py-2 text-xs ${
                        errors.usagePerBusiness ? 'border-rose-400 focus:border-rose-500' : ''
                      }`}
                    />
                    {errors.usagePerBusiness && (
                      <p role="alert" className="text-[11px] text-rose-600 font-medium mt-1">
                        {errors.usagePerBusiness}
                      </p>
                    )}
                  </div>
                </div>
              </section>

              {/* Applicable Plans */}
              <section className="space-y-2.5 pt-2 border-t border-slate-100">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Applicable Plans
                </h4>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-900 cursor-pointer pb-1.5 border-b border-slate-200">
                    <input
                      type="checkbox"
                      checked={allActiveSelected}
                      onChange={toggleAllPlans}
                      className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                    <span>All Plans</span>
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                    {activePlans.map(plan => (
                      <label
                        key={plan.id}
                        className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={applicablePlans.includes(plan.id)}
                          onChange={() => togglePlanSelection(plan.id)}
                          className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                        <span>{formatPlanOptionLabel(plan)}</span>
                      </label>
                    ))}
                  </div>
                </div>
                {errors.applicablePlans && (
                  <p role="alert" className="text-[11px] text-rose-600 font-medium">
                    {errors.applicablePlans}
                  </p>
                )}
              </section>

              {/* Status */}
              <section className="space-y-2 pt-2 border-t border-slate-100">
                <label className="text-xs font-semibold text-slate-700 block">Status</label>
                <select
                  value={couponStatus}
                  onChange={e => setCouponStatus(e.target.value as 'active' | 'inactive')}
                  className="input-base py-2 text-xs sm:max-w-[200px]"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </section>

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
