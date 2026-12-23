import React from 'react';
import { ArrowUpRight, ArrowDownRight, type LucideIcon } from 'lucide-react';

export interface StatCardProps {
  title: string;
  value: string | number;
  change?: number;
  changePeriod?: string;
  icon?: LucideIcon;
  iconColor?: string;
  iconBg?: string;
  subtitle?: string;
  badge?: React.ReactNode;
  isLoading?: boolean;
  onClick?: () => void;
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  change,
  changePeriod = 'vs last period',
  icon: Icon,
  iconColor = 'text-primary-600',
  iconBg = 'bg-primary-50 border-primary-100',
  subtitle,
  badge,
  isLoading = false,
  onClick,
  className = '',
}) => {
  if (isLoading) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label={`Loading ${title}`}
        className={`rounded-2xl bg-white p-5 border border-slate-200/90 shadow-sm animate-pulse ${className}`}
      >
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
    );
  }

  const isPositive = typeof change === 'number' && change >= 0;

  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? e => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={`relative overflow-hidden rounded-2xl bg-white p-5 border border-slate-200/90 shadow-sm transition-all duration-200 ${
        onClick
          ? 'cursor-pointer hover:shadow-md hover:border-slate-300 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40'
          : ''
      } ${className}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
          <div className="flex items-baseline gap-2">
            <h3 className="text-2xl font-bold tracking-tight text-slate-900">{value}</h3>
            {badge && <div>{badge}</div>}
          </div>
        </div>

        {Icon && (
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center border shrink-0 ${iconBg}`}
          >
            <Icon className={`w-5 h-5 ${iconColor}`} />
          </div>
        )}
      </div>

      {(typeof change === 'number' || subtitle) && (
        <div className="mt-3.5 flex items-center gap-2 pt-2 border-t border-slate-100 text-xs">
          {typeof change === 'number' && (
            <span
              className={`inline-flex items-center font-bold px-1.5 py-0.5 rounded-md ${
                isPositive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
              }`}
            >
              {isPositive ? (
                <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" />
              ) : (
                <ArrowDownRight className="w-3.5 h-3.5 mr-0.5" />
              )}
              {isPositive ? `+${change}%` : `${change}%`}
            </span>
          )}
          <span className="text-slate-500 truncate">{subtitle || changePeriod}</span>
        </div>
      )}
    </div>
  );
};

export default StatCard;
