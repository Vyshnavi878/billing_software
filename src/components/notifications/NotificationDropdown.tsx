import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  ArrowRight, CheckCheck, BellOff, AlertCircle, AlertTriangle,
  CheckCircle2, ShieldCheck, Check, Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { Notification, AdminNotification } from '../../types';
import NotificationItem from './NotificationItem';
import DeleteNotificationModal from './DeleteNotificationModal';

interface NotificationDropdownProps {
  onClose: () => void;
}

const getAdminSeverityStyle = (severity: AdminNotification['severity']) => {
  switch (severity) {
    case 'error':
      return {
        icon: AlertCircle,
        box: 'bg-rose-50 border-rose-200 text-rose-600',
        pill: 'bg-rose-50 text-rose-700 border-rose-200',
        label: 'High',
      };
    case 'warning':
      return {
        icon: AlertTriangle,
        box: 'bg-amber-50 border-amber-200 text-amber-600',
        pill: 'bg-amber-50 text-amber-700 border-amber-200',
        label: 'Warning',
      };
    case 'success':
      return {
        icon: CheckCircle2,
        box: 'bg-emerald-50 border-emerald-200 text-emerald-600',
        pill: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        label: 'Success',
      };
    default:
      return {
        icon: ShieldCheck,
        box: 'bg-indigo-50 border-indigo-200 text-indigo-600',
        pill: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        label: 'Info',
      };
  }
};

