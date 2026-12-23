import React, { useEffect, useRef, useState } from 'react';
import { Download, ChevronDown, FileSpreadsheet, FileText, FileDown, Loader2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { exportDataset, type ExportFormat, type ExportOptions } from '../../utils/exportUtils';

export interface ExportButtonProps<T = any> {
  /** Builds export options on demand so exports always reflect current active filters & full dataset. */
  getExportOptions: () => ExportOptions<T>;
  label?: string;
  size?: 'sm' | 'md';
  disabled?: boolean;
  className?: string;
  /** Defaults to true: blocks export if user is not an authenticated Platform Admin. */
  requireAdmin?: boolean;
}

const FORMAT_ITEMS: { format: ExportFormat; label: string; hint: string; icon: React.ElementType; color: string }[] = [
  {
    format: 'xlsx',
    label: 'Excel (.xlsx)',
    hint: 'Formatted workbook with widths & filters',
    icon: FileSpreadsheet,
    color: 'text-emerald-600',
  },
  {
    format: 'csv',
    label: 'CSV (.csv)',
    hint: 'Excel & Google Sheets compatible',
    icon: FileText,
    color: 'text-indigo-600',
  },
  {
    format: 'pdf',
    label: 'PDF (.pdf)',
    hint: 'Printable report with page numbers',
    icon: FileDown,
    color: 'text-rose-600',
  },
];

export function ExportButton<T>({
  getExportOptions,
  label = 'Export',
  size = 'sm',
  disabled = false,
  className = '',
  requireAdmin = true,
}: ExportButtonProps<T>) {
  const { isAdminAuthenticated, currentRole, showToast } = useApp();
  const [open, setOpen] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<ExportFormat | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const isAuthorized = !requireAdmin || (isAdminAuthenticated && currentRole === 'platform_admin');

  const handleExport = async (format: ExportFormat) => {
    if (exportingFormat) return;
    if (!isAuthorized) {
      setOpen(false);
      showToast('You are not authorized to export admin data.', 'error');
      return;
    }

    setOpen(false);
    setExportingFormat(format);
    try {
      const options = getExportOptions();
      const result = await exportDataset(format, options);
      showToast(
        `Exported ${result.rowCount} ${result.rowCount === 1 ? 'record' : 'records'} to ${result.filename}`,
        'success'
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Export failed. Please try again.';
      showToast(message, 'error');
    } finally {
      setExportingFormat(null);
    }
  };

  const sizeClasses = size === 'sm' ? 'px-3 py-1.5 text-xs rounded-xl' : 'px-4 py-2 text-xs rounded-xl';
  const busy = exportingFormat !== null;

  return (
    <div className={`relative inline-block ${className}`} ref={menuRef}>
      <button
        type="button"
        disabled={disabled || busy}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(prev => !prev)}
        className={`btn-secondary inline-flex items-center gap-1.5 ${sizeClasses} shrink-0 disabled:opacity-60 disabled:cursor-not-allowed`}
      >
        {busy ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-primary-600" aria-hidden="true" />
        ) : (
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
        )}
        <span>{busy ? `Exporting ${exportingFormat?.toUpperCase()}...` : label}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Export format options"
          className="absolute right-0 top-full mt-2 w-60 bg-white border border-slate-200 rounded-2xl shadow-xl p-1.5 z-40 animate-scale-in"
        >
          <p className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Export Filtered Data As
          </p>
          {FORMAT_ITEMS.map(item => {
            const Icon = item.icon;
            return (
              <button
                key={item.format}
                type="button"
                role="menuitem"
                onClick={() => handleExport(item.format)}
                className="w-full flex items-start gap-2.5 px-3 py-2 rounded-xl text-left hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${item.color}`} aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900">{item.label}</p>
                  <p className="text-[10px] text-slate-500 leading-tight">{item.hint}</p>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ExportButton;
