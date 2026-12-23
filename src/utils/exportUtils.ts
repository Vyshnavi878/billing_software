export type ExportFormat = 'xlsx' | 'csv' | 'pdf';

export type ExportValueType = 'text' | 'number' | 'currency' | 'date' | 'status';

export interface ExportColumn<T = any> {
  header: string;
  accessor: (row: T) => string | number | boolean | null | undefined;
  type?: ExportValueType;
  width?: number;
  align?: 'left' | 'center' | 'right';
}

export interface ExportFilterSummary {
  label: string;
  value: string;
}

export interface ExportOptions<T = any> {
  title: string;
  fileBaseName: string;
  columns: ExportColumn<T>[];
  rows: T[];
  filters?: ExportFilterSummary[];
  orientation?: 'portrait' | 'landscape';
  subtitle?: string;
  sheetName?: string;
}

export interface ExportResult {
  filename: string;
  rowCount: number;
  format: ExportFormat;
}

const SENSITIVE_HEADER_PATTERN = /(password|passwd|secret|token|api[\s_-]?key|private[\s_-]?key|credential)/i;

const pad2 = (n: number) => String(n).padStart(2, '0');

export const getTodayFileDate = (): string => {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
};

export const formatGeneratedTimestamp = (): string => {
  const now = new Date();
  return now.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

export const sanitizeFileBaseName = (raw: string): string => {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'billflow-export';
};

export const buildExportFilename = (fileBaseName: string, format: ExportFormat): string => {
  return `${sanitizeFileBaseName(fileBaseName)}-${getTodayFileDate()}.${format}`;
};

const assertSafeColumns = <T>(columns: ExportColumn<T>[]): ExportColumn<T>[] => {
  return columns.filter(col => !SENSITIVE_HEADER_PATTERN.test(col.header));
};

const normalizeRawValue = (val: string | number | boolean | null | undefined): string | number => {
  if (val === null || val === undefined || val === '') return '';
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  if (typeof val === 'number') return Number.isFinite(val) ? val : '';
  return String(val);
};

const formatDisplayValue = (
  val: string | number | boolean | null | undefined,
  type: ExportValueType = 'text',
  forPdf = false
): string => {
  const raw = normalizeRawValue(val);
  if (raw === '') return '—';

  if (type === 'currency') {
    const num = typeof raw === 'number' ? raw : Number(String(raw).replace(/[^0-9.-]/g, ''));
    if (Number.isFinite(num)) {
      const formatted = Math.abs(num % 1) < 0.005
        ? Math.round(num).toLocaleString('en-IN')
        : num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      // Built-in jsPDF Helvetica lacks the Unicode ₹ glyph; use ASCII "Rs." in PDFs.
      return forPdf ? `Rs. ${formatted}` : `₹${formatted}`;
    }
    return String(raw);
  }

  if (type === 'number' && typeof raw === 'number') {
    return raw.toLocaleString('en-IN');
  }

  if (type === 'status') {
    return String(raw)
      .replace(/_/g, ' ')
      .replace(/\b\w/g, ch => ch.toUpperCase());
  }

  if (type === 'date') {
    const s = String(raw);
    const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
    if (isoMatch) {
      return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
    }
    return s;
  }

  return String(raw);
};

const escapeCsvCell = (value: string): string => {
  let safe = value;
  // Prevent CSV formula injection in spreadsheet apps without altering negative numbers.
  if (/^[=+@\t\r]/.test(safe) || (/^-/.test(safe) && !/^-\d+(\.\d+)?$/.test(safe))) {
    safe = `'${safe}`;
  }
  return `"${safe.replace(/"/g, '""')}"`;
};

const triggerDownload = (blob: Blob, filename: string): void => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const sanitizeSheetName = (name: string): string => {
  return name.replace(/[\\/?*[\]:]/g, ' ').trim().slice(0, 31) || 'Data';
};

export const exportToCSV = async <T>(options: ExportOptions<T>): Promise<ExportResult> => {
  const columns = assertSafeColumns(options.columns);
  const filename = buildExportFilename(options.fileBaseName, 'csv');

  const headerRow = columns.map(c => escapeCsvCell(c.header)).join(',');
  const dataRows = options.rows.map(row =>
    columns
      .map(col => {
        const formatted = formatDisplayValue(col.accessor(row), col.type, false);
        return escapeCsvCell(formatted === '—' ? '' : formatted);
      })
      .join(',')
  );

  // UTF-8 BOM ensures Excel and Google Sheets render ₹ and en-dashes cleanly.
  const csvContent = '\uFEFF' + [headerRow, ...dataRows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename);

  return { filename, rowCount: options.rows.length, format: 'csv' };
};

export const exportToExcel = async <T>(options: ExportOptions<T>): Promise<ExportResult> => {
  const XLSX = await import('xlsx');
  const columns = assertSafeColumns(options.columns);
  const filename = buildExportFilename(options.fileBaseName, 'xlsx');

  const headers = columns.map(c => c.header);
  const aoa: (string | number)[][] = [headers];

  for (const row of options.rows) {
    aoa.push(
      columns.map(col => {
        const raw = normalizeRawValue(col.accessor(row));
        if (col.type === 'currency' || col.type === 'number') {
          if (typeof raw === 'number') return raw;
          const parsed = Number(String(raw).replace(/[^0-9.-]/g, ''));
          return raw !== '' && Number.isFinite(parsed) ? parsed : String(raw);
        }
        if (col.type === 'status' && typeof raw === 'string') {
          return raw.replace(/_/g, ' ').replace(/\b\w/g, ch => ch.toUpperCase());
        }
        if (col.type === 'date' && typeof raw === 'string') {
          const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw);
          return iso ? `${iso[1]}-${iso[2]}-${iso[3]}` : raw;
        }
        return raw;
      })
    );
  }

  const ws = XLSX.utils.aoa_to_sheet(aoa);

  // Apply number/currency cell formats and calculate readable column widths.
  const colWidths = columns.map((col, colIdx) => {
    let maxLen = col.header.length;
    for (let r = 1; r < aoa.length; r++) {
      const cellVal = aoa[r][colIdx];
      const cellRef = XLSX.utils.encode_cell({ r, c: colIdx });
      const cell = ws[cellRef];
      if (cell && typeof cellVal === 'number') {
        if (col.type === 'currency') {
          cell.z = Number.isInteger(cellVal) ? '₹#,##0' : '₹#,##0.00';
        } else if (col.type === 'number') {
          cell.z = Number.isInteger(cellVal) ? '#,##0' : '#,##0.00';
        }
      }
      const displayLen =
        col.type === 'currency' && typeof cellVal === 'number'
          ? `₹${cellVal.toLocaleString('en-IN')}`.length
          : String(cellVal ?? '').length;
      if (displayLen > maxLen) maxLen = displayLen;
    }
    const wch = col.width ? Math.max(col.width, Math.min(48, maxLen + 3)) : Math.max(12, Math.min(45, maxLen + 4));
    return { wch };
  });

  ws['!cols'] = colWidths;
  if (columns.length > 0) {
    ws['!autofilter'] = {
      ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: Math.max(0, aoa.length - 1), c: columns.length - 1 } }),
    };
  }

  const wb = XLSX.utils.book_new();
  const mainSheetName = sanitizeSheetName(options.sheetName || options.title);
  XLSX.utils.book_append_sheet(wb, ws, mainSheetName);

  // Metadata summary sheet keeps row 1 of the main sheet strictly tabular for sorting/pivots.
  const metaRows: string[][] = [
    ['Report Title', options.title],
    ['Generated On', formatGeneratedTimestamp()],
    ['Total Records', String(options.rows.length)],
    ['Application', 'BillFlow Cloud (Admin)'],
  ];
  if (options.subtitle) {
    metaRows.push(['Description', options.subtitle]);
  }
  const activeFilters = (options.filters || []).filter(f => f.value && f.value.trim() !== '');
  if (activeFilters.length > 0) {
    metaRows.push(['', '']);
    metaRows.push(['Applied Filters', 'Value']);
    activeFilters.forEach(f => metaRows.push([f.label, f.value]));
  }
  const metaSheet = XLSX.utils.aoa_to_sheet(metaRows);
  metaSheet['!cols'] = [{ wch: 22 }, { wch: 48 }];
  XLSX.utils.book_append_sheet(wb, metaSheet, 'Export Info');

  XLSX.writeFile(wb, filename, { compression: true });
  return { filename, rowCount: options.rows.length, format: 'xlsx' };
};

