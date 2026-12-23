import React from 'react';
import { Loader2 } from 'lucide-react';

export interface LoadingStateProps {
  variant?: 'skeleton' | 'spinner' | 'table-skeleton' | 'stat-skeleton' | 'card-skeleton';
  message?: string;
  rows?: number;
  className?: string;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  variant = 'spinner',
  message = 'Loading data...',
  rows = 4,
  className = '',
}) => {
  if (variant === 'spinner') {
    return (
      <div
        role="status"
        aria-busy="true"
        className={`flex flex-col items-center justify-center p-12 text-center text-slate-500 ${className}`}
      >
        <Loader2 className="w-8 h-8 text-primary-600 animate-spin mb-3" aria-hidden="true" />
        <p className="text-xs font-medium text-slate-600">{message}</p>
      </div>
    );
  }

  if (variant === 'stat-skeleton') {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label={message}
        className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 ${className}`}
      >
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="rounded-2xl bg-white p-5 border border-slate-200/90 shadow-sm animate-pulse">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2.5 flex-1">
                <div className="h-3 w-24 bg-slate-200 rounded" />
                <div className="h-7 w-28 bg-slate-200 rounded-lg" />
              </div>
              <div className="w-11 h-11 rounded-xl bg-slate-100 shrink-0" />
            </div>
            <div className="mt-3.5 pt-2 border-t border-slate-100 flex items-center gap-2">
              <div className="h-4 w-12 bg-slate-100 rounded" />
              <div className="h-3 w-20 bg-slate-100 rounded" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'card-skeleton') {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label={message}
        className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 ${className}`}
      >
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm space-y-3 animate-pulse">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-100 shrink-0" />
              <div className="space-y-2 flex-1">
                <div className="h-4 w-2/3 bg-slate-200 rounded" />
                <div className="h-3 w-1/3 bg-slate-100 rounded" />
              </div>
            </div>
            <div className="h-3 w-full bg-slate-100 rounded" />
            <div className="h-3 w-4/5 bg-slate-100 rounded" />
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'table-skeleton') {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label={message}
        className={`space-y-3 p-4 bg-white rounded-2xl border border-slate-200 shadow-sm ${className}`}
      >
        <div className="h-9 bg-slate-100 rounded-xl animate-pulse" />
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="h-12 bg-slate-50 rounded-xl animate-pulse flex items-center gap-4 px-4">
            <div className="w-1/4 h-4 bg-slate-200 rounded" />
            <div className="w-1/3 h-4 bg-slate-200 rounded" />
            <div className="w-1/6 h-4 bg-slate-200 rounded" />
            <div className="w-1/6 h-4 bg-slate-200 rounded ml-auto" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div role="status" aria-busy="true" aria-label={message} className={`space-y-4 ${className}`}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="p-4 rounded-xl border border-slate-100 bg-white shadow-sm space-y-2 animate-pulse">
          <div className="h-4 bg-slate-200 rounded w-1/3" />
          <div className="h-3 bg-slate-100 rounded w-2/3" />
        </div>
      ))}
    </div>
  );
};

export default LoadingState;
