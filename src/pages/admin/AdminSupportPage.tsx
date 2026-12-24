import React, { useMemo, useState, useEffect } from 'react';
import {
  LifeBuoy, Clock, CheckCircle2, AlertTriangle, Send, Paperclip,
  Download, Eye, ShieldAlert, History,
} from 'lucide-react';
import {
  PageHeader,
  StatCard,
  TableToolbar,
  DataTable,
  Pagination,
  StatusBadge,
  Button,
  Modal,
  Select,
  Textarea,
  ExportButton,
  type Column,
} from '../../components/ui';
import { useApp } from '../../context/AppContext';
import {
  mockSupportTickets,
  type SupportTicket,
  type TicketMessage,
  type TicketAttachment,
} from '../../data/adminDashboardData';
import {
  loadPersistedSupportTickets,
  savePersistedSupportTickets,
  SUPPORT_STATUSES,
  type PersistedSupportTicket,
} from '../../utils/supportTickets';
import { formatBusinessId } from '../../utils/businessId';

const STATUS_OPTIONS = SUPPORT_STATUSES.map(label => ({ label, value: label }));

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

const ALLOWED_ATTACHMENT_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
  'text/plain',
]);

interface StatusHistoryEntry {
  id: string;
  from: string;
  to: string;
  changedBy: string;
  timestamp: string;
}

interface PaginatedTicketsResponse {
  items: SupportTicket[];
  page: number;
  pageSize: number;
  totalRecords: number;
  totalPages: number;
}

/**
 * Mirrors a server-side paginated tickets endpoint contract.
 * Replace this body with a FastAPI fetch call when the backend API is connected.
 */
