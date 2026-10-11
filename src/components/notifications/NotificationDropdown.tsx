import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ArrowRight, CheckCheck, BellOff, ShieldAlert } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { Notification, AdminNotification } from '../../types';
import NotificationItem from './NotificationItem';
import DeleteNotificationModal from './DeleteNotificationModal';

interface NotificationDropdownProps {
  onClose: () => void;
}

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
    deleteAdminNotification,
  } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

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
    } else {
      navigate('/admin/notifications');
    }
  };

  const handleViewAll = () => {
    onClose();
    navigate(isAdmin ? '/admin/notifications' : '/notifications');
  };

  const handleMarkAllRead = () => {
    if (isAdmin) {
      adminNotifications.forEach(n => {
        if (!n.read) markAdminNotificationRead(n.id);
      });
    } else {
      markAllNotificationsAsRead();
    }
  };

  const handleDeleteNotification = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteTargetId(id);
  };

  const confirmDelete = () => {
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
        aria-label="Recent notifications"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-slate-900 text-sm">
              {isAdmin ? 'Platform Alerts' : 'Notifications'}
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

            <button
              type="button"
              onClick={handleViewAll}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
            >
              View All
            </button>
          </div>
        </div>

        {/* Notification list */}
        <div className="max-h-80 overflow-y-auto scrollbar-thin divide-y divide-slate-50">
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
            recentAdminNotifications.map(n => (
              <div
                key={n.id}
                onClick={() => handleSelectAdminNotification(n)}
                className={`p-3.5 flex items-start gap-3 hover:bg-slate-50 transition-colors cursor-pointer ${
                  !n.read ? 'bg-indigo-50/20' : 'bg-white'
                }`}
              >
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border ${
                  n.severity === 'error' ? 'bg-rose-50 border-rose-200 text-rose-600' :
                  n.severity === 'warning' ? 'bg-amber-50 border-amber-200 text-amber-600' :
                  'bg-indigo-50 border-indigo-200 text-indigo-600'
                }`}>
                  <ShieldAlert className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <h4 className={`text-xs truncate ${!n.read ? 'font-bold text-slate-900' : 'font-medium text-slate-700'}`}>
                      {n.title}
                    </h4>
                    <span className="text-[10px] text-slate-400 font-mono shrink-0">{n.timestamp.slice(11, 16)}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">{n.message}</p>
                </div>
              </div>
            ))
          )}

          {((!isAdmin && recentNotifications.length === 0) || (isAdmin && recentAdminNotifications.length === 0)) && (
            <div className="p-8 text-center space-y-2">
              <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <BellOff className="w-5 h-5" />
              </div>
              <p className="text-xs font-bold text-slate-700">No notifications yet</p>
              <p className="text-[11px] text-slate-400">
                You're all caught up. New updates will appear here.
              </p>
            </div>
          )}
        </div>

        {/* Footer with View All Notifications Link */}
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
      </div>

      {/* Delete Confirmation Modal */}
      <DeleteNotificationModal
        isOpen={!!deleteTargetId}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={confirmDelete}
        isClearAll={false}
      />
    </>
  );
};

export default NotificationDropdown;
