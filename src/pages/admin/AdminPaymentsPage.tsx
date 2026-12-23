import React, { useState, useMemo, useEffect } from 'react';
import { Download, Eye, Printer, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  PageHeader,
  SearchInput,
  StatusBadge,
  DataTable,
  Pagination,
  Modal,
  Button,
  ExportButton,
  type Column,
} from '../../components/ui';
import type { AdminSubscriptionPayment } from '../../types';
import { formatBusinessId, matchesBusinessIdSearch } from '../../utils/businessId';
import { formatTransactionId, matchesTransactionIdSearch } from '../../utils/transactionId';

const PAYMENT_TABS = [
  { label: 'All Payments', value: 'all' },
  { label: 'Successful', value: 'succeeded' },
  { label: 'Pending', value: 'pending' },
  { label: 'Failed', value: 'failed' },
  { label: 'Refunds', value: 'refunded' },
];

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

interface PaginatedPaymentsResponse {
  items: AdminSubscriptionPayment[];
  page: number;
  pageSize: number;
  totalRecords: number;
  totalPages: number;
}

/**
 * Mirrors a server-side paginated payments endpoint contract.
 * Replace this body with a FastAPI fetch call when the backend API is connected.
 */
const queryPaginatedPayments = (
  source: AdminSubscriptionPayment[],
  params: { page: number; pageSize: number; search: string; status: string }
): PaginatedPaymentsResponse => {
  const q = params.search.trim().toLowerCase();
  const filtered = source.filter(p => {
    const matchSearch =
      !q ||
      matchesTransactionIdSearch(p.id, q) ||
      matchesBusinessIdSearch(p.tenantId, q) ||
      p.reference.toLowerCase().includes(q) ||
      p.tenantName.toLowerCase().includes(q) ||
      p.planName.toLowerCase().includes(q) ||
      p.method.toLowerCase().includes(q);
    const matchStatus = params.status === 'all' || p.status === params.status;
    return matchSearch && matchStatus;
  });

  const totalRecords = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalRecords / params.pageSize));
  const page = Math.min(Math.max(1, params.page), totalPages);
  const start = (page - 1) * params.pageSize;

  return {
    items: filtered.slice(start, start + params.pageSize),
    page,
    pageSize: params.pageSize,
    totalRecords,
    totalPages,
  };
};

