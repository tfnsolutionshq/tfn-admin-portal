import type { PlatformDB } from '@/data/types';
import { getStudent, progTitle } from '@/data/selectors';
import { downloadFile } from './ics';

/**
 * Text typed by the public can start with a character that spreadsheets run as a formula,
 * so those cells get a leading apostrophe to keep them as plain text.
 */
function csvCell(value: string | null | undefined): string {
  const text = value ?? '';
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** Builds and downloads a CSV. The byte order mark makes Excel read accented names correctly. */
export function downloadCsv(name: string, rows: (string | null | undefined)[][]): void {
  const csv = rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
  downloadFile(name, `\uFEFF${csv}`, 'text/csv;charset=utf-8');
}

export function exportPaymentsCsv(db: PlatformDB): void {
  const rows = [
    ['ID', 'Reference', 'Student', 'Programme', 'Method', 'Amount', 'Discount', 'Code', 'Status', 'Date'],
    ...db.payments.map((p) => [
      p.id,
      p.ref,
      getStudent(db, p.sid)?.name || p.sid,
      progTitle(db, p.prog),
      p.method,
      String(p.amount),
      String(p.discount),
      p.code,
      p.status,
      p.at.toISOString(),
    ]),
  ];
  const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  downloadFile('tfn-payments.csv', csv, 'text/csv');
}

