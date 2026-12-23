import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface PaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  pageSizeOptions?: number[];
  onPageSizeChange?: (size: number) => void;
  itemLabel?: string;
  className?: string;
  compact?: boolean;
}

const getPageNumbers = (current: number, total: number): (number | 'ellipsis')[] => {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | 'ellipsis')[] = [1];
  if (current > 3) pages.push('ellipsis');

  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  if (current < total - 2) pages.push('ellipsis');
  pages.push(total);
  return pages;
};

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  pageSizeOptions,
  onPageSizeChange,
  itemLabel = 'results',
  className = '',
  compact = false,
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startItem = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endItem = Math.min(safePage * pageSize, totalItems);
  const pages = getPageNumbers(safePage, totalPages);

  return (
    <nav
      aria-label="Pagination"
      className={`flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 ${className}`}
    >
      <div className="flex items-center gap-3 flex-wrap justify-center sm:justify-start">
        <span>
          Showing{' '}
          <span className="font-semibold text-slate-700">
            {totalItems === 0 ? 0 : `${startItem}–${endItem}`}
          </span>{' '}
          of <span className="font-semibold text-slate-700">{totalItems}</span> {itemLabel}
        </span>

        {pageSizeOptions && onPageSizeChange && pageSizeOptions.length > 0 && (
          <label className="inline-flex items-center gap-1.5">
            <span className="text-slate-400">Rows:</span>
            <select
              value={pageSize}
              onChange={e => onPageSizeChange(Number(e.target.value))}
              aria-label="Rows per page"
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 cursor-pointer"
            >
              {pageSizeOptions.map(size => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, safePage - 1))}
          disabled={safePage === 1}
          aria-label="Previous page"
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-600
            hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer
            focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40
            disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {compact ? (
          <span className="px-2.5 font-medium text-slate-600">
            Page <span className="font-semibold text-slate-900">{safePage}</span> of {totalPages}
          </span>
        ) : (
          <div className="hidden sm:flex items-center gap-1">
            {pages.map((p, idx) =>
              p === 'ellipsis' ? (
                <span key={`e-${idx}`} className="w-8 h-8 inline-flex items-center justify-center text-slate-400">
                  …
                </span>
              ) : (
                <button
                  key={p}
                  type="button"
                  onClick={() => onPageChange(p)}
                  aria-current={p === safePage ? 'page' : undefined}
                  className={`w-8 h-8 rounded-lg text-xs font-semibold transition-all cursor-pointer
                    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40
                    ${
                      p === safePage
                        ? 'bg-primary-600 text-white shadow-sm shadow-primary-600/25'
                        : 'text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                >
                  {p}
                </button>
              )
            )}
          </div>
        )}

        {!compact && (
          <span className="sm:hidden px-2 font-medium text-slate-600">
            {safePage} / {totalPages}
          </span>
        )}

        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
          disabled={safePage === totalPages}
          aria-label="Next page"
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-600
            hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer
            focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40
            disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </nav>
  );
};

export default Pagination;
