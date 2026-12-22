import toast from 'react-hot-toast';

export type ExportColumn<T> = {
  header: string;
  accessor: (row: T) => string | number | boolean | null | undefined;
};

function buildRows<T>(data: T[], columns: ExportColumn<T>[]) {
  return data.map((row) =>
    columns.map((column) => {
      const val = column.accessor(row);
      if (val === null || val === undefined) return '';
      if (typeof val === 'boolean') return val ? 'Yes' : 'No';
      return String(val);
    })
  );
}

export interface ExportPDFOptions {
  filename?: string;
  title?: string;
  orientation?: 'p' | 'portrait' | 'l' | 'landscape';
}

// The PDF libraries are large, so they are downloaded on the first export
export async function exportToPDF<T>(
  data: T[],
  columns: ExportColumn<T>[],
  options: ExportPDFOptions = {}
) {
  if (!data || data.length === 0) {
    toast.error('No data available to export');
    return;
  }

  const { filename = 'export.pdf', title = 'Export', orientation = 'portrait' } = options;

  const [{ default: jspdf }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);
  const doc = new jspdf({
    orientation,
    unit: 'mm',
    format: 'a4',
  });

  doc.setFontSize(14);
  doc.text(title, 14, 15);

  autoTable(doc, {
    startY: 22,
    head: [columns.map((c) => c.header)],
    body: buildRows(data, columns),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [4, 55, 147] },
  });

  doc.save(filename);
}


// A cell starting with one of these is run as a formula by spreadsheet apps
const FORMULA_START = /^[=+\-@\t\r]/;
const PLAIN_NUMBER = /^-?\d+(\.\d+)?$/;

function csvCell(cell: string) {
  const safe = FORMULA_START.test(cell) && !PLAIN_NUMBER.test(cell) ? `'${cell}` : cell;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function exportToCSV<T>(
  data: T[],
  columns: ExportColumn<T>[],
  filename = 'export.csv'
) {
  if (data.length === 0) {
    toast.error('No data available to export');
    return;
  }

  const headers = columns.map((c) => c.header)
  const rows = buildRows(data, columns)

  const csvContent = [headers, ...rows]
    .map((row) => row.map(csvCell).join(','))
    .join('\n')

  // The byte order mark makes Excel read ₹ and other symbols correctly
  const blob = new Blob(['\uFEFF', csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
