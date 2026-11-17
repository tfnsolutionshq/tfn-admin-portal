import type { PlatformDB } from '@/data/types';
import { getStudent, progTitle } from '@/data/selectors';
import { downloadFile } from './ics';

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

