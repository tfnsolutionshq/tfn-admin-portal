import type { AdminCertificate } from '@/core/api/certificates.types';

export function certNumber(c: AdminCertificate): string {
  return c.number || c.certificate_number || c.id.slice(0, 8);
}

export function certHolderName(c: AdminCertificate): string {
  return c.holder_name || c.student?.name || c.student_name || '—';
}

export function certProgrammeName(c: AdminCertificate): string {
  return c.programme?.name || c.programme?.title || c.programme_name || '—';
}

export function certIsRevoked(c: AdminCertificate): boolean {
  return String(c.status || '').toLowerCase() === 'revoked' || Boolean(c.revoked_at);
}

export function certStatusLabel(c: AdminCertificate): string {
  if (certIsRevoked(c)) return 'Revoked';
  const st = String(c.status || '').toLowerCase();
  if (st === 'valid') return 'Valid';
  if (st === 'issued') return 'Issued';
  return st ? st.replace(/^\w/, (ch) => ch.toUpperCase()) : 'Valid';
}