const formatReceiptDate = (isoDate: string): string => {
  if (!isoDate) return '—';
  const parsed = new Date(`${isoDate.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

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

export const AdminPaymentsPage: React.FC = () => {
  const { tenants, tenantSubscriptions, subscriptionPlans, adminSubscriptionPayments, showToast } = useApp();
  const tenantById = useMemo(() => new Map(tenants.map(t => [t.id, t])), [tenants]);
  const planById = useMemo(() => new Map(subscriptionPlans.map(p => [p.id, p])), [subscriptionPlans]);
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
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedReceipt, setSelectedReceipt] = useState<AdminSubscriptionPayment | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  // Reset pagination to page 1 whenever search, status filter, or page size changes.
  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, pageSize]);

  const paginatedResult = useMemo(
    () =>
      queryPaginatedPayments(adminSubscriptionPayments, {
        page: currentPage,
        pageSize,
        search,
        status: statusFilter,
      }),
    [adminSubscriptionPayments, currentPage, pageSize, search, statusFilter]
  );

  // Full filtered dataset used strictly for Export so exports are never limited to one page.
  const allFilteredForExport = useMemo(
    () =>
      queryPaginatedPayments(adminSubscriptionPayments, {
        page: 1,
        pageSize: Math.max(1, adminSubscriptionPayments.length),
        search,
        status: statusFilter,
      }).items,
    [adminSubscriptionPayments, search, statusFilter]
  );

  const resolvePaymentPlanInfo = (payment: AdminSubscriptionPayment) => {
    const directPlan = planById.get(payment.planId);
    if (directPlan && directPlan.durationLabel) {
      return {
        planName: directPlan.name,
        duration: directPlan.durationLabel,
        isHistorical: false,
      };
    }

    const matchedSub = subscriptionByTenantId.get(payment.tenantId);
    if (
      matchedSub &&
      matchedSub.planId === payment.planId &&
      matchedSub.durationLabel
    ) {
      const subPlan = planById.get(matchedSub.planId);
      return {
        planName: subPlan?.name || matchedSub.planName,
        duration: matchedSub.durationLabel,
        isHistorical: false,
      };
    }

    // Legacy historical payment (no reliable mapping to one of the five new plans):
    // preserve the actual historical plan name and cycle rather than guessing.
    return {
      planName: payment.planName,
      duration:
        payment.billingCycle === 'yearly'
          ? 'Yearly (Historical)'
          : 'Monthly (Historical)',
      isHistorical: true,
    };
  };

  const getReceiptDetails = (payment: AdminSubscriptionPayment) => {
    const planInfo = resolvePaymentPlanInfo(payment);

    return {
      businessName: payment.tenantName,
      businessId: formatBusinessId(payment.tenantId),
      planName: planInfo.planName,
      duration: planInfo.duration,
      isHistorical: planInfo.isHistorical,
      paymentStatus: 'Succeeded',
      transactionId: formatTransactionId(payment.id),
      gatewayReference: payment.reference,
      paymentDate: formatReceiptDate(payment.date),
      paymentMethod: formatPaymentMethod(payment.method),
      amountPaid: payment.amount,
    };
  };

  const handleDownloadReceiptPdf = async (payment: AdminSubscriptionPayment) => {
    if (downloadingPdf) return;
    setDownloadingPdf(true);
    try {
      const { jsPDF } = await import('jspdf');
      const details = getReceiptDetails(payment);
      const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      const marginX = 48;

      // Header band
      doc.setFillColor(30, 27, 75);
      doc.rect(0, 0, pageWidth, 88, 'F');
      doc.setTextColor(199, 210, 254);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.text('BILLFLOW CLOUD  •  SUBSCRIPTION PAYMENT RECEIPT', marginX, 34);
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(18);
      doc.text('Payment Receipt', marginX, 60);

      doc.setTextColor(110, 231, 183);
      doc.setFontSize(10);
      doc.text('SUCCEEDED', pageWidth - marginX, 56, { align: 'right' });

      // Receipt details table
      const rows: [string, string][] = [
        ['Business Name', details.businessName],
        ['Business ID', details.businessId],
        ['Subscription Plan', details.planName],
        ['Subscription Duration', details.duration],
        ['Payment Status', details.paymentStatus],
        ['Transaction ID', details.transactionId],
        ['Gateway Reference', details.gatewayReference],
        ['Payment Date', details.paymentDate],
        ['Payment Method', details.paymentMethod],
      ];

      let y = 132;
      doc.setFontSize(10);
      rows.forEach(([label, value]) => {
        doc.setTextColor(100, 116, 139);
        doc.setFont('helvetica', 'normal');
        doc.text(label, marginX, y);
        doc.setTextColor(15, 23, 42);
        doc.setFont('helvetica', 'bold');
        doc.text(value, pageWidth - marginX, y, { align: 'right' });
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.6);
        doc.line(marginX, y + 10, pageWidth - marginX, y + 10);
        y += 30;
      });

      // Highlighted Amount Paid box
      y += 12;
      doc.setFillColor(248, 250, 252);
      doc.roundedRect(marginX, y, pageWidth - marginX * 2, 54, 8, 8, 'F');
      doc.setDrawColor(199, 210, 254);
      doc.roundedRect(marginX, y, pageWidth - marginX * 2, 54, 8, 8, 'S');
      doc.setTextColor(71, 85, 105);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('Amount Paid', marginX + 18, y + 32);
      doc.setTextColor(67, 56, 202);
      doc.setFontSize(16);
      doc.text(
        `Rs. ${details.amountPaid.toLocaleString('en-IN')}`,
        pageWidth - marginX - 18,
        y + 33,
        { align: 'right' }
      );

      // Footer
      doc.setTextColor(148, 163, 184);
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'normal');
      doc.text(
        'This is a computer-generated receipt from BillFlow Cloud and requires no signature.',
        pageWidth / 2,
        780,
        { align: 'center' }
      );

      const filename = `receipt-${details.transactionId.toLowerCase()}.pdf`;
      doc.save(filename);
      showToast(`Receipt downloaded as ${filename}`, 'success');
    } catch {
      showToast('Failed to generate receipt PDF. Please try again.', 'error');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const columns: Column<AdminSubscriptionPayment>[] = [
    {
      key: 'id',
      header: 'Transaction ID',
      sortable: true,
      render: p => (
        <span className="font-mono font-bold text-slate-900">
          {formatTransactionId(p.id)}
        </span>
      ),
    },
    {
      key: 'tenantName',
      header: 'Business',
      sortable: true,
      render: p => (
        <div>
          <span className="font-semibold text-slate-800 block">{p.tenantName}</span>
          <span className="font-mono text-[10px] text-slate-400">{formatBusinessId(p.tenantId)}</span>
        </div>
      ),
    },
    {
      key: 'planName',
      header: 'Plan',
      sortable: true,
      render: p => {
        const info = resolvePaymentPlanInfo(p);
        return (
          <div>
            <span className="text-slate-700 font-medium block">{info.planName}</span>
            {!info.isHistorical && (
              <span className="text-[10px] text-slate-400">{info.duration}</span>
            )}
          </div>
        );
      },
    },
    {
      key: 'amount',
      header: 'Amount',
      sortable: true,
      align: 'right',
      render: p => <span className="font-bold text-slate-900">₹{p.amount.toLocaleString('en-IN')}</span>,
    },
    {
      key: 'date',
      header: 'Payment Date',
      sortable: true,
      render: p => <span className="text-slate-500 font-mono">{p.date}</span>,
    },
    {
      key: 'method',
      header: 'Method',
      render: p => (
        <span className="uppercase text-[11px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
          {formatPaymentMethod(p.method)}
        </span>
      ),
    },
    {
      key: 'reference',
      header: 'Gateway Ref',
      render: p => <span className="font-mono text-slate-500">{p.reference}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: p => <StatusBadge status={p.status} size="sm" />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: p =>
        p.status === 'succeeded' ? (
          <Button size="sm" variant="ghost" leftIcon={Eye} onClick={() => setSelectedReceipt(p)}>
            Receipt
          </Button>
        ) : (
          <span className="text-[11px] font-medium text-slate-400 capitalize">
            {p.status}
          </span>
        ),
    },
  ];

  const activeReceipt =
    selectedReceipt && selectedReceipt.status === 'succeeded'
      ? getReceiptDetails(selectedReceipt)
      : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments & Transactions"
        subtitle="Inspect platform subscription payments, gateway references, and payment receipts."
        breadcrumbs={[
          { label: 'Admin', to: '/admin/dashboard' },
          { label: 'Payments & Transactions' },
        ]}
        actions={
          <ExportButton
            size="md"
            getExportOptions={() => ({
              title: 'Payments & Transactions Report',
              fileBaseName: 'payments-transactions',
              sheetName: 'Payments',
              subtitle: 'Platform subscription payment ledger matching active filters.',
              orientation: 'landscape',
              filters: [
                {
                  label: 'Status',
                  value: PAYMENT_TABS.find(t => t.value === statusFilter)?.label || statusFilter,
                },
                ...(search.trim() ? [{ label: 'Search', value: search.trim() }] : []),
              ],
              rows: allFilteredForExport,
              columns: [
                { header: 'Transaction ID', accessor: p => formatTransactionId(p.id), width: 15 },
                { header: 'Business ID', accessor: p => formatBusinessId(p.tenantId), width: 14 },
                { header: 'Business Name', accessor: p => p.tenantName, width: 24 },
                { header: 'Owner Name', accessor: p => tenantById.get(p.tenantId)?.ownerName || '—', width: 20 },
                { header: 'Payment Date', accessor: p => p.date, type: 'date', width: 14 },
                { header: 'Amount', accessor: p => p.amount, type: 'currency', width: 15 },
                { header: 'Payment Method', accessor: p => formatPaymentMethod(p.method), width: 16 },
                { header: 'Payment Status', accessor: p => p.status, type: 'status', width: 14 },
                { header: 'Gateway Reference', accessor: p => p.reference, width: 24 },
              ],
            })}
          />
        }
      />

      {/* Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-thin border-b border-slate-200 pb-2">
        {PAYMENT_TABS.map(tab => {
          const count =
            tab.value === 'all'
              ? adminSubscriptionPayments.length
              : adminSubscriptionPayments.filter(p => p.status === tab.value).length;
          const active = statusFilter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                active ? 'bg-primary-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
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
          placeholder="Search TXN ID, gateway ref, business, or plan..."
          className="w-full sm:w-80"
        />
        <span className="text-xs text-slate-500">
          {paginatedResult.totalRecords} {paginatedResult.totalRecords === 1 ? 'transaction' : 'transactions'}
        </span>
      </div>

      <DataTable
        data={paginatedResult.items}
        columns={columns}
        keyExtractor={p => p.id}
        enablePagination={false}
        emptyTitle="No transactions found"
        emptyDescription="Try switching the status tab or clearing your search."
      />

      {paginatedResult.totalRecords > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 shadow-sm">
          <Pagination
            currentPage={paginatedResult.page}
            totalItems={paginatedResult.totalRecords}
            pageSize={paginatedResult.pageSize}
            pageSizeOptions={PAGE_SIZE_OPTIONS}
            onPageChange={setCurrentPage}
            onPageSizeChange={size => {
              setPageSize(size);
              setCurrentPage(1);
            }}
            itemLabel="transactions"
          />
        </div>
      )}

      {/* Subscription Payment Receipt Modal (Successful payments only) */}
      <Modal
        isOpen={!!activeReceipt}
        onClose={() => setSelectedReceipt(null)}
        title="Subscription Payment Receipt"
        subtitle={activeReceipt ? `Transaction ID: ${activeReceipt.transactionId}` : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={() => setSelectedReceipt(null)}>
              Close
            </Button>
            {selectedReceipt && (
              <>
                <Button
                  variant="secondary"
                  leftIcon={Printer}
                  onClick={() => window.print()}
                >
                  Print Receipt
                </Button>
                <Button
                  leftIcon={Download}
                  isLoading={downloadingPdf}
                  loadingText="Downloading..."
                  onClick={() => handleDownloadReceiptPdf(selectedReceipt)}
                >
                  Download PDF
                </Button>
              </>
            )}
          </>
        }
      >
        {activeReceipt && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="space-y-0.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-primary-600">
                  BillFlow Cloud
                </p>
                <p className="font-bold text-slate-900 text-sm">{activeReceipt.businessName}</p>
                <p className="text-[11px] font-mono text-slate-500">{activeReceipt.businessId}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-[11px]">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                {activeReceipt.paymentStatus}
              </span>
            </div>

            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-100 px-4">
              {[
                ['Business Name', activeReceipt.businessName],
                ['Business ID', activeReceipt.businessId],
                ['Subscription Plan', activeReceipt.planName],
                ['Subscription Duration', activeReceipt.duration],
                ['Payment Status', activeReceipt.paymentStatus],
                ['Transaction ID', activeReceipt.transactionId],
                ['Gateway Reference', activeReceipt.gatewayReference],
                ['Payment Date', activeReceipt.paymentDate],
                ['Payment Method', activeReceipt.paymentMethod],
              ].map(([label, value]) => (
                <div key={label} className="py-2.5 flex items-center justify-between gap-4">
                  <span className="text-slate-500">{label}</span>
                  <span
                    className={`font-semibold text-slate-900 text-right ${
                      label === 'Business ID' ||
                      label === 'Transaction ID' ||
                      label === 'Gateway Reference'
                        ? 'font-mono'
                        : ''
                    }`}
                  >
                    {value}
                  </span>
                </div>
              ))}
            </div>

            {activeReceipt.isHistorical && (
              <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2">
                Historical transaction recorded under the previous subscription structure. Original plan name and payment amount are preserved without renaming.
              </p>
            )}

            <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200 flex items-center justify-between">
              <span className="font-bold text-slate-700">Amount Paid</span>
              <span className="text-lg font-bold text-primary-700">
                ₹{activeReceipt.amountPaid.toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AdminPaymentsPage;
