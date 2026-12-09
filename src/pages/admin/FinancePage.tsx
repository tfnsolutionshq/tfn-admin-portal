import { useEffect, useMemo, useRef, useState } from 'react';
import { useOverlay } from '@/app/providers/OverlayContext';
import { useToast } from '@/app/providers/ToastContext';
import type {
  AdminPayment,
  AdminPaymentDetail,
  PaymentExportParams,
  PaymentFundingLine,
  PaymentHistoryEntry,
} from '@/core/api/finance.types';
import { ApiError } from '@/core/api/types';
import {
  useCohortsListQuery,
  useConfirmTransferMutation,
  useFinanceKpisQuery,
  useFundingSummaryQuery,
  usePaymentDetailQuery,
  usePaymentExportStatusQuery,
  usePaymentsListQuery,
  useProgrammesListQuery,
  useRequestPaymentExportMutation,
} from '@/hooks/queries';
import { asArray, asRecord, pickStr, safeDate } from '@/pages/admin/generalHelpers';
import { DiscountCodesTab } from '@/pages/admin/DiscountCodesTab';
import { financeService } from '@/services/finance.service';
import { Ic } from '@/shared/components/Icon';
import { Av } from '@/shared/components/ui/Avatar';
import { HorizontalBars } from '@/shared/components/ui/Charts';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { DataTable, Pagination, SearchBox } from '@/shared/components/ui/DataTable';
import { KpiCard } from '@/shared/components/ui/KpiCard';
import { Loader } from '@/shared/components/ui/Loader';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ChipsBar, TabsBar } from '@/shared/components/ui/TabsBar';
import { fD, fDT, ngn } from '@/shared/utils/format';

/* ===== Helpers ===== */