const queryPaginatedTickets = (
  source: SupportTicket[],
  params: { page: number; pageSize: number; search: string; status: string }
): PaginatedTicketsResponse => {
  const q = params.search.trim().toLowerCase();
  const filtered = source.filter(t => {
    const matchSearch =
      !q ||
      t.ticketNumber.toLowerCase().includes(q) ||
      t.businessName.toLowerCase().includes(q) ||
      (t.businessId && t.businessId.toLowerCase().includes(q)) ||
      t.subject.toLowerCase().includes(q);
    const matchStatus =
      params.status === 'all' || t.statusLabel.toLowerCase() === params.status;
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

const formatNowTimestamp = (): string =>
  new Date().toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

const getPriorityBadge = (priority: SupportTicket['priority']) => {
  switch (priority) {
    case 'urgent':
      return { status: 'failed', label: 'Urgent' };
    case 'high':
      return { status: 'failed', label: 'High' };
    case 'medium':
      return { status: 'warning', label: 'Medium' };
    default:
      return { status: 'draft', label: 'Low' };
  }
};

export const AdminSupportPage: React.FC = () => {
  const { isAdminAuthenticated, currentRole, showToast } = useApp();
  const [tickets, setTickets] = useState<SupportTicket[]>(() => {
    const persisted = loadPersistedSupportTickets();
    const persistedIds = new Set(persisted.map(t => t.id));
    return [...persisted, ...mockSupportTickets.filter(t => !persistedIds.has(t.id))];
  });

  // Persist changes to submitted/updated tickets so Owners see live Admin replies & status updates
  useEffect(() => {
    const persisted = loadPersistedSupportTickets();
    const persistedIds = new Set(persisted.map(t => t.id));
    const updatedPersisted: PersistedSupportTicket[] = tickets
      .filter(t => persistedIds.has(t.id) || t.id.startsWith('sup-live-'))
      .map(t => {
        const orig = persisted.find(p => p.id === t.id);
        return orig ? { ...orig, ...t } : t;
      });
    if (updatedPersisted.length > 0) {
      savePersistedSupportTickets(updatedPersisted);
    }
  }, [tickets]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [statusHistory, setStatusHistory] = useState<Record<string, StatusHistoryEntry[]>>({});
  const [previewAttachment, setPreviewAttachment] = useState<TicketAttachment | null>(null);

  // Reset pagination to page 1 whenever search, status filter, or page size changes.
  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, pageSize]);

  const activeTicket = useMemo(
    () => tickets.find(t => t.id === activeTicketId) || null,
    [tickets, activeTicketId]
  );

  const paginatedTickets = useMemo(
    () =>
      queryPaginatedTickets(tickets, {
        page: currentPage,
        pageSize,
        search,
        status: statusFilter,
      }),
    [tickets, currentPage, pageSize, search, statusFilter]
  );

  const allFilteredForExport = useMemo(
    () =>
      queryPaginatedTickets(tickets, {
        page: 1,
        pageSize: Math.max(1, tickets.length),
        search,
        status: statusFilter,
      }).items,
    [tickets, search, statusFilter]
  );

  const updateTicketStatus = (id: string, nextLabel: string) => {
    const existing = tickets.find(t => t.id === id);
    if (!existing || existing.statusLabel === nextLabel) return;

    const timestamp = formatNowTimestamp();
    const mappedStatus: SupportTicket['status'] =
      nextLabel === 'Resolved' || nextLabel === 'Closed'
        ? 'completed'
        : nextLabel === 'In Progress'
        ? 'active'
        : 'pending';

    setTickets(prev =>
      prev.map(t =>
        t.id === id
          ? { ...t, status: mappedStatus, statusLabel: nextLabel, updatedAt: timestamp }
          : t
      )
    );

    setStatusHistory(prev => ({
      ...prev,
      [id]: [
        {
          id: `sh-${Date.now()}`,
          from: existing.statusLabel,
          to: nextLabel,
          changedBy: 'BillFlow Admin',
          timestamp,
        },
        ...(prev[id] || []),
      ],
    }));

    showToast(`Ticket ${existing.ticketNumber} status updated to ${nextLabel}`, 'success');
  };

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !replyText.trim()) return;

    const timestamp = formatNowTimestamp();
    const newMessage: TicketMessage = {
      id: `msg-${Date.now()}`,
      sender: 'BillFlow Admin',
      role: 'admin',
      text: replyText.trim(),
      timestamp,
    };

    setTickets(prev =>
      prev.map(t =>
        t.id === activeTicket.id
          ? {
              ...t,
              updatedAt: timestamp,
              messages: [...(t.messages || []), newMessage],
            }
          : t
      )
    );
    setReplyText('');
    showToast('Official Admin reply sent.', 'success');
  };

  const handleAttachmentPreview = (att: TicketAttachment) => {
    if (!ALLOWED_ATTACHMENT_TYPES.has(att.fileType)) {
      showToast(`Preview blocked: unsupported file type (${att.fileType}).`, 'error');
      return;
    }
    setPreviewAttachment(att);
  };

  // Defense-in-depth Admin-only guard in addition to RoleProtectedRoute
  if (!isAdminAuthenticated || currentRole !== 'platform_admin') {
    return (
      <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center max-w-lg mx-auto my-12 space-y-2">
        <ShieldAlert className="w-8 h-8 text-rose-600 mx-auto" aria-hidden="true" />
        <h2 className="text-base font-bold text-slate-900">Admin Access Required</h2>
        <p className="text-xs text-slate-500">
          Only authenticated BillFlow Administrators can access Support &amp; Complaints management.
        </p>
      </div>
    );
  }

  const columns: Column<SupportTicket>[] = [
    {
      key: 'ticketNumber',
      header: 'Ticket ID',
      sortable: true,
      render: t => <span className="font-mono font-bold text-slate-900">{t.ticketNumber}</span>,
    },
    {
      key: 'businessName',
      header: 'Business & Subject',
      sortable: true,
      render: t => (
        <div className="max-w-md">
          <p className="font-bold text-slate-900">{t.businessName}</p>
          <p className="text-[11px] text-slate-600 truncate">{t.subject}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">{t.createdAt}</p>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      sortable: true,
      render: t => <span className="font-medium text-slate-700">{t.category}</span>,
    },
    {
      key: 'priority',
      header: 'Priority',
      sortable: true,
      render: t => {
        const p = getPriorityBadge(t.priority);
        return <StatusBadge status={p.status} label={p.label} size="sm" />;
      },
    },
    {
      key: 'statusLabel',
      header: 'Status',
      sortable: true,
      render: t => <StatusBadge status={t.status} label={t.statusLabel} size="sm" />,
    },
    {
      key: 'actions',
      header: 'Action',
      align: 'right',
      render: t => (
        <Button size="sm" variant="secondary" onClick={() => setActiveTicketId(t.id)}>
          View Ticket
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Support & Complaints"
        subtitle="Track merchant support tickets, reply to merchants, preview attachments, and update ticket statuses."
        breadcrumbs={[
          { label: 'Admin', to: '/admin/dashboard' },
          { label: 'Support & Complaints' },
        ]}
        actions={
          <ExportButton
            size="md"
            getExportOptions={() => ({
              title: 'Support & Complaints Report',
              fileBaseName: 'support-complaints',
              sheetName: 'Support Tickets',
              subtitle: 'Merchant support tickets managed directly by Admin.',
              orientation: 'landscape',
              filters: [
                { label: 'Status', value: statusFilter === 'all' ? 'All Statuses' : statusFilter },
                ...(search.trim() ? [{ label: 'Search', value: search.trim() }] : []),
              ],
              rows: allFilteredForExport,
              columns: [
                { header: 'Ticket ID', accessor: t => t.ticketNumber, width: 18 },
                { header: 'Business Name', accessor: t => t.businessName, width: 24 },
                { header: 'Business ID', accessor: t => formatBusinessId(t.businessId), width: 14 },
                { header: 'Subject', accessor: t => t.subject, width: 38 },
                { header: 'Category', accessor: t => t.category, width: 16 },
                { header: 'Priority', accessor: t => getPriorityBadge(t.priority).label, width: 12 },
                { header: 'Created Date', accessor: t => t.createdAt, type: 'date', width: 18 },
                { header: 'Status', accessor: t => t.statusLabel, width: 14 },
              ],
            })}
          />
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Tickets"
          value={tickets.length}
          icon={LifeBuoy}
          iconColor="text-primary-600"
          iconBg="bg-primary-50 border-primary-100"
        />
        <StatCard
          title="Open"
          value={tickets.filter(t => t.statusLabel === 'Open').length}
          icon={AlertTriangle}
          iconColor="text-amber-600"
          iconBg="bg-amber-50 border-amber-100"
        />
        <StatCard
          title="In Progress"
          value={tickets.filter(t => t.statusLabel === 'In Progress').length}
          icon={Clock}
          iconColor="text-blue-600"
          iconBg="bg-blue-50 border-blue-100"
        />
        <StatCard
          title="Resolved / Closed"
          value={tickets.filter(t => t.statusLabel === 'Resolved' || t.statusLabel === 'Closed').length}
          icon={CheckCircle2}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-50 border-emerald-100"
        />
      </div>

      <TableToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search ticket #, business, or subject..."
        filters={[
          {
            id: 'status',
            label: 'Status',
            selectedValue: statusFilter,
            onChange: setStatusFilter,
            options: [
              { label: 'All Statuses', value: 'all' },
              { label: 'Open', value: 'open' },
              { label: 'In Progress', value: 'in progress' },
              { label: 'Resolved', value: 'resolved' },
              { label: 'Closed', value: 'closed' },
            ],
          },
        ]}
        onResetFilters={() => {
          setSearch('');
          setStatusFilter('all');
        }}
      />

      <DataTable
        data={paginatedTickets.items}
        columns={columns}
        keyExtractor={t => t.id}
        enablePagination={false}
        emptyTitle="No support tickets found"
        emptyDescription="All caught up! Try adjusting your search or filter."
      />

      {paginatedTickets.totalRecords > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 shadow-sm">
          <Pagination
            currentPage={paginatedTickets.page}
            totalItems={paginatedTickets.totalRecords}
            pageSize={paginatedTickets.pageSize}
            pageSizeOptions={PAGE_SIZE_OPTIONS}
            onPageChange={setCurrentPage}
            onPageSizeChange={size => {
              setPageSize(size);
              setCurrentPage(1);
            }}
            itemLabel="tickets"
          />
        </div>
      )}

      {/* Ticket Detail & Conversation Modal */}
      <Modal
        isOpen={!!activeTicket}
        onClose={() => {
          setActiveTicketId(null);
          setPreviewAttachment(null);
          setReplyText('');
        }}
        size="xl"
        title={activeTicket ? `${activeTicket.ticketNumber} — ${activeTicket.businessName}` : undefined}
        subtitle={activeTicket?.subject}
      >
        {activeTicket && (
          <div className="space-y-5 text-xs">
            {/* Ticket Information */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <div>
                <p className="text-slate-400">Ticket ID</p>
                <p className="font-mono font-bold text-slate-900 mt-0.5">{activeTicket.ticketNumber}</p>
              </div>
              <div>
                <p className="text-slate-400">Business Name</p>
                <p className="font-bold text-slate-900 mt-0.5">{activeTicket.businessName}</p>
              </div>
              <div>
                <p className="text-slate-400">Business ID</p>
                <p className="font-mono font-semibold text-slate-800 mt-0.5">
                  {formatBusinessId(activeTicket.businessId)}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Category</p>
                <p className="font-semibold text-slate-800 mt-0.5">{activeTicket.category}</p>
              </div>
              <div className="col-span-2">
                <p className="text-slate-400">Ticket Subject</p>
                <p className="font-semibold text-slate-900 mt-0.5">{activeTicket.subject}</p>
              </div>
              <div>
                <p className="text-slate-400">Priority</p>
                <div className="mt-0.5">
                  <StatusBadge
                    status={getPriorityBadge(activeTicket.priority).status}
                    label={getPriorityBadge(activeTicket.priority).label}
                    size="sm"
                  />
                </div>
              </div>
              <div>
                <p className="text-slate-400">Created Date</p>
                <p className="font-medium text-slate-800 mt-0.5">{activeTicket.createdAt}</p>
              </div>
            </div>

            {/* Admin-Only Status Control */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end p-4 rounded-2xl bg-white border border-slate-200">
              <Select
                label="Update Ticket Status"
                value={activeTicket.statusLabel}
                onChange={e => updateTicketStatus(activeTicket.id, e.target.value)}
                options={STATUS_OPTIONS}
              />
              <div className="text-[11px] text-slate-500 sm:pb-2">
                Current Status:{' '}
                <StatusBadge status={activeTicket.status} label={activeTicket.statusLabel} size="sm" />
              </div>
            </div>

            {/* Attachments */}
            <div className="space-y-2">
              <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
                <Paperclip className="w-3.5 h-3.5 text-primary-600" />
                Attachments
              </h4>
              {!activeTicket.attachments || activeTicket.attachments.length === 0 ? (
                <p className="text-[11px] text-slate-400 italic p-3 rounded-xl border border-dashed border-slate-200">
                  No attachments uploaded by the merchant for this ticket.
                </p>
              ) : (
                <div className="space-y-2">
                  {activeTicket.attachments.map(att => (
                    <div
                      key={att.id}
                      className="flex flex-wrap items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-white"
                    >
                      <Paperclip className="w-4 h-4 text-slate-400 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-slate-800 truncate">{att.fileName}</p>
                        <p className="text-[10px] text-slate-400">
                          {att.fileType} • {att.fileSize}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        leftIcon={Eye}
                        onClick={() => handleAttachmentPreview(att)}
                      >
                        Preview
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        leftIcon={Download}
                        onClick={() =>
                          showToast(`Download queued for ${att.fileName} (backend required).`, 'info')
                        }
                      >
                        Download
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {previewAttachment && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-center justify-between gap-2">
                  <span>
                    Previewing <strong>{previewAttachment.fileName}</strong> ({previewAttachment.fileType},{' '}
                    {previewAttachment.fileSize}) — connect file storage API to render binary content.
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreviewAttachment(null)}
                    className="text-slate-500 hover:text-slate-900 font-semibold cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              )}
            </div>

            {/* Conversation Thread */}
            <div className="space-y-2">
              <h4 className="font-bold text-slate-900">Conversation History</h4>
              <div className="space-y-3 max-h-60 overflow-y-auto scrollbar-thin pr-1">
                {!activeTicket.messages || activeTicket.messages.length === 0 ? (
                  <p className="text-[11px] text-slate-400 italic p-3 rounded-xl border border-dashed border-slate-200">
                    No messages recorded on this ticket yet.
                  </p>
                ) : (
                  activeTicket.messages.map(msg => (
                    <div
                      key={msg.id}
                      className={`p-3.5 rounded-2xl max-w-[85%] ${
                        msg.role === 'admin'
                          ? 'ml-auto bg-primary-600 text-white'
                          : 'bg-slate-100 text-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 mb-1">
                        <span className="font-bold">{msg.sender}</span>
                        <span
                          className={
                            msg.role === 'admin'
                              ? 'text-primary-200 text-[10px]'
                              : 'text-slate-400 text-[10px]'
                          }
                        >
                          {msg.timestamp}
                        </span>
                      </div>
                      <p className="leading-relaxed">{msg.text}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Admin Reply Composer */}
            <form onSubmit={handleSendReply} className="space-y-2.5 pt-2 border-t border-slate-100">
              <Textarea
                rows={2}
                value={replyText}
                onChange={e => setReplyText(e.target.value)}
                placeholder="Write an official Admin reply to the merchant..."
              />
              <div className="flex justify-end">
                <Button type="submit" size="sm" leftIcon={Send} disabled={!replyText.trim()}>
                  Send Reply
                </Button>
              </div>
            </form>

            {/* Status Change History */}
            {(statusHistory[activeTicket.id] || []).length > 0 && (
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-slate-500" />
                  Status Change History
                </h4>
                <div className="space-y-1.5">
                  {statusHistory[activeTicket.id].map(entry => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between text-[11px] text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100"
                    >
                      <span>
                        <strong>{entry.changedBy}</strong> changed status from{' '}
                        <strong>{entry.from}</strong> to <strong>{entry.to}</strong>
                      </span>
                      <span className="font-mono text-slate-400">{entry.timestamp}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AdminSupportPage;
