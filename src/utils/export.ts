import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';
import { BRAND } from '@/config/brand';

/**
 * Mitigates spreadsheet formula injection risks by prefixing dangerous leading characters.
 */
export function escapeCsvFormula(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  const dangerous = /^[=+\-@\t\r]/;
  const safe = dangerous.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportToCSV(
  filename: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
): void {
  const lines = [
    headers.map(escapeCsvFormula).join(','),
    ...rows.map((row) => row.map(escapeCsvFormula).join(',')),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
}

export async function exportToExcel(
  filename: string,
  sheetName: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = BRAND.shortName;
  workbook.created = new Date();
  const sheet = workbook.addWorksheet(sheetName.slice(0, 31));

  // Header row
  const headerRow = sheet.addRow(headers);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF4F46C8' },
  };

  for (const row of rows) {
    const safeRow = row.map((cell) => {
      if (typeof cell === 'string' && /^[=+\-@\t\r]/.test(cell)) {
        return `'${cell}`;
      }
      return cell ?? '';
    });
    sheet.addRow(safeRow);
  }

  sheet.columns.forEach((col, i) => {
    const headerLen = (headers[i] ?? '').length;
    col.width = Math.min(42, Math.max(14, headerLen + 6));
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerDownload(blob, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export function exportToPDF(
  filename: string,
  title: string,
  subtitle: string,
  headers: string[],
  rows: (string | number)[][]
): void {
  const doc = new jsPDF({ orientation: headers.length > 6 ? 'landscape' : 'portrait' });

  doc.setFillColor(27, 32, 59); // #1B203B
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 24, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(BRAND.shortName, 14, 11);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text(BRAND.fullName, 14, 17);
  doc.text(BRAND.demoNotice, doc.internal.pageSize.getWidth() - 14, 14, { align: 'right' });

  doc.setTextColor(34, 41, 66);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 14, 34);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(86, 98, 123);
  doc.text(subtitle, 14, 40);

  autoTable(doc, {
    startY: 46,
    head: [headers],
    body: rows,
    theme: 'grid',
    headStyles: { fillColor: [79, 70, 200], textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 8, textColor: [34, 41, 66] },
    alternateRowStyles: { fillColor: [245, 246, 251] },
    margin: { left: 14, right: 14 },
  });

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(7.5);
    doc.setTextColor(112, 125, 148);
    doc.text(
      `Powered by ${BRAND.companyName} (${BRAND.websiteUrl}) • Demonstration Record • Page ${i} of ${pageCount}`,
      14,
      doc.internal.pageSize.getHeight() - 8
    );
  }

  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadJSON(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  triggerDownload(blob, filename.endsWith('.json') ? filename : `${filename}.json`);
}
