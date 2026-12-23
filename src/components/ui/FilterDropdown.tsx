import React, { useState, useRef, useEffect } from 'react';
import { Filter, ChevronDown, Check, X } from 'lucide-react';

export interface FilterOption {
  label: string;
  value: string;
  count?: number;
}

export interface FilterDropdownProps {
  label: string;
  options: FilterOption[];
  selectedValue: string;
  onChange: (value: string) => void;
  className?: string;
}

export const FilterDropdown: React.FC<FilterDropdownProps> = ({
  label,
  options,
  selectedValue,
  onChange,
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const activeOption = options.find(o => o.value === selectedValue);
  const isFiltered = selectedValue !== '' && selectedValue !== 'all';

  return (
    <div className={`relative inline-block ${className}`} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setOpen(prev => !prev)}
        className={`flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl border transition-all duration-200 cursor-pointer ${
          isFiltered
            ? 'bg-primary-50 text-primary-700 border-primary-200 hover:bg-primary-100/70 shadow-2xs'
            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 shadow-2xs'
        }`}
        aria-expanded={open}
      >
        <Filter className={`w-3.5 h-3.5 ${isFiltered ? 'text-primary-600' : 'text-slate-400'}`} />
        <span>{activeOption && isFiltered ? `${label}: ${activeOption.label}` : label}</span>
        {isFiltered && (
          <span
            onClick={e => {
              e.stopPropagation();
              onChange('all');
            }}
            className="p-0.5 hover:bg-primary-200/60 rounded-full"
            title="Reset filter"
          >
            <X className="w-3 h-3 text-primary-600" />
          </span>
        )}
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1.5 w-52 bg-white rounded-2xl shadow-xl border border-slate-100 py-1.5 z-40 animate-scale-in">
          <div className="px-3 py-1.5 border-b border-slate-100 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Filter by {label}
            </span>
            {isFiltered && (
              <button
                type="button"
                onClick={() => {
                  onChange('all');
                  setOpen(false);
                }}
                className="text-[11px] font-semibold text-primary-600 hover:underline cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
          <div className="max-h-60 overflow-y-auto scrollbar-thin py-1">
            {options.map(option => {
              const isSelected = selectedValue === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2 text-xs text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-primary-50/80 text-primary-800 font-bold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="truncate">{option.label}</span>
                  <div className="flex items-center gap-1.5 ml-2">
                    {typeof option.count === 'number' && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500 font-medium">
                        {option.count}
                      </span>
                    )}
                    {isSelected && <Check className="w-3.5 h-3.5 text-primary-600 shrink-0" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default FilterDropdown;
