import type { AdminPayment } from '@/core/api/finance.types';

export function toNumber(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim()) {
    const cleaned = v.replace(/,/g, '').trim();
    const n = Number(cleaned);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

export function readMoney(
  obj: Record<string, unknown> | null | undefined,
  ngnKeys: string[],
  koboKeys: string[] = [],
): number {
  if (!obj) return 0;
  for (const k of ngnKeys) {
    const val = obj[k];
    const direct = toNumber(val);
    if (direct !== null) return direct;
    if (val && typeof val === 'object') {
      const nested = val as Record<string, unknown>;
      const nestedNgn =
        toNumber(nested.amount_ngn) ??
        toNumber(nested.amount) ??
        toNumber(nested.total_ngn) ??
        toNumber(nested.total) ??
        toNumber(nested.value);
      if (nestedNgn !== null) return nestedNgn;
      const nestedKobo = toNumber(nested.amount_kobo) ?? toNumber(nested.total_kobo);
      if (nestedKobo !== null) return nestedKobo / 100;
    }
  }
  for (const k of koboKeys) {
    const kobo = toNumber(obj[k]);
    if (kobo !== null) return kobo / 100;
  }
  return 0;
}

const STATUS_LABELS: Record<string, string> = {
  paid: 'Paid',
  confirmed: 'Paid',
  awaiting_verification: 'Awaiting verification',
  awaiting_confirmation: 'Awaiting verification',
  pending: 'Pending',
  failed: 'Failed',
  expired: 'Expired',
  refunded: 'Refunded',
};

export function paymentStatusLabel(status: string | null | undefined): string {
  const key = String(status || '').toLowerCase();
  if (STATUS_LABELS[key]) return STATUS_LABELS[key];
  if (!key) return 'Pending';
  return key.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
}

const METHOD_LABELS: Record<string, string> = {
  online: 'Online',
  transfer: 'Bank transfer',
  bank_transfer: 'Bank transfer',
  cash: 'Cash',
  scholarship_full: 'Full scholarship',
};

export function paymentMethodLabel(method: string | null | undefined): string {
  const key = String(method || '').toLowerCase();
  if (METHOD_LABELS[key]) return METHOD_LABELS[key];
  if (!key) return '—';
  return key.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
}

export function paymentAmountNgn(p: AdminPayment): number {
  return readMoney(
    p,
    ['amount_due', 'amount_ngn', 'amount'],
    ['amount_due_kobo', 'amount_kobo'],
  );
}

export function paymentDiscountNgn(p: AdminPayment): number {
  return readMoney(p, ['discount_amount', 'discount_ngn', 'discount'], ['discount_kobo']);
}

export function paymentGrossNgn(p: AdminPayment): number {
  return readMoney(
    p,
    ['fee', 'base_fee', 'gross_amount', 'original_amount', 'subtotal', 'subtotal_ngn'],
    ['fee_kobo', 'base_fee_kobo', 'gross_amount_kobo', 'subtotal_kobo'],
  );
}

export function paymentPromoCode(p: AdminPayment): string {
  if (typeof p.promo_code === 'string') return p.promo_code;
  if (p.promo_code && typeof p.promo_code === 'object' && p.promo_code.code) {
    return p.promo_code.code;
  }
  return p.code || '';
}

export function paymentStudentName(p: AdminPayment): string {
  return (
    p.student?.name ||
    p.applicant?.name ||
    p.user?.name ||
    p.application?.name ||
    p.student_name ||
    '—'
  );
}

export function paymentStudentEmail(p: AdminPayment): string {
  return (
    p.student?.email ||
    p.applicant?.email ||
    p.user?.email ||
    p.application?.email ||
    p.student_email ||
    ''
  );
}

export function paymentProgrammeName(p: AdminPayment): string {
  return (
    p.programme?.name ||
    p.programme?.title ||
    p.application?.programme?.name ||
    p.application?.programme?.title ||
    p.programme_name ||
    '—'
  );
}

export function paymentCohortName(p: AdminPayment): string {
  return p.cohort?.name || p.application?.cohort?.name || p.cohort_name || '';
}

export function isAwaitingTransfer(p: AdminPayment): boolean {
  const st = String(p.status || '').toLowerCase();
  return st === 'awaiting_verification' || st === 'awaiting_confirmation';
}

export function isPaid(p: AdminPayment): boolean {
  const st = String(p.status || '').toLowerCase();
  return st === 'paid' || st === 'confirmed';
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}
