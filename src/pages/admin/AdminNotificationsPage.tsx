import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell, AlertTriangle, AlertCircle, CheckCircle2,
  Trash2, Check, ArrowRight, ShieldCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { StatusBadge, EmptyState } from '../../components/ui';
import type { AdminNotification } from '../../types';

export const AdminNotificationsPage: React.FC = () => {
  const {
    adminNotifications, markAdminNotificationRead, deleteAdminNotification, showToast,
  } = useApp();
  const navigate = useNavigate();

  const [filter, setFilter] = useState<'all' | 'unread' | 'warnings'>('all');

  const filtered = adminNotifications.filter(n => {
    if (filter === 'unread') return !n.read;
    if (filter === 'warnings') return n.severity === 'warning' || n.severity === 'error';
    return true;
  });

  const getSeverityIcon = (sev: AdminNotification['severity']) => {
    switch (sev) {
      case 'error':
        return <AlertCircle className="w-4 h-4 text-rose-600" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-amber-600" />;
      case 'success':
        return <CheckCircle2 className="w-4 h-4 text-emerald-600" />;
      case 'info':
      default:
        return <ShieldCheck className="w-4 h-4 text-indigo-600" />;
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Platform Notifications & Alerts</h1>
          <p className="text-xs text-slate-500 mt-1">
            System notices, subscription dunning alerts, and merchant lifecycle events
          </p>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            filter === 'all'
              ? 'bg-indigo-600 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          All ({adminNotifications.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter('unread')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            filter === 'unread'
              ? 'bg-indigo-600 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Unread ({adminNotifications.filter(n => !n.read).length})
        </button>
        <button
          type="button"
          onClick={() => setFilter('warnings')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            filter === 'warnings'
              ? 'bg-indigo-600 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          High Priority ({adminNotifications.filter(n => n.severity === 'error' || n.severity === 'warning').length})
        </button>
      </div>

      {/* Notification list */}
      <div className="space-y-3">
        {filtered.length > 0 ? (
          filtered.map(notification => (
            <div
              key={notification.id}
              className={`p-4 rounded-2xl border transition-all duration-200 flex items-start justify-between gap-4 ${
                notification.read
                  ? 'bg-white border-slate-200'
                  : 'bg-indigo-50/40 border-indigo-200/80 shadow-2xs'
              }`}
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0 shadow-2xs mt-0.5">
                  {getSeverityIcon(notification.severity)}
                </div>

                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-xs font-bold text-slate-900">{notification.title}</h4>
                    {!notification.read && (
                      <span className="w-2 h-2 rounded-full bg-indigo-600" />
                    )}
                    {notification.targetBusiness && (
                      <span className="text-[10px] bg-slate-100 text-slate-600 font-semibold px-2 py-0.5 rounded-md">
                        {notification.targetBusiness}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {notification.message}
                  </p>
                  <p className="text-[10px] text-slate-400 font-mono">{notification.timestamp}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {notification.actionLink && (
                  <button
                    type="button"
                    onClick={() => {
                      markAdminNotificationRead(notification.id);
                      navigate(notification.actionLink!);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition-colors cursor-pointer"
                  >
                    <span>Inspect</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                )}
                {!notification.read && (
                  <button
                    type="button"
                    onClick={() => markAdminNotificationRead(notification.id)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
                    title="Mark as read"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => deleteAdminNotification(notification.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                  title="Delete notification"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        ) : (
          <EmptyState
            title="All notifications cleared"
            description="No active platform notices matching this filter at this time."
          />
        )}
      </div>
    </div>
  );
};

export default AdminNotificationsPage;
