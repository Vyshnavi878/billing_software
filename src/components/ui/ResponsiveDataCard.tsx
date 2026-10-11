import React from 'react';

export interface DataField {
  label: string;
  value: React.ReactNode;
  icon?: React.ReactNode;
  highlight?: boolean;
}

export interface ResponsiveDataCardProps {
  id?: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  badge?: React.ReactNode;
  icon?: React.ReactNode;
  fields?: DataField[];
  actions?: React.ReactNode;
  onClick?: () => void;
  className?: string;
  selected?: boolean;
  onSelect?: (selected: boolean) => void;
}

export const ResponsiveDataCard: React.FC<ResponsiveDataCardProps> = ({
  title,
  subtitle,
  badge,
  icon,
  fields = [],
  actions,
  onClick,
  className = '',
  selected = false,
  onSelect,
}) => {
  return (
    <div
      onClick={onClick}
      className={`relative rounded-2xl bg-white p-4 border transition-all duration-200 ${
        selected ? 'border-primary-500 ring-2 ring-primary-500/10 bg-primary-50/20' : 'border-slate-200 shadow-2xs'
      } ${onClick ? 'cursor-pointer hover:border-slate-300 hover:shadow-xs active:scale-[0.99]' : ''} ${className}`}
    >
      {/* Top Header */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {onSelect && (
            <input
              type="checkbox"
              checked={selected}
              onChange={e => {
                e.stopPropagation();
                onSelect(e.target.checked);
              }}
              className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500 cursor-pointer"
            />
          )}
          {icon && (
            <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center shrink-0 text-slate-600">
              {icon}
            </div>
          )}
          <div className="min-w-0">
            <h4 className="text-sm font-bold text-slate-900 truncate">{title}</h4>
            {subtitle && <p className="text-xs text-slate-500 truncate mt-0.5">{subtitle}</p>}
          </div>
        </div>

        {badge && <div className="shrink-0">{badge}</div>}
      </div>

      {/* Key-Value Fields Grid */}
      {fields.length > 0 && (
        <div className="grid grid-cols-2 gap-2.5 py-2.5 border-y border-slate-100 my-2.5 text-xs">
          {fields.map((field, idx) => (
            <div key={idx} className="space-y-0.5 min-w-0">
              <span className="text-[11px] font-medium text-slate-400 block truncate">
                {field.label}
              </span>
              <div
                className={`truncate ${
                  field.highlight ? 'font-bold text-slate-900' : 'text-slate-700 font-medium'
                }`}
              >
                {field.value}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Actions footer */}
      {actions && (
        <div
          className="flex items-center justify-end gap-2 pt-1"
          onClick={e => e.stopPropagation()}
        >
          {actions}
        </div>
      )}
    </div>
  );
};

export default ResponsiveDataCard;