function toNumber(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim()) {
    const cleaned = v.replace(/,/g, '').trim();
    const n = Number(cleaned);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function readMoney(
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

function readCount(
  obj: Record<string, unknown> | null | undefined,
  keys: string[],
  nestedContainers: string[] = [],
): number | null {
  if (!obj) return null;
  for (const k of keys) {
    const n = toNumber(obj[k]);
    if (n !== null) return n;
  }
  for (const c of nestedContainers) {
    const sub = asRecord(obj[c]);
    if (!sub) continue;
    const n = toNumber(sub.count) ?? toNumber(sub.total_count) ?? toNumber(sub.payments_count);
    if (n !== null) return n;
  }
  return null;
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

function paymentStatusLabel(status: string | null | undefined): string {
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

function paymentMethodLabel(method: string | null | undefined): string {
  const key = String(method || '').toLowerCase();
  if (METHOD_LABELS[key]) return METHOD_LABELS[key];
  if (!key) return '—';
  return key.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
}

function paymentAmountNgn(p: AdminPayment): number {
  return readMoney(
    p,
    ['amount_due', 'amount_ngn', 'amount'],
    ['amount_due_kobo', 'amount_kobo'],
  );
}

function paymentDiscountNgn(p: AdminPayment): number {
  return readMoney(p, ['discount_amount', 'discount_ngn', 'discount'], ['discount_kobo']);
}

function paymentGrossNgn(p: AdminPayment): number {
  return readMoney(
    p,
    ['fee', 'base_fee', 'gross_amount', 'original_amount', 'subtotal', 'subtotal_ngn'],
    ['fee_kobo', 'base_fee_kobo', 'gross_amount_kobo', 'subtotal_kobo'],
  );
}

function paymentPromoCode(p: AdminPayment): string {
  if (typeof p.promo_code === 'string') return p.promo_code;
  if (p.promo_code && typeof p.promo_code === 'object' && p.promo_code.code) {
    return p.promo_code.code;
  }
  return p.code || '';
}

function paymentStudentName(p: AdminPayment): string {
  return (
    p.student?.name ||
    p.applicant?.name ||
    p.user?.name ||
    p.application?.name ||
    p.student_name ||
    '—'
  );
}

function paymentStudentEmail(p: AdminPayment): string {
  return (
    p.student?.email ||
    p.applicant?.email ||
    p.user?.email ||
    p.application?.email ||
    p.student_email ||
    ''
  );
}

function paymentProgrammeName(p: AdminPayment): string {
  return (
    p.programme?.name ||
    p.programme?.title ||
    p.application?.programme?.name ||
    p.application?.programme?.title ||
    p.programme_name ||
    '—'
  );
}

function paymentCohortName(p: AdminPayment): string {
  return p.cohort?.name || p.application?.cohort?.name || p.cohort_name || '';
}

function isAwaitingTransfer(p: AdminPayment): boolean {
  const st = String(p.status || '').toLowerCase();
  return st === 'awaiting_verification' || st === 'awaiting_confirmation';
}

function isPaid(p: AdminPayment): boolean {
  const st = String(p.status || '').toLowerCase();
  return st === 'paid' || st === 'confirmed';
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}

function formatNairaInput(val: string): string {
  const clean = val.replace(/[^0-9.]/g, '');
  const parts = clean.split('.');
  const intPart = parts[0] ? parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') : '';
  return parts.length > 1 ? `${intPart}.${parts[1].slice(0, 2)}` : intPart;
}

function normalizeDecimalAmount(val: string): string | undefined {
  const raw = val.replace(/,/g, '').trim();
  if (!raw) return undefined;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return raw;
  return n.toFixed(2);
}

/* ===== Confirm Bank Transfer Modal ===== */

function ConfirmTransferModal({ payment }: { payment: AdminPayment }) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const confirmMut = useConfirmTransferMutation();

  const expectedAmt = paymentAmountNgn(payment);
  const discountAmt = paymentDiscountNgn(payment);
  const promoCode = paymentPromoCode(payment);
  const studentName = paymentStudentName(payment);
  const programmeName = paymentProgrammeName(payment);

  const [amountInput, setAmountInput] = useState(
    expectedAmt > 0 ? formatNairaInput(String(expectedAmt)) : '',
  );
  const [narration, setNarration] = useState(payment.narration || payment.reference || '');
  const [fieldErrs, setFieldErrs] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState('');

  const handleConfirm = async () => {
    setFieldErrs({});
    setFormErr('');
    const cleanAmt = normalizeDecimalAmount(amountInput);
    if (amountInput.trim() && (!cleanAmt || Number(cleanAmt) <= 0)) {
      setFieldErrs({ amount: 'Enter a valid amount in Naira.' });
      return;
    }

    try {
      await confirmMut.mutateAsync({
        id: payment.id,
        payload: {
          amount: cleanAmt,
          narration: narration.trim() || undefined,
        },
      });
      closeOverlays();
      toast(`Bank transfer confirmed for ${studentName}.`);
    } catch (err) {
      if (err instanceof ApiError) {
        const next: Record<string, string> = {};
        for (const [k, msgs] of Object.entries(err.errors || {})) {
          if (msgs[0]) next[k] = msgs[0];
        }
        setFieldErrs(next);
        setFormErr(err.message);
      } else {
        setFormErr('Unable to confirm bank transfer.');
      }
    }
  };

  return (
    <>
      <div className="pc big">
        <Av name={studentName} size={44} />
        <span>
          <b>{studentName}</b>
          <small>{programmeName}</small>
        </span>
      </div>

      <dl className="kvl">
        <div>
          <dt>Reference</dt>
          <dd>{payment.reference || payment.id}</dd>
        </div>
        <div>
          <dt>Expected amount</dt>
          <dd>{ngn(expectedAmt)}</dd>
        </div>
        {discountAmt > 0 && (
          <div>
            <dt>Discount</dt>
            <dd>
              {promoCode ? `${promoCode} ` : ''}−{ngn(discountAmt)}
            </dd>
          </div>
        )}
        {payment.created_at && (
          <div>
            <dt>Claimed</dt>
            <dd>{fDT(safeDate(payment.created_at))}</dd>
          </div>
        )}
      </dl>

      <div className="callout">
        <Ic name="info" />
        <span>
          Check your bank statement for <b>{ngn(expectedAmt)}</b>
          {payment.narration || payment.reference ? (
            <>
              {' '}
              with narration <b>{payment.narration || payment.reference}</b>
            </>
          ) : null}{' '}
          before confirming.
        </span>
      </div>

      {formErr && (
        <div className="callout bad" style={{ marginTop: 10 }}>
          <Ic name="circle-alert" />
          <span>{formErr}</span>
        </div>
      )}

      <div className="fgrid" style={{ marginTop: 12 }}>
        <div className="fld">
          <label>Confirmed amount (NGN, optional)</label>
          <input
            className="inp"
            inputMode="decimal"
            placeholder="e.g. 150,000"
            value={amountInput}
            onChange={(e) => setAmountInput(formatNairaInput(e.target.value))}
          />
          {fieldErrs.amount && <span className="emsg">{fieldErrs.amount}</span>}
        </div>
        <div className="fld">
          <label>Bank narration (optional)</label>
          <input
            className="inp"
            placeholder="e.g. TFN-APP-123456"
            value={narration}
            onChange={(e) => setNarration(e.target.value)}
          />
          {fieldErrs.narration && <span className="emsg">{fieldErrs.narration}</span>}
        </div>
      </div>

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          disabled={confirmMut.isPending}
          onClick={closeOverlays}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          disabled={confirmMut.isPending}
          onClick={handleConfirm}
        >
          {confirmMut.isPending ? 'Confirming…' : 'Amount and reference match'}
        </button>
      </div>
    </>
  );
}

/* ===== Payment Detail Drawer ===== */

function PaymentDetailDrawer({ paymentId }: { paymentId: string }) {
  const { openModal } = useOverlay();
  const { toast } = useToast();
  const detailQ = usePaymentDetailQuery(paymentId);
  const [downloading, setDownloading] = useState(false);

  if (detailQ.isLoading) {
    return <Loader label="Loading payment details…" />;
  }

  if (detailQ.isError) {
    return (
      <div className="callout bad">
        <Ic name="circle-alert" />
        <span>{(detailQ.error as Error)?.message || 'Unable to load payment details.'}</span>
        <button
          type="button"
          className="btn btn-line btn-sm"
          style={{ marginLeft: 'auto' }}
          onClick={() => detailQ.refetch()}
        >
          Retry
        </button>
      </div>
    );
  }

  const p: AdminPaymentDetail | undefined = detailQ.data;
  if (!p) return null;

  const studentName = paymentStudentName(p);
  const studentEmail = paymentStudentEmail(p);
  const programmeName = paymentProgrammeName(p);
  const cohortName = paymentCohortName(p);
  const amount = paymentAmountNgn(p);
  const gross = paymentGrossNgn(p);
  const discount = paymentDiscountNgn(p);
  const promoCode = paymentPromoCode(p);

  const historyList: PaymentHistoryEntry[] =
    (Array.isArray(p.history) && p.history) ||
    (Array.isArray(p.events) && p.events) ||
    (Array.isArray(p.transitions) && p.transitions) ||
    (Array.isArray(p.logs) && p.logs) ||
    [];

  const fundingLines: PaymentFundingLine[] =
    (Array.isArray(p.discount_lines) && p.discount_lines) ||
    (Array.isArray(p.funding_lines) && p.funding_lines) ||
    (Array.isArray(p.lines) && p.lines) ||
    [];

  const confirmedBy =
    typeof p.confirmed_by === 'string'
      ? p.confirmed_by
      : p.confirmed_by?.name || p.confirmed_by?.email || '';

  const handleDownloadReceipt = async () => {
    setDownloading(true);
    try {
      const res = await financeService.fetchReceipt(p.id, p.reference || p.id);
      if (res.url) {
        window.open(res.url, '_blank', 'noopener,noreferrer');
      } else if (res.blob) {
        triggerBlobDownload(res.blob, res.filename);
      }
      toast('Receipt downloaded');
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to download receipt',
        'circle-alert',
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <>
      <div className="dh">
        <Av name={studentName} size={52} />
        <div>
          <h3>{studentName}</h3>
          <small>
            {studentEmail || p.reference || p.id}
            {p.reference && studentEmail ? ` · ${p.reference}` : ''}
          </small>
        </div>
        <Pill status={paymentStatusLabel(p.status)} />
      </div>

      <div className="dsec">
        <h5>Payment summary</h5>
        <dl className="kvl">
          <div>
            <dt>Reference</dt>
            <dd>{p.reference || p.id}</dd>
          </div>
          {p.narration && p.narration !== p.reference && (
            <div>
              <dt>Narration</dt>
              <dd>{p.narration}</dd>
            </div>
          )}
          <div>
            <dt>Amount</dt>
            <dd>
              <b>{ngn(amount)}</b>
            </dd>
          </div>
          {gross > 0 && gross !== amount && (
            <div>
              <dt>Original fee</dt>
              <dd>{ngn(gross)}</dd>
            </div>
          )}
          {discount > 0 && (
            <div>
              <dt>Discount</dt>
              <dd>
                {promoCode ? `${promoCode} ` : ''}−{ngn(discount)}
              </dd>
            </div>
          )}
          <div>
            <dt>Method</dt>
            <dd>
              {paymentMethodLabel(p.method)}
              {p.gateway
                ? ` (${p.gateway})`
                : p.provider
                ? ` (${p.provider})`
                : p.channel
                ? ` (${p.channel})`
                : ''}
            </dd>
          </div>
          {p.gateway_reference && (
            <div>
              <dt>Gateway reference</dt>
              <dd>{p.gateway_reference}</dd>
            </div>
          )}
          <div>
            <dt>Programme</dt>
            <dd>{programmeName}</dd>
          </div>
          {cohortName && (
            <div>
              <dt>Cohort</dt>
              <dd>{cohortName}</dd>
            </div>
          )}
          {p.application?.reference && (
            <div>
              <dt>Application</dt>
              <dd>{p.application.reference}</dd>
            </div>
          )}
          {p.receipt_number && (
            <div>
              <dt>Receipt no.</dt>
              <dd>{p.receipt_number}</dd>
            </div>
          )}
          {p.created_at && (
            <div>
              <dt>Created</dt>
              <dd>{fDT(safeDate(p.created_at))}</dd>
            </div>
          )}
          {p.paid_at && (
            <div>
              <dt>Paid at</dt>
              <dd>{fDT(safeDate(p.paid_at))}</dd>
            </div>
          )}
          {p.expires_at && !isPaid(p) && (
            <div>
              <dt>Expires</dt>
              <dd>{fDT(safeDate(p.expires_at))}</dd>
            </div>
          )}
          {confirmedBy && (
            <div>
              <dt>Confirmed by</dt>
              <dd>{confirmedBy}</dd>
            </div>
          )}
          {p.failure_reason && (
            <div>
              <dt>Failure reason</dt>
              <dd>{p.failure_reason}</dd>
            </div>
          )}
        </dl>
      </div>

      {fundingLines.length > 0 && (
        <div className="dsec">
          <h5>Funding lines</h5>
          <dl className="kvl">
            {fundingLines.map((line, i) => {
              const lineAmt = readMoney(
                line as Record<string, unknown>,
                ['amount_ngn', 'amount'],
                ['amount_kobo'],
              );
              return (
                <div key={line.id || i}>
                  <dt>
                    {line.label || line.description || line.type || line.kind || `Line ${i + 1}`}
                    {line.code ? ` (${line.code})` : ''}
                  </dt>
                  <dd>{ngn(lineAmt)}</dd>
                </div>
              );
            })}
          </dl>
        </div>
      )}

      <div className="dsec">
        <h5>Payment history</h5>
        {historyList.length === 0 ? (
          <p className="muted">No history events recorded yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {historyList.map((entry, idx) => {
              const label =
                entry.event ||
                entry.action ||
                entry.type ||
                (entry.to_status
                  ? `Status changed to ${paymentStatusLabel(entry.to_status)}`
                  : entry.status
                  ? paymentStatusLabel(entry.status)
                  : 'Update');
              const transition =
                entry.from_status && entry.to_status
                  ? `${paymentStatusLabel(entry.from_status)} → ${paymentStatusLabel(entry.to_status)}`
                  : '';
              const actorName =
                typeof entry.actor === 'string'
                  ? entry.actor
                  : entry.actor?.name || entry.actor?.email || entry.actor_name || '';
              const detailText = entry.description || entry.note || entry.message || '';
              const ts = entry.occurred_at || entry.created_at;

              return (
                <div
                  key={entry.id || idx}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: '1px solid var(--line)',
                    background: 'var(--bg-soft, transparent)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <b style={{ fontSize: 13 }}>{String(label).replace(/_/g, ' ')}</b>
                    {ts && <small className="muted">{fDT(safeDate(ts))}</small>}
                  </div>
                  {transition && (
                    <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
                      {transition}
                    </div>
                  )}
                  {detailText && (
                    <div style={{ fontSize: 12.5, marginTop: 4 }}>{detailText}</div>
                  )}
                  {actorName && (
                    <div className="muted" style={{ fontSize: 11.5, marginTop: 4 }}>
                      By {actorName}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="dsec">
        <h5>Actions</h5>
        <div className="row">
          {(isAwaitingTransfer(p) ||
            (String(p.status || '').toLowerCase() === 'pending' &&
              String(p.method || '').toLowerCase() === 'transfer')) && (
            <button
              type="button"
              className="btn btn-brand btn-sm"
              onClick={() =>
                openModal('Confirm bank transfer', () => <ConfirmTransferModal payment={p} />)
              }
            >
              <Ic name="check" />
              Confirm transfer
            </button>
          )}
          {isPaid(p) && (
            <button
              type="button"
              className="btn btn-line btn-sm"
              disabled={downloading}
              onClick={handleDownloadReceipt}
            >
              <Ic name="download" />
              {downloading ? 'Downloading…' : 'Download receipt PDF'}
            </button>
          )}
        </div>
      </div>
    </>
  );
}

/* ===== Main Finance Page ===== */

const STATUS_CHIPS = [
  { id: 'all', label: 'All' },
  { id: 'paid', label: 'Paid' },
  { id: 'awaiting_verification', label: 'Awaiting verification' },
  { id: 'pending', label: 'Pending' },
  { id: 'failed', label: 'Failed' },
  { id: 'expired', label: 'Expired' },
  { id: 'refunded', label: 'Refunded' },
] as const;

const METHOD_OPTIONS = [
  { v: '', l: 'All methods' },
  { v: 'online', l: 'Online' },
  { v: 'transfer', l: 'Bank transfer' },
  { v: 'cash', l: 'Cash' },
  { v: 'scholarship_full', l: 'Full scholarship' },
];

const SORT_OPTIONS = [
  { v: '-created_at', l: 'Newest first' },
  { v: 'created_at', l: 'Oldest first' },
  { v: '-paid_at', l: 'Recently paid' },
  { v: '-amount', l: 'Amount (high–low)' },
  { v: 'amount', l: 'Amount (low–high)' },
  { v: 'reference', l: 'Reference (A–Z)' },
  { v: 'status', l: 'Status' },
];

export function FinancePage() {
  const { openDrawer, openModal } = useOverlay();
  const { toast } = useToast();

  const [tab, setTab] = useState<'payments' | 'codes' | 'funding'>('payments');

  // KPIs date range filter (also usable to scope export/list if desired)
  const [kpiFrom, setKpiFrom] = useState('');
  const [kpiTo, setKpiTo] = useState('');

  // Payments list filters
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [methodFilter, setMethodFilter] = useState<string>('');
  const [programmeFilter, setProgrammeFilter] = useState<string>('');
  const [cohortFilter, setCohortFilter] = useState<string>('');
  const [sort, setSort] = useState<string>('-created_at');
  const [query, setQuery] = useState<string>('');
  const [debouncedQuery, setDebouncedQuery] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const perPage = 15;

  // Per-row receipt download loading
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  // Queued CSV export state
  const [activeExportId, setActiveExportId] = useState<string | null>(null);
  const autoDownloadedExportRef = useRef<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  // Queries
  const kpisQ = useFinanceKpisQuery({
    from: kpiFrom || undefined,
    to: kpiTo || undefined,
  });

  const paymentsQ = usePaymentsListQuery(
    {
      page,
      per_page: perPage,
      q: debouncedQuery || undefined,
      status: statusFilter === 'all' ? undefined : statusFilter,
      method: methodFilter || undefined,
      programme_id: programmeFilter || undefined,
      cohort_id: cohortFilter || undefined,
      from: kpiFrom || undefined,
      to: kpiTo || undefined,
      sort,
    },
    tab === 'payments',
  );

  const fundingQ = useFundingSummaryQuery(tab === 'funding');
  const programmesQ = useProgrammesListQuery({ per_page: 100 }, tab === 'payments');
  const cohortsQ = useCohortsListQuery({ per_page: 100 }, tab === 'payments');

  const exportMut = useRequestPaymentExportMutation();
  const exportStatusQ = usePaymentExportStatusQuery(activeExportId, Boolean(activeExportId));

  // Auto-open CSV download once export transitions to ready/completed
  useEffect(() => {
    const exp = exportStatusQ.data;
    if (!exp || !activeExportId) return;
    const st = String(exp.status || '').toLowerCase();
    const dlUrl = exp.download_url || exp.file_url || exp.url || '';
    if (
      ['ready', 'completed', 'done'].includes(st) &&
      dlUrl &&
      autoDownloadedExportRef.current !== activeExportId
    ) {
      autoDownloadedExportRef.current = activeExportId;
      window.open(dlUrl, '_blank', 'noopener,noreferrer');
      toast('Payments CSV export is ready.');
    }
  }, [exportStatusQ.data, activeExportId, toast]);

  // Parse KPIs
  const kpiData = asRecord(kpisQ.data);
  const collectedAmt = readMoney(
    kpiData,
    [
      'revenue_collected',
      'collected',
      'collected_ngn',
      'collected_amount',
      'total_collected',
      'revenue',
      'paid_amount',
      'paid_total',
    ],
    ['revenue_collected_kobo', 'collected_kobo', 'revenue_kobo', 'paid_kobo'],
  );
  const revenueThisMonth = readMoney(
    kpiData,
    ['revenue_this_month'],
    ['revenue_this_month_kobo'],
  );
  const collectedCount = readCount(
    kpiData,
    ['collected_count', 'paid_count', 'confirmed_count'],
    ['collected', 'paid'],
  );

  const awaitingAmt = readMoney(
    kpiData,
    [
      'transfers_to_confirm',
      'awaiting_verification',
      'awaiting_confirmation',
      'awaiting_verification_amount',
      'awaiting_verification_ngn',
      'pending_transfers_amount',
      'pending_verification',
    ],
    ['awaiting_verification_kobo', 'awaiting_confirmation_kobo', 'pending_transfers_kobo'],
  );
  const awaitingCount = readCount(
    kpiData,
    ['awaiting_verification_count', 'awaiting_confirmation_count', 'pending_transfers_count'],
    ['transfers_to_confirm', 'awaiting_verification', 'awaiting_confirmation', 'pending_transfers'],
  );

  const discountsAmt = readMoney(
    kpiData,
    ['discounts_given', 'discounts', 'total_discounts', 'discount_total', 'discounts_ngn', 'discount_amount'],
    ['discounts_given_kobo', 'discounts_kobo', 'discount_total_kobo'],
  );
  const scholarshipAwardedAmt = readMoney(
    kpiData,
    ['scholarship_awarded'],
    ['scholarship_awarded_kobo'],
  );
  const discountsCount = readCount(
    kpiData,
    ['discounts_count', 'discounted_payments_count', 'promo_redemptions_count'],
    ['discounts', 'discounts_given'],
  );

  const failedCount =
    readCount(kpiData, ['failed_count', 'failed_payments_count', 'failed'], ['failed']) ?? 0;
  const failedAmt = readMoney(kpiData, ['failed_amount', 'failed_ngn'], ['failed_kobo']);

  // Dropdown options
  const programmeOptions = useMemo(
    () => [
      { v: '', l: 'All programmes' },
      ...(programmesQ.data?.data || []).map((pr) => ({
        v: pr.id,
        l: pr.name || pr.short_name || pr.slug || 'Programme',
      })),
    ],
    [programmesQ.data],
  );

  const cohortOptions = useMemo(
    () => [
      { v: '', l: 'All cohorts' },
      ...(cohortsQ.data?.data || []).map((c) => ({
        v: c.id,
        l: c.name || 'Cohort',
      })),
    ],
    [cohortsQ.data],
  );

  // Payments pagination
  const rows = paymentsQ.data?.data || [];
  const meta = paymentsQ.data?.meta;
  const totalPages = Math.max(1, meta?.last_page ?? 1);
  const totalRows = meta?.total ?? rows.length;
  const currentPage = meta?.current_page ?? page;

  // Handlers
  const handleRowReceipt = async (p: AdminPayment) => {
    setDownloadingId(p.id);
    try {
      const res = await financeService.fetchReceipt(p.id, p.reference || p.id);
      if (res.url) {
        window.open(res.url, '_blank', 'noopener,noreferrer');
      } else if (res.blob) {
        triggerBlobDownload(res.blob, res.filename);
      }
      toast('Receipt downloaded');
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to download receipt',
        'circle-alert',
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const handleRequestExport = async () => {
    const params: PaymentExportParams = {
      q: debouncedQuery || undefined,
      status: statusFilter === 'all' ? undefined : statusFilter,
      method: methodFilter || undefined,
      programme_id: programmeFilter || undefined,
      cohort_id: cohortFilter || undefined,
      from: kpiFrom || undefined,
      to: kpiTo || undefined,
    };
    try {
      const job = await exportMut.mutateAsync(params);
      const dlUrl = job.download_url || job.file_url || job.url;
      if (dlUrl) {
        window.open(dlUrl, '_blank', 'noopener,noreferrer');
        toast('Payments export ready.');
        setActiveExportId(null);
      } else if (job.id) {
        autoDownloadedExportRef.current = null;
        setActiveExportId(job.id);
        toast('Export queued. Checking status…');
      } else {
        toast('Export requested.');
      }
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to request CSV export',
        'circle-alert',
      );
    }
  };

  // Parse Scholarship Funding Summary defensively
  const fundingParsed = useMemo(() => {
    const raw = fundingQ.data;
    if (!raw) return null;
    const rec = asRecord(raw);
    const listRaw = Array.isArray(raw)
      ? raw
      : asArray<Record<string, unknown>>(
          rec?.by_scheme ||
            rec?.schemes ||
            rec?.by_scholarship ||
            rec?.scholarships ||
            rec?.breakdown ||
            rec?.items,
        );

    const bars = listRaw.map((item) => {
      const label =
        pickStr(item, ['name', 'label', 'scheme', 'title', 'scholarship_name']) || 'Scholarship';
      const pct = toNumber(item.percent);
      const amt = readMoney(
        item,
        ['awarded', 'awarded_amount', 'total_amount', 'amount_ngn', 'amount', 'value', 'total_ngn', 'total_value'],
        ['awarded_kobo', 'total_kobo', 'amount_kobo'],
      );
      const count = readCount(item, ['awards', 'awards_count', 'awarded_count', 'count', 'recipients_count']);
      const shortName = label.replace(' Scholarship', '').replace(' Award', '');
      return {
        l: pct !== null ? `${shortName} (${pct}%)` : shortName,
        v: amt,
        t: count !== null ? `${ngn(amt)} (${count})` : ngn(amt),
      };
    });

    const totalAwardedAmt =
      readMoney(
        rec,
        ['total_awarded_amount', 'total_awarded', 'total_amount', 'awarded_amount', 'total_value', 'total_funded'],
        ['total_awarded_kobo', 'total_kobo', 'awarded_kobo'],
      ) || bars.reduce((s, b) => s + b.v, 0);

    const awardsGranted = readCount(rec, ['awards_granted', 'awarded_count', 'total_awards', 'awards_count']);
    const pendingDecisions = readCount(rec, ['pending_decisions', 'pending_count', 'awaiting_decision_count']);
    const redeemedAmt = readMoney(
      rec,
      ['redeemed_amount', 'total_redeemed', 'used_amount'],
      ['redeemed_kobo', 'used_kobo'],
    );
    const redeemedCount = readCount(rec, ['redeemed_count', 'redemptions_count', 'used_count']);
    const standardFee = readMoney(rec, ['standard_fee', 'course_fee', 'base_fee'], ['standard_fee_kobo']);

    return {
      bars,
      totalAwardedAmt,
      awardsGranted,
      pendingDecisions,
      redeemedAmt,
      redeemedCount,
      standardFee,
    };
  }, [fundingQ.data]);

  const exportStatus = String(exportStatusQ.data?.status || '').toLowerCase();
  const exportUrl =
    exportStatusQ.data?.download_url ||
    exportStatusQ.data?.file_url ||
    exportStatusQ.data?.url ||
    '';

  return (
    <>
      <PageHeader
        title="Finance"
        sub="Payments, discount codes and scholarship funding."
        actions={
          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            <input
              type="date"
              className="inp"
              aria-label="From date"
              title="From date"
              style={{ width: 145, height: 34, padding: '4px 10px', fontSize: 12.5 }}
              value={kpiFrom}
              onChange={(e) => {
                setKpiFrom(e.target.value);
                setPage(1);
              }}
            />
            <span className="muted" style={{ fontSize: 12 }}>
              to
            </span>
            <input
              type="date"
              className="inp"
              aria-label="To date"
              title="To date"
              style={{ width: 145, height: 34, padding: '4px 10px', fontSize: 12.5 }}
              value={kpiTo}
              onChange={(e) => {
                setKpiTo(e.target.value);
                setPage(1);
              }}
            />
            {(kpiFrom || kpiTo) && (
              <button
                type="button"
                className="btn btn-line btn-sm"
                onClick={() => {
                  setKpiFrom('');
                  setKpiTo('');
                  setPage(1);
                }}
              >
                Clear dates
              </button>
            )}
          </div>
        }
      />

      {kpisQ.isError ? (
        <div className="callout bad" style={{ marginBottom: 16 }}>
          <Ic name="circle-alert" />
          <span>{(kpisQ.error as Error)?.message || 'Unable to load finance KPIs.'}</span>
          <button
            type="button"
            className="btn btn-line btn-sm"
            style={{ marginLeft: 'auto' }}
            onClick={() => kpisQ.refetch()}
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="kpis">
          <KpiCard
            label="Collected"
            value={kpisQ.isLoading ? '…' : ngn(collectedAmt)}
            sub={
              revenueThisMonth > 0
                ? `${ngn(revenueThisMonth)} this month`
                : collectedCount !== null
                ? `${collectedCount} confirmed ${collectedCount === 1 ? 'payment' : 'payments'}`
                : 'Confirmed payments'
            }
            icon="wallet"
          />
          <KpiCard
            label="Awaiting verification"
            value={kpisQ.isLoading ? '…' : ngn(awaitingAmt)}
            sub={
              awaitingCount !== null
                ? `${awaitingCount} bank ${awaitingCount === 1 ? 'transfer' : 'transfers'}`
                : 'Bank transfers'
            }
            icon="banknote"
            tone="accent"
          />
          <KpiCard
            label="Discounts given"
            value={kpisQ.isLoading ? '…' : ngn(discountsAmt)}
            sub={
              scholarshipAwardedAmt > 0
                ? `${ngn(scholarshipAwardedAmt)} in scholarships`
                : discountsCount !== null
                ? `${discountsCount} discounted ${discountsCount === 1 ? 'payment' : 'payments'}`
                : 'Across all payments'
            }
            icon="percent"
          />
          <KpiCard
            label="Failed"
            value={kpisQ.isLoading ? '…' : failedCount}
            sub={failedAmt > 0 ? ngn(failedAmt) : 'Failed payment attempts'}
            icon="triangle-alert"
            tone="accent"
          />
        </div>
      )}

      <TabsBar
        tabs={[
          { id: 'payments', label: 'Payments', count: tab === 'payments' ? totalRows : undefined },
          { id: 'codes', label: 'Discount codes' },
          { id: 'funding', label: 'Scholarship funding' },
        ]}
        active={tab}
        onChange={(id) => setTab(id as 'payments' | 'codes' | 'funding')}
      />

      {tab === 'payments' && (
        <>
          <ChipsBar
            chips={STATUS_CHIPS.map((c) => ({ id: c.id, label: c.label }))}
            active={statusFilter}
            onChange={(f) => {
              setStatusFilter(f);
              setPage(1);
            }}
          />

          <div className="toolbar" style={{ flexWrap: 'wrap', gap: 8 }}>
            <SearchBox
              value={query}
              onChange={(v) => {
                setQuery(v);
                setPage(1);
              }}
              placeholder="Search reference, student, narration"
            />
            <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
              <div style={{ minWidth: 150 }}>
                <CustomDropdown
                  value={methodFilter}
                  options={METHOD_OPTIONS}
                  onChange={(v) => {
                    setMethodFilter(v);
                    setPage(1);
                  }}
                  placeholder="All methods"
                />
              </div>
              <div style={{ minWidth: 170 }}>
                <CustomDropdown
                  value={programmeFilter}
                  options={programmeOptions}
                  onChange={(v) => {
                    setProgrammeFilter(v);
                    setPage(1);
                  }}
                  placeholder="All programmes"
                />
              </div>
              <div style={{ minWidth: 160 }}>
                <CustomDropdown
                  value={cohortFilter}
                  options={cohortOptions}
                  onChange={(v) => {
                    setCohortFilter(v);
                    setPage(1);
                  }}
                  placeholder="All cohorts"
                />
              </div>
              <div style={{ minWidth: 155 }}>
                <CustomDropdown
                  value={sort}
                  options={SORT_OPTIONS}
                  onChange={(v) => {
                    setSort(v);
                    setPage(1);
                  }}
                />
              </div>
              <button
                type="button"
                className="btn btn-line btn-sm"
                disabled={exportMut.isPending}
                onClick={handleRequestExport}
              >
                <Ic name="download" />
                {exportMut.isPending ? 'Requesting…' : 'Export CSV'}
              </button>
            </div>
          </div>

          {activeExportId && (
            <div
              className={`callout ${
                exportStatus === 'failed' || exportStatus === 'error' ? 'bad' : ''
              }`}
              style={{ marginBottom: 12 }}
            >
              <Ic
                name={
                  exportStatus === 'failed' || exportStatus === 'error'
                    ? 'circle-alert'
                    : ['ready', 'completed', 'done'].includes(exportStatus)
                    ? 'check-circle-2'
                    : 'clock'
                }
              />
              <span>
                {exportStatus === 'failed' || exportStatus === 'error'
                  ? exportStatusQ.data?.error_message ||
                    exportStatusQ.data?.error ||
                    'CSV export failed.'
                  : ['ready', 'completed', 'done'].includes(exportStatus)
                  ? 'Your payments CSV export is ready to download.'
                  : 'Preparing your payments CSV export…'}
              </span>
              <div className="row" style={{ marginLeft: 'auto', gap: 6 }}>
                {exportUrl && (
                  <a
                    href={exportUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-brand btn-sm"
                  >
                    <Ic name="download" />
                    Download CSV
                  </a>
                )}
                <button
                  type="button"
                  className="btn btn-line btn-sm"
                  onClick={() => setActiveExportId(null)}
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          <Card>
            {paymentsQ.isLoading ? (
              <Loader label="Loading payments…" />
            ) : paymentsQ.isError ? (
              <div className="callout bad">
                <Ic name="circle-alert" />
                <span>{(paymentsQ.error as Error)?.message || 'Unable to load payments.'}</span>
                <button
                  type="button"
                  className="btn btn-line btn-sm"
                  style={{ marginLeft: 'auto' }}
                  onClick={() => paymentsQ.refetch()}
                >
                  Retry
                </button>
              </div>
            ) : rows.length === 0 ? (
              <div className="empty">
                <Ic name="banknote" />
                <p>No payments match the current filters.</p>
              </div>
            ) : (
              <>
                <DataTable
                  rows={rows}
                  rowKey={(p) => p.id}
                  onRowClick={(p) =>
                    openDrawer(p.reference || 'Payment details', () => (
                      <PaymentDetailDrawer paymentId={p.id} />
                    ))
                  }
                  cols={[
                    {
                      header: 'Payment',
                      className: 'nowrap',
                      render: (p) => (
                        <>
                          <b>{p.reference || p.id.slice(0, 8)}</b>
                          {p.narration && p.narration !== p.reference && (
                            <small className="sub">{p.narration}</small>
                          )}
                        </>
                      ),
                    },
                    {
                      header: 'Student',
                      className: 'nowrap',
                      render: (p) => {
                        const name = paymentStudentName(p);
                        const email = paymentStudentEmail(p);
                        return (
                          <>
                            <span>{name}</span>
                            {email && <small className="sub">{email}</small>}
                          </>
                        );
                      },
                    },
                    {
                      header: 'Programme',
                      className: 'nowrap',
                      render: (p) => {
                        const prog = paymentProgrammeName(p);
                        const cohort = paymentCohortName(p);
                        return (
                          <>
                            <span>{prog}</span>
                            {cohort && <small className="sub">{cohort}</small>}
                          </>
                        );
                      },
                    },
                    {
                      header: 'Amount',
                      className: 'nowrap',
                      render: (p) => {
                        const amt = paymentAmountNgn(p);
                        const disc = paymentDiscountNgn(p);
                        const code = paymentPromoCode(p);
                        return (
                          <>
                            <b>{ngn(amt)}</b>
                            {disc > 0 && (
                              <small className="sub">
                                {code ? `${code} ` : ''}−{ngn(disc)}
                              </small>
                            )}
                          </>
                        );
                      },
                    },
                    {
                      header: 'Method',
                      className: 'nowrap',
                      render: (p) => paymentMethodLabel(p.method),
                    },
                    {
                      header: 'Status',
                      className: 'nowrap',
                      render: (p) => <Pill status={paymentStatusLabel(p.status)} />,
                    },
                    {
                      header: 'Date',
                      className: 'nowrap',
                      render: (p) => {
                        const dt = p.paid_at || p.created_at;
                        return dt ? fD(safeDate(dt)) : '—';
                      },
                    },
                    {
                      header: '',
                      className: 'ra',
                      render: (p) => (
                        <div
                          className="row"
                          style={{ justifyContent: 'flex-end' }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          {isAwaitingTransfer(p) && (
                            <button
                              type="button"
                              className="btn btn-brand btn-sm"
                              onClick={() =>
                                openModal('Confirm bank transfer', () => (
                                  <ConfirmTransferModal payment={p} />
                                ))
                              }
                            >
                              Confirm
                            </button>
                          )}
                          {isPaid(p) && (
                            <button
                              type="button"
                              className="btn btn-line btn-sm"
                              disabled={downloadingId === p.id}
                              onClick={() => handleRowReceipt(p)}
                            >
                              <Ic name="download" />
                              {downloadingId === p.id ? 'Loading…' : 'Receipt'}
                            </button>
                          )}
                        </div>
                      ),
                    },
                  ]}
                />
                <Pagination
                  page={currentPage}
                  totalPages={totalPages}
                  totalRows={totalRows}
                  perPage={perPage}
                  onPageChange={setPage}
                />
              </>
            )}
          </Card>
        </>
      )}

      {tab === 'codes' && <DiscountCodesTab />}

      {tab === 'funding' && (
        <>
          {fundingQ.isLoading ? (
            <Card>
              <Loader label="Loading scholarship funding summary…" />
            </Card>
          ) : fundingQ.isError ? (
            <div className="callout bad">
              <Ic name="circle-alert" />
              <span>
                {(fundingQ.error as Error)?.message || 'Unable to load scholarship funding summary.'}
              </span>
              <button
                type="button"
                className="btn btn-line btn-sm"
                style={{ marginLeft: 'auto' }}
                onClick={() => fundingQ.refetch()}
              >
                Retry
              </button>
            </div>
          ) : (
            <div className="cols c2">
              <Card title="Awarded value by scholarship">
                {fundingParsed && fundingParsed.bars.length > 0 ? (
                  <HorizontalBars data={fundingParsed.bars} />
                ) : (
                  <div className="empty">
                    <Ic name="award" />
                    <p>No scholarship awards recorded yet.</p>
                  </div>
                )}
              </Card>
              <Card title="Funding summary">
                <p style={{ marginBottom: 12 }}>
                  Scholarships and discount codes sit on the order as funding lines, so every naira
                  is traceable.
                </p>
                <dl className="kvl">
                  <div>
                    <dt>Total awarded value</dt>
                    <dd>
                      <b>{ngn(fundingParsed?.totalAwardedAmt ?? 0)}</b>
                    </dd>
                  </div>
                  {fundingParsed?.standardFee ? (
                    <div>
                      <dt>Standard fee</dt>
                      <dd>{ngn(fundingParsed.standardFee)}</dd>
                    </div>
                  ) : null}
                  {fundingParsed?.awardsGranted !== null &&
                    fundingParsed?.awardsGranted !== undefined && (
                      <div>
                        <dt>Awards granted</dt>
                        <dd>{fundingParsed.awardsGranted}</dd>
                      </div>
                    )}
                  {fundingParsed?.pendingDecisions !== null &&
                    fundingParsed?.pendingDecisions !== undefined && (
                      <div>
                        <dt>Pending decisions</dt>
                        <dd>{fundingParsed.pendingDecisions}</dd>
                      </div>
                    )}
                  {fundingParsed?.redeemedAmt ? (
                    <div>
                      <dt>Redeemed value</dt>
                      <dd>{ngn(fundingParsed.redeemedAmt)}</dd>
                    </div>
                  ) : null}
                  {fundingParsed?.redeemedCount !== null &&
                    fundingParsed?.redeemedCount !== undefined && (
                      <div>
                        <dt>Codes redeemed</dt>
                        <dd>{fundingParsed.redeemedCount}</dd>
                      </div>
                    )}
                </dl>
              </Card>
            </div>
          )}
        </>
      )}
    </>
  );
}