export const exportToPDF = async <T>(options: ExportOptions<T>): Promise<ExportResult> => {
  const [{ jsPDF }, autoTableMod] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);
  const autoTable = autoTableMod.default;
  const columns = assertSafeColumns(options.columns);
  const filename = buildExportFilename(options.fileBaseName, 'pdf');

  const orientation = options.orientation || (columns.length >= 7 ? 'landscape' : 'portrait');
  const doc = new jsPDF({ orientation, unit: 'pt', format: 'a4' });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 32;

  // Brand top bar
  doc.setFillColor(30, 27, 75); // indigo-950
  doc.rect(0, 0, pageWidth, 64, 'F');

  doc.setTextColor(199, 210, 254); // indigo-200
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('BILLFLOW CLOUD  •  ADMIN EXPORT REPORT', marginX, 22);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.text(options.title, marginX, 44);

  const generatedAt = formatGeneratedTimestamp();
  doc.setTextColor(224, 231, 255);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`Generated: ${generatedAt}`, pageWidth - marginX, 28, { align: 'right' });
  doc.text(`Records: ${options.rows.length}`, pageWidth - marginX, 42, { align: 'right' });

  // Filters metadata line
  let startY = 82;
  const activeFilters = (options.filters || []).filter(f => f.value && f.value.trim() !== '');
  if (activeFilters.length > 0 || options.subtitle) {
    doc.setTextColor(71, 85, 105);
    doc.setFontSize(8.5);
    if (options.subtitle) {
      doc.setFont('helvetica', 'normal');
      const wrappedSub = doc.splitTextToSize(options.subtitle, pageWidth - marginX * 2);
      doc.text(wrappedSub, marginX, startY);
      startY += wrappedSub.length * 11 + 4;
    }
    if (activeFilters.length > 0) {
      const filterLine = activeFilters.map(f => `${f.label}: ${f.value}`).join('   |   ');
      doc.setFont('helvetica', 'bold');
      const wrapped = doc.splitTextToSize(`Filters — ${filterLine}`, pageWidth - marginX * 2);
      doc.text(wrapped, marginX, startY);
      startY += wrapped.length * 11 + 6;
    }
  }

  const head = [columns.map(c => c.header)];
  const body = options.rows.map(row =>
    columns.map(col => formatDisplayValue(col.accessor(row), col.type, true))
  );

  const columnStyles: Record<number, { halign?: 'left' | 'center' | 'right' }> = {};
  columns.forEach((col, idx) => {
    if (col.align) {
      columnStyles[idx] = { halign: col.align };
    } else if (col.type === 'currency' || col.type === 'number') {
      columnStyles[idx] = { halign: 'right' };
    }
  });

  autoTable(doc, {
    head,
    body,
    startY,
    margin: { left: marginX, right: marginX, bottom: 38, top: 32 },
    theme: 'grid',
    styles: {
      fontSize: columns.length >= 9 ? 7 : 8,
      cellPadding: columns.length >= 9 ? 4 : 5,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.5,
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [67, 56, 202], // indigo-700
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: columns.length >= 9 ? 7 : 8,
      halign: 'left',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles,
  });

  // Add page numbers & footer on every page
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.5);
    doc.line(marginX, pageHeight - 28, pageWidth - marginX, pageHeight - 28);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text('BillFlow Cloud — Admin Management Export', marginX, pageHeight - 15);
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - marginX, pageHeight - 15, { align: 'right' });
  }

  doc.save(filename);
  return { filename, rowCount: options.rows.length, format: 'pdf' };
};

export const exportDataset = async <T>(
  format: ExportFormat,
  options: ExportOptions<T>
): Promise<ExportResult> => {
  if (!options.rows || options.rows.length === 0) {
    throw new Error('No matching records available to export for the current filters.');
  }

  if (format === 'xlsx') return exportToExcel(options);
  if (format === 'csv') return exportToCSV(options);
  return exportToPDF(options);
};