export const NotificationDropdown: React.FC<NotificationDropdownProps> = ({ onClose }) => {
  const {
    notifications,
    unreadNotificationsCount,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    deleteNotification,
    adminNotifications,
    unreadAdminNotificationsCount,
    markAdminNotificationRead,
    markAllAdminNotificationsRead,
    deleteAdminNotification,
  } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [clearAllConfirm, setClearAllConfirm] = useState(false);

  const isAdmin = location.pathname.startsWith('/admin');
  const unreadCount = isAdmin ? unreadAdminNotificationsCount : unreadNotificationsCount;

  const handleSelectNotification = (notification: Notification) => {
    if (!notification.read) {
      markNotificationAsRead(notification.id);
    }
    onClose();
    if (notification.targetPath) {
      navigate(notification.targetPath);
    }
  };

  const handleSelectAdminNotification = (n: AdminNotification) => {
    if (!n.read) {
      markAdminNotificationRead(n.id);
    }
    onClose();
    if (n.actionLink) {
      navigate(n.actionLink);
    }
  };

  const handleViewAll = () => {
    onClose();
    navigate(isAdmin ? '/admin/system-notifications' : '/notifications');
  };

  const handleMarkAllRead = () => {
    if (isAdmin) {
      markAllAdminNotificationsRead();
    } else {
      markAllNotificationsAsRead();
    }
  };

  const handleDeleteNotification = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteTargetId(id);
  };

  const handleMarkOneAdminRead = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    markAdminNotificationRead(id);
  };

  const confirmDelete = () => {
    if (clearAllConfirm && isAdmin) {
      adminNotifications.forEach(n => deleteAdminNotification(n.id));
      setClearAllConfirm(false);
      return;
    }
    if (deleteTargetId) {
      if (isAdmin) {
        deleteAdminNotification(deleteTargetId);
      } else {
        deleteNotification(deleteTargetId);
      }
      setDeleteTargetId(null);
    }
  };

  const recentNotifications = notifications.slice(0, 5);
  const recentAdminNotifications = adminNotifications.slice(0, 5);

  return (
    <>
      <div
        className="absolute -right-14 sm:right-0 top-full mt-2 w-[calc(100vw-32px)] max-w-sm sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden animate-scale-in z-50"
        role="dialog"
        aria-label={isAdmin ? 'System notifications' : 'Recent notifications'}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-slate-900 text-sm">
              {isAdmin ? 'System Notifications' : 'Notifications'}
            </h3>
            {unreadCount > 0 ? (
              <span className="text-[11px] font-semibold text-primary-600 bg-primary-50 px-2 py-0.5 rounded-full">
                {unreadCount} new
              </span>
            ) : (
              <span className="text-[11px] text-slate-400 font-medium">All caught up</span>
            )}
          </div>

          <div className="flex items-center gap-3">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-700 transition-colors cursor-pointer"
                title="Mark all notifications as read"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Mark all read</span>
              </button>
            )}

            {!isAdmin && (
              <button
                type="button"
                onClick={handleViewAll}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
              >
                View All
              </button>
            )}
          </div>
        </div>

        {/* Notification list */}
        <div className="max-h-96 overflow-y-auto scrollbar-thin divide-y divide-slate-50">
          {!isAdmin && recentNotifications.length > 0 && (
            recentNotifications.map(notification => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                compact
                onClick={handleSelectNotification}
                onDelete={handleDeleteNotification}
              />
            ))
          )}

          {isAdmin && recentAdminNotifications.length > 0 && (
            recentAdminNotifications.map(n => {
              const sev = getAdminSeverityStyle(n.severity);
              const SevIcon = sev.icon;
              return (
                <div
                  key={n.id}
                  onClick={() => handleSelectAdminNotification(n)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && handleSelectAdminNotification(n)}
                  className={`p-3.5 flex items-start gap-3 hover:bg-slate-50 transition-colors cursor-pointer ${
                    !n.read ? 'bg-indigo-50/30' : 'bg-white'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border ${sev.box}`}>
                    <SevIcon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {!n.read && (
                          <span className="w-1.5 h-1.5 rounded-full bg-primary-600 shrink-0" aria-label="Unread" />
                        )}
                        <h4 className={`text-xs truncate ${!n.read ? 'font-bold text-slate-900' : 'font-medium text-slate-700'}`}>
                          {n.title}
                        </h4>
                      </div>
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border shrink-0 uppercase ${sev.pill}`}>
                        {sev.label}
                      </span>
                    </div>

                    {n.targetBusiness && (
                      <p className="text-[10px] font-semibold text-indigo-700 mt-0.5 truncate">
                        {n.targetBusiness}
                      </p>
                    )}

                    <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5 leading-snug">
                      {n.message}
                    </p>

                    <div className="flex items-center justify-between gap-2 mt-1.5">
                      <span className="text-[10px] text-slate-400">{n.timestamp}</span>
                      <div className="flex items-center gap-1">
                        {!n.read && (
                          <button
                            type="button"
                            onClick={e => handleMarkOneAdminRead(n.id, e)}
                            className="p-1 rounded-md text-primary-600 hover:bg-primary-50 transition-colors cursor-pointer"
                            title="Mark as read"
                            aria-label="Mark as read"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={e => handleDeleteNotification(n.id, e)}
                          className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Clear notification"
                          aria-label="Clear notification"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {((!isAdmin && recentNotifications.length === 0) || (isAdmin && adminNotifications.length === 0)) && (
            <div className="p-8 text-center space-y-2">
              <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <BellOff className="w-5 h-5" />
              </div>
              <p className="text-xs font-bold text-slate-700">No notifications yet</p>
              <p className="text-[11px] text-slate-400">
                You&apos;re all caught up. Automatic system alerts will appear here.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        {!isAdmin ? (
          <div className="p-2.5 border-t border-slate-100 bg-slate-50/50">
            <button
              type="button"
              onClick={handleViewAll}
              className="flex items-center justify-center gap-1.5 w-full py-2.5 px-3 text-xs font-bold text-primary-600 hover:text-primary-700 hover:bg-primary-50/60 rounded-xl transition-all cursor-pointer"
            >
              <span>View All Notifications</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="p-2.5 border-t border-slate-100 bg-slate-50/50 space-y-2">
            {adminNotifications.length > 0 && (
              <div className="px-2 flex items-center justify-between text-[11px] text-slate-500">
                <span>
                  Showing {recentAdminNotifications.length} of {adminNotifications.length} alerts
                </span>
                <button
                  type="button"
                  onClick={() => setClearAllConfirm(true)}
                  className="font-semibold text-rose-600 hover:text-rose-700 transition-colors cursor-pointer"
                >
                  Clear All
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={handleViewAll}
              className="flex items-center justify-center gap-1.5 w-full py-2 px-3 text-xs font-bold text-primary-600 hover:text-primary-700 hover:bg-primary-50/60 rounded-xl transition-all cursor-pointer"
            >
              <span>View All Notifications</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Delete / Clear Confirmation Modal */}
      <DeleteNotificationModal
        isOpen={!!deleteTargetId || clearAllConfirm}
        onClose={() => {
          setDeleteTargetId(null);
          setClearAllConfirm(false);
        }}
        onConfirm={confirmDelete}
        isClearAll={clearAllConfirm}
      />
    </>
  );
};

export default NotificationDropdown;
