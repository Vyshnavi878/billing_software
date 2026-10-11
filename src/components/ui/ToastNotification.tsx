import React from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';
import type { ToastNotification as ToastNotificationType } from '../../context/AppContext';

export interface ToastNotificationProps {
  toast: ToastNotificationType | null;
  onDismiss?: () => void;
}

export const ToastNotification: React.FC<ToastNotificationProps> = ({ toast, onDismiss }) => {
  if (!toast) return null;

  const getToastStyles = () => {
    switch (toast.type) {
      case 'success':
        return {
          bg: 'bg-slate-900 text-white border-slate-800',
          icon: <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />,
        };
      case 'error':
        return {
          bg: 'bg-rose-600 text-white border-rose-500',
          icon: <AlertCircle className="w-4 h-4 text-rose-200 shrink-0" />,
        };
      case 'warning':
        return {
          bg: 'bg-amber-600 text-white border-amber-500',
          icon: <AlertTriangle className="w-4 h-4 text-amber-200 shrink-0" />,
        };
      case 'info':
      default:
        return {
          bg: 'bg-primary-600 text-white border-primary-500',
          icon: <Info className="w-4 h-4 text-primary-200 shrink-0" />,
        };
    }
  };

  const { bg, icon } = getToastStyles();

  return (
    <div className="fixed bottom-20 sm:bottom-6 right-4 sm:right-6 z-50 animate-fade-in pointer-events-auto">
      <div
        className={`flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl border text-sm font-medium transition-all duration-300 max-w-md ${bg}`}
        role="status"
        aria-live="polite"
      >
        {icon}
        <span className="truncate">{toast.message}</span>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="p-1 hover:bg-white/20 rounded-lg transition-colors ml-1 cursor-pointer"
            aria-label="Dismiss toast"
          >
            <X className="w-3.5 h-3.5 opacity-80" />
          </button>
        )}
      </div>
    </div>
  );
};

export default ToastNotification;
