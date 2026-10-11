import React, { useState, useMemo } from 'react';
import { ShieldCheck, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SearchInput, StatusBadge, DataTable, ResponsiveDataCard } from '../../components/ui';
import type { AuditLog } from '../../types';

export const AdminAuditLogsPage: React.FC = () => {
  const { auditLogs } = useApp();
  const [search, setSearch] = useState('');

  const filteredLogs = useMemo(() => {
    return auditLogs.filter(log => {
      if (!search) return true;
      const q = search.toLowerCase();
      return (
        log.actor.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.details.toLowerCase().includes(q) ||
        (log.tenantName && log.tenantName.toLowerCase().includes(q))
      );
    });
  }, [auditLogs, search]);

  const columns = [
    {
      key: 'timestamp',
      header: 'Timestamp',
      sortable: true,
      render: (log: AuditLog) => (
        <span className="text-slate-500 font-mono text-xs">{log.timestamp}</span>
      ),
    },
    {
      key: 'action',
      header: 'Action / Event',
      sortable: true,
      render: (log: AuditLog) => (
        <span className="font-bold text-slate-900">{log.action}</span>
      ),
    },
    {
      key: 'tenantName',
      header: 'Tenant',
      sortable: true,
      render: (log: AuditLog) => (
        <span className="text-slate-700 font-medium">{log.tenantName || 'Global Platform'}</span>
      ),
    },
    {
      key: 'actor',
      header: 'Actor & Role',
      render: (log: AuditLog) => (
        <div>
          <span className="font-semibold text-slate-800 block">{log.actor}</span>
          <span className="text-[10px] text-slate-400 capitalize block">{log.role.replace('_', ' ')}</span>
        </div>
      ),
    },
    {
      key: 'details',
      header: 'Event Details',
      render: (log: AuditLog) => (
        <span className="text-slate-600 text-xs">{log.details}</span>
      ),
    },
    {
      key: 'status',
      header: 'Result',
      render: (log: AuditLog) => (
        <StatusBadge status={log.status} size="sm" />
      ),
    },
    {
      key: 'ipAddress',
      header: 'IP Address',
      render: (log: AuditLog) => (
        <span className="font-mono text-slate-400 text-xs">{log.ipAddress}</span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-slate-900">Security & System Audit Trail</h1>
        <p className="text-xs text-slate-500 mt-1">
          Immutable historical log of security events, administrative changes, and billing actions
        </p>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search logs by actor, action, tenant, or details..."
        />
      </div>

      {/* DataTable */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
        <DataTable
          data={filteredLogs}
          columns={columns}
          keyExtractor={l => l.id}
          pageSize={8}
          emptyTitle="No audit logs found"
          emptyDescription="No events match your search query."
          renderMobileCard={log => (
            <ResponsiveDataCard
              title={log.action}
              subtitle={log.timestamp}
              badge={<StatusBadge status={log.status} size="sm" />}
              fields={[
                { label: 'Actor', value: log.actor },
                { label: 'Tenant', value: log.tenantName || 'Global Platform' },
                { label: 'IP', value: log.ipAddress },
                { label: 'Details', value: log.details },
              ]}
            />
          )}
        />
      </div>
    </div>
  );
};

export default AdminAuditLogsPage;
