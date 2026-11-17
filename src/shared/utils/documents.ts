import type { Certificate, Payment, Programme, Student } from '@/data/types';
import { fDY, ngn } from './format';
import { downloadFile } from './ics';

function escHtml(s: unknown): string {
  return String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m] || m));
}

export function certHTML(cert: Certificate, studentName: string, programmeName: string): string {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>${escHtml(cert.no)}</title><style>body{margin:0;font-family:Georgia,serif;background:#f3f5fb}.c{width:900px;margin:40px auto;background:#fff;border:12px solid #1F4FE0;padding:56px;text-align:center;color:#0B1230;position:relative}.c:before{content:"";position:absolute;inset:10px;border:2px solid #FF7A1A}h1{font-size:44px;margin:12px 0}h2{font-size:34px;margin:28px 0;font-weight:400;border-bottom:2px solid #FF7A1A;display:inline-block;padding:0 24px 6px}p{font-size:18px;line-height:1.6}small{color:#5C668A}</style><body><div class="c"><small>TFN ACADEMY, A SUBSIDIARY OF TFN SOLUTIONS</small><h1>Certificate of Completion</h1><p>This certifies that</p><h2>${escHtml(studentName)}</h2><p>has successfully completed the programme<br><b>${escHtml(programmeName)}</b></p><p><small>Certificate number ${escHtml(cert.no)} · Issued ${fDY(cert.issued)}<br>Verify at tfnacademy.ng/verify</small></p></div></body></html>`;
}

export function downloadCertHtml(cert: Certificate, student?: Student, prog?: Programme): void {
  downloadFile(`${cert.no}.html`, certHTML(cert, student?.name || 'Student', prog?.name || cert.prog));
}

export function receiptHTML(p: Payment, studentName: string, programmeName: string): string {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>Receipt ${escHtml(p.id)}</title><style>body{font-family:system-ui,sans-serif;max-width:600px;margin:40px auto;padding:24px;color:#0B1230}h1{margin:0 0 6px}table{width:100%;border-collapse:collapse;margin-top:24px}td{padding:10px 0;border-bottom:1px solid #E3E7F2}td:last-child{text-align:right;font-weight:700}</style><body><h1>TFN Academy · Payment Receipt</h1><small>${escHtml(p.id)} · Ref ${escHtml(p.ref)} · ${fDY(p.at)}</small><table><tr><td>Student</td><td>${escHtml(studentName)}</td></tr><tr><td>Programme</td><td>${escHtml(programmeName)}</td></tr><tr><td>Method</td><td>${escHtml(p.method)}</td></tr><tr><td>Discount</td><td>${p.discount ? ngn(p.discount) : 'None'}</td></tr><tr><td>Total paid</td><td>${ngn(p.amount)}</td></tr><tr><td>Status</td><td>${escHtml(p.status)}</td></tr></table></body></html>`;
}

export function downloadReceiptHtml(p: Payment, student?: Student, prog?: Programme): void {
  downloadFile(`receipt-${p.id}.html`, receiptHTML(p, student?.name || 'Student', prog?.name || p.prog));
}

