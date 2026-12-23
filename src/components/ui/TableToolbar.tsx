import React from 'react';
import { RotateCcw } from 'lucide-react';
import SearchInput from './SearchInput';
import FilterDropdown, { type FilterOption } from './FilterDropdown';
import SortDropdown, { type SortOption } from './SortDropdown';
import DateRangePicker, { type DateRange } from './DateRangePicker';

export interface ToolbarFilterConfig {
  id: string;
  label: string;
  options: FilterOption[];
  selectedValue: string;
  onChange: (value: string) => void;
}

export interface TableToolbarProps {
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  filters?: ToolbarFilterConfig[];
  sortOptions?: SortOption[];
  sortValue?: string;
  onSortChange?: (value: string) => void;
  dateRange?: DateRange;
  onDateRangeChange?: (range: DateRange) => void;
  onResetFilters?: () => void;
  hasActiveFilters?: boolean;
  rightSlot?: React.ReactNode;
  className?: string;
}

export const TableToolbar: React.FC<TableToolbarProps> = ({
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search...',
  filters = [],
  sortOptions,
  sortValue = '',
  onSortChange,
  dateRange,
  onDateRangeChange,
  onResetFilters,
  hasActiveFilters,
  rightSlot,
  className = '',
}) => {
  const computedActive =
    hasActiveFilters ??
    Boolean(
      (searchValue && searchValue.trim().length > 0) ||
        filters.some(f => f.selectedValue && f.selectedValue !== 'all') ||
        (dateRange && dateRange.preset && dateRange.preset !== 'all')
    );

  return (
    <div
      className={`flex flex-col md:flex-row md:items-center justify-between gap-3 p-3.5 bg-white rounded-2xl border border-slate-200/90 shadow-sm ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1 min-w-0">
        {onSearchChange && (
          <SearchInput
            value={searchValue || ''}
            onChange={onSearchChange}
            placeholder={searchPlaceholder}
            className="w-full sm:w-64 lg:w-72 shrink-0"
          />
        )}

        <div className="flex items-center gap-2 flex-wrap">
          {filters.map(f => (
            <FilterDropdown
              key={f.id}
              label={f.label}
              options={f.options}
              selectedValue={f.selectedValue}
              onChange={f.onChange}
            />
          ))}

          {dateRange && onDateRangeChange && (
            <DateRangePicker value={dateRange} onChange={onDateRangeChange} />
          )}

          {sortOptions && onSortChange && (
            <SortDropdown
              options={sortOptions}
              value={sortValue}
              onChange={onSortChange}
            />
          )}

          {onResetFilters && computedActive && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-semibold text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {rightSlot && (
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {rightSlot}
        </div>
      )}
    </div>
  );
};

export default TableToolbar;
