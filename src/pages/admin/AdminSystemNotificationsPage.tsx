import React, { useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell, AlertCircle, AlertTriangle, CheckCircle2, ShieldCheck,
  CheckCheck, Eye, MailOpen, Mail, ArrowRight, Trash2,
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
  ConfirmationModal,
  type Column,
} from '../../components/ui';
import { useApp } from '../../context/AppContext';
import type { AdminNotification } from '../../types';

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

type NotificationFilter =
  | 'all'
  | 'unread'
  | 'read'
  | 'high'
  | 'warning'
  | 'success'
  | 'info';

interface PaginatedNotificationsResponse {
  items: AdminNotification[];
  page: number;
  pageSize: number;
  totalRecords: number;
  totalPages: number;
}

/**
 * Mirrors a server-side paginated notifications endpoint contract.
 * Replace this body with a FastAPI fetch call when the backend API is connected.
 */
const queryPaginatedNotifications = (
  source: AdminNotification[],
  params: { page: number; pageSize: number; search: string; filter: NotificationFilter }
): PaginatedNotificationsResponse => {
  const q = params.search.trim().toLowerCase();
  const filtered = source.filter(n => {
    const matchSearch =
      !q ||
      n.title.toLowerCase().includes(q) ||
      n.message.toLowerCase().includes(q) ||
      (n.targetBusiness && n.targetBusiness.toLowerCase().includes(q));

    let matchFilter = true;
    switch (params.filter) {
      case 'unread':
        matchFilter = !n.read;
        break;
      case 'read':
        matchFilter = n.read;
        break;
      case 'high':
        matchFilter = n.severity === 'error';
        break;
      case 'warning':
        matchFilter = n.severity === 'warning';
        break;
      case 'success':
        matchFilter = n.severity === 'success';
        break;
      case 'info':
        matchFilter = n.severity === 'info';
        break;
      default:
        matchFilter = true;
    }

    return matchSearch && matchFilter;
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

const getSeverityMeta = (severity: AdminNotification['severity']) => {
  switch (severity) {
    case 'error':
      return { status: 'failed', label: 'High Priority', icon: AlertCircle, color: 'text-rose-600' };
    case 'warning':
      return { status: 'warning', label: 'Warning', icon: AlertTriangle, color: 'text-amber-600' };
    case 'success':
      return { status: 'active', label: 'Success', icon: CheckCircle2, color: 'text-emerald-600' };
    default:
      return { status: 'draft', label: 'Info', icon: ShieldCheck, color: 'text-indigo-600' };
  }
};

export const AdminSystemNotificationsPage: React.FC = () => {
  const {
    adminNotifications,
    unreadAdminNotificationsCount,
    markAdminNotificationRead,
    markAdminNotificationUnread,
    markAllAdminNotificationsRead,
    deleteAdminNotification,
    deleteAdminNotificationsBulk,
  } = useApp();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<NotificationFilter>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedNotification, setSelectedNotification] = useState<AdminNotification | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<AdminNotification | null>(null);
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    setCurrentPage(1);
    setSelectedIds([]);
  }, [search, filter, pageSize]);

  useEffect(() => {
    // Clear selection when navigating between pages so off-page rows are never accidentally deleted.
    setSelectedIds([]);
  }, [currentPage]);

  const paginatedResult = useMemo(
    () =>
      queryPaginatedNotifications(adminNotifications, {
        page: currentPage,
        pageSize,
        search,
        filter,
      }),
    [adminNotifications, currentPage, pageSize, search, filter]
  );

  const highPriorityCount = useMemo(
    () => adminNotifications.filter(n => n.severity === 'error').length,
    [adminNotifications]
  );

  const handleConfirmSingleDelete = () => {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    try {
      const targetId = deleteTarget.id;
      deleteAdminNotification(targetId);
      setSelectedIds(prev => prev.filter(id => id !== targetId));
      if (selectedNotification?.id === targetId) {
        setSelectedNotification(null);
      }
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleConfirmBulkDelete = () => {
    if (selectedIds.length === 0 || isDeleting) return;
    setIsDeleting(true);
    try {
      const idsToDelete = [...selectedIds];
      deleteAdminNotificationsBulk(idsToDelete);
      if (selectedNotification && idsToDelete.includes(selectedNotification.id)) {
        setSelectedNotification(null);
      }
      setSelectedIds([]);
      setShowBulkDeleteConfirm(false);
    } finally {
      setIsDeleting(false);
    }
  };

  const activeDetails = selectedNotification
    ? adminNotifications.find(n => n.id === selectedNotification.id) || selectedNotification
    : null;

  const columns: Column<AdminNotification>[] = [
    {
      key: 'title',
      header: 'Notification Title',
      sortable: true,
      render: n => {
        const meta = getSeverityMeta(n.severity);
        const Icon = meta.icon;
        return (
          <div className="flex items-start gap-2.5 min-w-0">
            <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${meta.color}`} aria-hidden="true" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                {!n.read && <span className="w-1.5 h-1.5 rounded-full bg-primary-600 shrink-0" />}
                <span className={`truncate ${!n.read ? 'font-bold text-slate-900' : 'font-medium text-slate-700'}`}>
                  {n.title}
                </span>
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: 'severity',
      header: 'Priority / Type',
      sortable: true,
      render: n => {
        const meta = getSeverityMeta(n.severity);
        return <StatusBadge status={meta.status} label={meta.label} size="sm" />;
      },
    },
    {
      key: 'targetBusiness',
      header: 'Business Name',
      sortable: true,
      render: n => (
        <span className="font-medium text-slate-700">
          {n.targetBusiness || '—'}
        </span>
      ),
    },
    {
      key: 'timestamp',
      header: 'Date and Time',
      sortable: true,
      render: n => <span className="text-slate-500 font-mono text-[11px]">{n.timestamp}</span>,
    },
    {
      key: 'read',
      header: 'Status',
      sortable: true,
      render: n => (
        <StatusBadge
          status={n.read ? 'draft' : 'active'}
          label={n.read ? 'Read' : 'Unread'}
          size="sm"
          withDot={false}
        />
      ),
    },
    {
      key: 'actions',
      header: 'Action',
      align: 'right',
      render: n => (
        <div className="inline-flex items-center gap-1.5">
          <Button
            size="sm"
            variant="ghost"
            leftIcon={Eye}
            onClick={() => {
              setSelectedNotification(n);
              if (!n.read) markAdminNotificationRead(n.id);
            }}
          >
            View Details
          </Button>
          <Button
            size="sm"
            variant="secondary"
            leftIcon={n.read ? Mail : MailOpen}
            onClick={() =>
              n.read
                ? markAdminNotificationUnread(n.id)
                : markAdminNotificationRead(n.id)
            }
          >
            {n.read ? 'Mark Unread' : 'Mark Read'}
          </Button>
          <Button
            size="sm"
            variant="danger-outline"
            leftIcon={Trash2}
            disabled={isDeleting}
            aria-label={`Delete notification ${n.title}`}
            onClick={() => setDeleteTarget(n)}
          >
            Delete
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Notifications"
        subtitle="View and manage all platform notifications and system alerts."
        breadcrumbs={[
          { label: 'Admin', to: '/admin/dashboard' },
          { label: 'System Notifications' },
        ]}
        actions={
          unreadAdminNotificationsCount > 0 ? (
            <Button
              variant="secondary"
              leftIcon={CheckCheck}
              onClick={markAllAdminNotificationsRead}
            >
              Mark All Read
            </Button>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Total Notifications"
          value={adminNotifications.length}
          icon={Bell}
          iconColor="text-primary-600"
          iconBg="bg-primary-50 border-primary-100"
        />
        <StatCard
          title="Unread Notifications"
          value={unreadAdminNotificationsCount}
          icon={Mail}
          iconColor="text-amber-600"
          iconBg="bg-amber-50 border-amber-100"
        />
        <StatCard
          title="High Priority Notifications"
          value={highPriorityCount}
          icon={AlertCircle}
          iconColor="text-rose-600"
          iconBg="bg-rose-50 border-rose-100"
        />
      </div>

      <TableToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by notification title, business name, or description..."
        filters={[
          {
            id: 'notification-filter',
            label: 'Filter',
            selectedValue: filter,
            onChange: val => setFilter(val as NotificationFilter),
            options: [
              { label: 'All Notifications', value: 'all' },
              { label: 'Unread', value: 'unread' },
              { label: 'Read', value: 'read' },
              { label: 'High Priority', value: 'high' },
              { label: 'Warning', value: 'warning' },
              { label: 'Success', value: 'success' },
              { label: 'Info', value: 'info' },
            ],
          },
        ]}
        onResetFilters={() => {
          setSearch('');
          setFilter('all');
        }}
      />

      {selectedIds.length > 0 && (
        <div className="bg-indigo-50/80 border border-indigo-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-semibold text-indigo-900">
            {selectedIds.length} {selectedIds.length === 1 ? 'notification' : 'notifications'} selected on this page
          </span>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="secondary" onClick={() => setSelectedIds([])}>
              Clear Selection
            </Button>
            <Button
              size="sm"
              variant="danger"
              leftIcon={Trash2}
              disabled={isDeleting}
              onClick={() => setShowBulkDeleteConfirm(true)}
            >
              Delete Selected ({selectedIds.length})
            </Button>
          </div>
        </div>
      )}

      <DataTable
        data={paginatedResult.items}
        columns={columns}
        keyExtractor={n => n.id}
        selectable
        selectedKeys={selectedIds}
        onSelectionChange={setSelectedIds}
        enablePagination={false}
        emptyTitle="No notifications found"
        emptyDescription="Try clearing your search or switching the notification filter."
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
            itemLabel="notifications"
          />
        </div>
      )}

      {/* Notification Details Modal */}
      <Modal
        isOpen={!!activeDetails}
        onClose={() => setSelectedNotification(null)}
        title={activeDetails?.title}
        subtitle={activeDetails?.timestamp}
        footer={
          activeDetails ? (
            <>
              <Button variant="secondary" onClick={() => setSelectedNotification(null)}>
                Close
              </Button>
              <Button
                variant="secondary"
                onClick={() =>
                  activeDetails.read
                    ? markAdminNotificationUnread(activeDetails.id)
                    : markAdminNotificationRead(activeDetails.id)
                }
              >
                {activeDetails.read ? 'Mark as Unread' : 'Mark as Read'}
              </Button>
              {activeDetails.actionLink && (
                <Button
                  rightIcon={ArrowRight}
                  onClick={() => {
                    const link = activeDetails.actionLink!;
                    setSelectedNotification(null);
                    navigate(link);
                  }}
                >
                  Open Related Page
                </Button>
              )}
            </>
          ) : undefined
        }
      >
        {activeDetails && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <div>
                <p className="text-slate-400">Priority / Type</p>
                <div className="mt-1">
                  <StatusBadge
                    status={getSeverityMeta(activeDetails.severity).status}
                    label={getSeverityMeta(activeDetails.severity).label}
                    size="sm"
                  />
                </div>
              </div>
              <div>
                <p className="text-slate-400">Status</p>
                <div className="mt-1">
                  <StatusBadge
                    status={activeDetails.read ? 'draft' : 'active'}
                    label={activeDetails.read ? 'Read' : 'Unread'}
                    size="sm"
                    withDot={false}
                  />
                </div>
              </div>
              <div>
                <p className="text-slate-400">Business Name</p>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {activeDetails.targetBusiness || 'Platform System'}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Date and Time</p>
                <p className="font-mono text-slate-800 mt-0.5">{activeDetails.timestamp}</p>
              </div>
            </div>

            <div className="p-4 rounded-2xl border border-slate-200 bg-white">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                Description
              </p>
              <p className="text-slate-700 leading-relaxed">{activeDetails.message}</p>
            </div>
          </div>
        )}
      </Modal>
      {/* Individual Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={!!deleteTarget}
        onClose={() => !isDeleting && setDeleteTarget(null)}
        onConfirm={handleConfirmSingleDelete}
        variant="danger"
        title="Delete Notification"
        description="Are you sure you want to delete this notification?"
        confirmText="Delete"
        cancelText="Cancel"
        isLoading={isDeleting}
      />

      {/* Bulk Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={showBulkDeleteConfirm}
        onClose={() => !isDeleting && setShowBulkDeleteConfirm(false)}
        onConfirm={handleConfirmBulkDelete}
        variant="danger"
        title="Delete Selected Notifications"
        description={`Are you sure you want to delete ${selectedIds.length} selected ${selectedIds.length === 1 ? 'notification' : 'notifications'}?`}
        confirmText="Delete"
        cancelText="Cancel"
        isLoading={isDeleting}
      />
    </div>
  );
};

export default AdminSystemNotificationsPage;
