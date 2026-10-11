import React from 'react';
import { Loader2 } from 'lucide-react';

export interface LoadingStateProps {
  variant?: 'skeleton' | 'spinner' | 'table-skeleton';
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
        className={`flex flex-col items-center justify-center p-12 text-center text-slate-500 ${className}`}
      >
        <Loader2 className="w-8 h-8 text-primary-600 animate-spin mb-3" />
        <p className="text-xs font-medium text-slate-600">{message}</p>
      </div>
    );
  }

  if (variant === 'table-skeleton') {
    return (
      <div className={`space-y-3 p-4 bg-white rounded-2xl border border-slate-200 ${className}`}>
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
    <div className={`space-y-4 ${className}`}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="p-4 rounded-xl border border-slate-100 bg-white shadow-2xs space-y-2 animate-pulse">
          <div className="h-4 bg-slate-200 rounded w-1/3" />
          <div className="h-3 bg-slate-100 rounded w-2/3" />
        </div>
      ))}
    </div>
  );
};

export default LoadingState;
