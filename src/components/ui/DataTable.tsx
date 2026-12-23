import React, { useState, useMemo, useEffect } from 'react';
import { ChevronUp, ChevronDown } from 'lucide-react';
import EmptyState from './EmptyState';
import ErrorState from './ErrorState';
import LoadingState from './LoadingState';
import Pagination from './Pagination';

export interface Column<T> {
  key: string;
  header: React.ReactNode;
  render?: (item: T, index: number) => React.ReactNode;
  sortable?: boolean;
  align?: 'left' | 'center' | 'right';
  className?: string;
}

export interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  keyExtractor: (item: T) => string;
  isLoading?: boolean;
  error?: string;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  onEmptyAction?: () => void;
  emptyActionLabel?: string;
  pageSize?: number;
  pageSizeOptions?: number[];
  enablePagination?: boolean;
  selectable?: boolean;
  selectedKeys?: string[];
  onSelectionChange?: (selectedKeys: string[]) => void;
  renderMobileCard?: (item: T, isSelected: boolean, onSelect: (val: boolean) => void) => React.ReactNode;
  className?: string;
  onRowClick?: (item: T) => void;
}

export function DataTable<T extends Record<string, any>>({
  data,
  columns,
  keyExtractor,
  isLoading = false,
  error,
  onRetry,
  emptyTitle = 'No records found',
  emptyDescription = 'There are no items to display at this time.',
  onEmptyAction,
  emptyActionLabel,
  pageSize: initialPageSize = 10,
  pageSizeOptions,
  enablePagination = true,
  selectable = false,
  selectedKeys = [],
  onSelectionChange,
  renderMobileCard,
  className = '',
  onRowClick,
}: DataTableProps<T>) {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  useEffect(() => {
    setPageSize(initialPageSize);
  }, [initialPageSize]);

  // Sorting logic
  const handleSort = (key: string) => {
    if (sortKey === key) {
      if (sortDirection === 'asc') setSortDirection('desc');
      else {
        setSortKey(null);
        setSortDirection('asc');
      }
    } else {
      setSortKey(key);
      setSortDirection('asc');
    }
  };

  const sortedData = useMemo(() => {
    if (!sortKey) return data;
    return [...data].sort((a, b) => {
      const aVal = a[sortKey];
      const bVal = b[sortKey];
      if (aVal === bVal) return 0;
      if (aVal === null || aVal === undefined) return 1;
      if (bVal === null || bVal === undefined) return -1;
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
      }
      const strA = String(aVal).toLowerCase();
      const strB = String(bVal).toLowerCase();
      return sortDirection === 'asc' ? strA.localeCompare(strB) : strB.localeCompare(strA);
    });
  }, [data, sortKey, sortDirection]);

  // Pagination logic
  const totalPages = Math.max(1, Math.ceil(sortedData.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedData = useMemo(() => {
    if (!enablePagination) return sortedData;
    const start = (safePage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, safePage, pageSize, enablePagination]);

  // Selection logic
  const allCurrentSelected = paginatedData.length > 0 && paginatedData.every(item => selectedKeys.includes(keyExtractor(item)));

  const handleSelectAll = (checked: boolean) => {
    if (!onSelectionChange) return;
    if (checked) {
      const currentKeys = paginatedData.map(keyExtractor);
      const combined = Array.from(new Set([...selectedKeys, ...currentKeys]));
      onSelectionChange(combined);
    } else {
      const currentKeys = new Set(paginatedData.map(keyExtractor));
      onSelectionChange(selectedKeys.filter(k => !currentKeys.has(k)));
    }
  };

  const handleToggleRow = (key: string, checked: boolean) => {
    if (!onSelectionChange) return;
    if (checked) {
      onSelectionChange([...selectedKeys, key]);
    } else {
      onSelectionChange(selectedKeys.filter(k => k !== key));
    }
  };

  if (isLoading) {
    return <LoadingState variant="table-skeleton" rows={5} />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={onRetry} className={className} />;
  }

  if (data.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        onAction={onEmptyAction}
        actionLabel={emptyActionLabel}
      />
    );
  }

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Mobile Card View (shown only on small screens if renderMobileCard is supplied) */}
      {renderMobileCard && (
        <div className="sm:hidden space-y-3">
          {paginatedData.map(item => {
            const key = keyExtractor(item);
            const isSelected = selectedKeys.includes(key);
            return (
              <div key={key}>
                {renderMobileCard(item, isSelected, val => handleToggleRow(key, val))}
              </div>
            );
          })}
        </div>
      )}

      {/* Desktop / Tablet Table View */}
      <div
        className={`bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm ${
          renderMobileCard ? 'hidden sm:block' : 'block'
        }`}
      >
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[11px]">
                {selectable && (
                  <th className="py-3.5 px-4 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={allCurrentSelected}
                      onChange={e => handleSelectAll(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500 cursor-pointer"
                      aria-label="Select all rows"
                    />
                  </th>
                )}
                {columns.map(col => {
                  const isSorted = sortKey === col.key;
                  const ariaSort = col.sortable
                    ? isSorted
                      ? sortDirection === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                    : undefined;
                  return (
                    <th
                      key={col.key}
                      aria-sort={ariaSort}
                      className={`py-3.5 px-4 whitespace-nowrap ${
                        col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                      } ${col.className || ''}`}
                    >
                      {col.sortable ? (
                        <button
                          type="button"
                          onClick={() => handleSort(col.key)}
                          className={`inline-flex items-center gap-1.5 uppercase tracking-wider font-bold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 ${
                            col.align === 'right' ? 'justify-end' : col.align === 'center' ? 'justify-center' : ''
                          }`}
                        >
                          <span>{col.header}</span>
                          <span className="text-slate-400">
                            {isSorted ? (
                              sortDirection === 'asc' ? (
                                <ChevronUp className="w-3.5 h-3.5 text-primary-600" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5 text-primary-600" />
                              )
                            ) : (
                              <ChevronUp className="w-3 h-3 opacity-30" />
                            )}
                          </span>
                        </button>
                      ) : (
                        <span>{col.header}</span>
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {paginatedData.map((item, rowIdx) => {
                const key = keyExtractor(item);
                const isSelected = selectedKeys.includes(key);

                return (
                  <tr
                    key={key}
                    onClick={() => onRowClick && onRowClick(item)}
                    className={`transition-colors duration-150 ${
                      isSelected
                        ? 'bg-primary-50/40 hover:bg-primary-50/60'
                        : 'hover:bg-slate-50/70'
                    } ${onRowClick ? 'cursor-pointer' : ''}`}
                  >
                    {selectable && (
                      <td
                        className="py-3.5 px-4 text-center"
                        onClick={e => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={e => handleToggleRow(key, e.target.checked)}
                          className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500 cursor-pointer"
                          aria-label={`Select row ${key}`}
                        />
                      </td>
                    )}
                    {columns.map(col => (
                      <td
                        key={col.key}
                        className={`py-3.5 px-4 ${
                          col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                        } ${col.className || ''}`}
                      >
                        {col.render ? col.render(item, rowIdx) : item[col.key]}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Desktop Pagination Footer */}
        {enablePagination && (totalPages > 1 || (pageSizeOptions && pageSizeOptions.length > 0)) && (
          <div className="px-4 py-3 bg-slate-50/50 border-t border-slate-200">
            <Pagination
              currentPage={safePage}
              totalItems={sortedData.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              pageSizeOptions={pageSizeOptions}
              onPageSizeChange={size => {
                setPageSize(size);
                setCurrentPage(1);
              }}
            />
          </div>
        )}
      </div>

      {/* Mobile Pagination Footer */}
      {renderMobileCard && enablePagination && totalPages > 1 && (
        <div className="sm:hidden px-3 py-2 bg-white rounded-xl border border-slate-200 shadow-sm">
          <Pagination
            compact
            currentPage={safePage}
            totalItems={sortedData.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
          />
        </div>
      )}
    </div>
  );
}

export default DataTable;
