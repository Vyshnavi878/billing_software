import React, { useState, useRef, useEffect } from 'react';
import { Calendar, ChevronDown, Check } from 'lucide-react';

export interface DateRange {
  startDate: string;
  endDate: string;
  preset?: string;
}

export interface DateRangePickerProps {
  value: DateRange;
  onChange: (range: DateRange) => void;
  className?: string;
}

const presets = [
  { label: 'All Time', value: 'all' },
  { label: 'Today', value: 'today' },
  { label: 'Last 7 Days', value: '7d' },
  { label: 'This Month', value: 'this_month' },
  { label: 'Last 30 Days', value: '30d' },
  { label: 'Custom Range', value: 'custom' },
];

export const DateRangePicker: React.FC<DateRangePickerProps> = ({
  value,
  onChange,
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState(value.preset || 'all');
  const [customStart, setCustomStart] = useState(value.startDate || '');
  const [customEnd, setCustomEnd] = useState(value.endDate || '');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (value.preset) setSelectedPreset(value.preset);
  }, [value.preset]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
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

  const handleSelectPreset = (presetVal: string) => {
    setSelectedPreset(presetVal);
    const today = new Date();
    const formatDate = (d: Date) => d.toISOString().slice(0, 10);

    if (presetVal === 'all') {
      onChange({ startDate: '', endDate: '', preset: 'all' });
      setOpen(false);
    } else if (presetVal === 'today') {
      const d = formatDate(today);
      onChange({ startDate: d, endDate: d, preset: 'today' });
      setOpen(false);
    } else if (presetVal === '7d') {
      const start = new Date();
      start.setDate(today.getDate() - 7);
      onChange({ startDate: formatDate(start), endDate: formatDate(today), preset: '7d' });
      setOpen(false);
    } else if (presetVal === 'this_month') {
      const start = new Date(today.getFullYear(), today.getMonth(), 1);
      onChange({ startDate: formatDate(start), endDate: formatDate(today), preset: 'this_month' });
      setOpen(false);
    } else if (presetVal === '30d') {
      const start = new Date();
      start.setDate(today.getDate() - 30);
      onChange({ startDate: formatDate(start), endDate: formatDate(today), preset: '30d' });
      setOpen(false);
    }
  };

  const handleApplyCustom = () => {
    if (customStart && customEnd) {
      onChange({ startDate: customStart, endDate: customEnd, preset: 'custom' });
      setOpen(false);
    }
  };

  const getLabel = () => {
    const matched = presets.find(p => p.value === value.preset);
    if (matched && matched.value !== 'custom') return matched.label;
    if (value.startDate && value.endDate) return `${value.startDate} to ${value.endDate}`;
    return 'Select Date';
  };

  return (
    <div className={`relative inline-block ${className}`} ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen(prev => !prev)}
        className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shadow-2xs transition-all duration-200 cursor-pointer"
        aria-expanded={open}
      >
        <Calendar className="w-3.5 h-3.5 text-slate-400" />
        <span className="truncate max-w-[150px]">{getLabel()}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1.5 w-64 bg-white rounded-2xl shadow-xl border border-slate-100 p-3 z-40 animate-scale-in">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 px-1">
            Date Presets
          </p>
          <div className="space-y-1 mb-3">
            {presets.map(p => {
              const isSelected = selectedPreset === p.value;
              return (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => handleSelectPreset(p.value)}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-primary-50 text-primary-700 font-bold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>{p.label}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-primary-600" />}
                </button>
              );
            })}
          </div>

          {selectedPreset === 'custom' && (
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-semibold text-slate-500 block mb-1">From</label>
                  <input
                    type="date"
                    value={customStart}
                    onChange={e => setCustomStart(e.target.value)}
                    className="w-full text-xs p-1.5 border border-slate-200 rounded-lg outline-none focus:border-primary-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-slate-500 block mb-1">To</label>
                  <input
                    type="date"
                    value={customEnd}
                    onChange={e => setCustomEnd(e.target.value)}
                    className="w-full text-xs p-1.5 border border-slate-200 rounded-lg outline-none focus:border-primary-500"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={handleApplyCustom}
                disabled={!customStart || !customEnd}
                className="w-full py-1.5 bg-primary-600 hover:bg-primary-700 text-white font-semibold text-xs rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
              >
                Apply Range
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default DateRangePicker;
