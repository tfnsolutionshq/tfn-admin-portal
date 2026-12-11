import { useEffect, useState } from 'react';
import { useOverlay } from '@/app/providers/OverlayContext';
import { useToast } from '@/app/providers/ToastContext';
import type {
  AdminPromoCode,
  CreatePromoCodePayload,
  PromoCodeType,
  UpdatePromoCodePayload,
} from '@/core/api/finance.types';
import { ApiError } from '@/core/api/types';
import {
  useCreatePromoCodeMutation,
  useDeletePromoCodeMutation,
  usePromoCodeDetailQuery,
  usePromoCodesListQuery,
  useTogglePromoCodeMutation,
  useUpdatePromoCodeMutation,
} from '@/hooks/queries';
import { safeDate } from '@/pages/admin/generalHelpers';
import { Ic } from '@/shared/components/Icon';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { DataTable, Pagination, SearchBox } from '@/shared/components/ui/DataTable';
import { Loader } from '@/shared/components/ui/Loader';
import { Card } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ChipsBar } from '@/shared/components/ui/TabsBar';
import { fD, fDT, ngn } from '@/shared/utils/format';

/* ===== Helpers ===== */

function toNum(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim()) {
    const n = Number(v.replace(/,/g, '').trim());
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function formatNairaInput(val: string): string {
  const clean = val.replace(/[^0-9.]/g, '');
  const parts = clean.split('.');
  const intPart = parts[0] ? parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') : '';
  return parts.length > 1 ? `${intPart}.${parts[1].slice(0, 2)}` : intPart;
}

function toDatetimeLocal(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromDatetimeLocal(val: string): string | null {
  if (!val.trim()) return null;
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

function isScholarshipCode(c: AdminPromoCode): boolean {
  const kind = String(c.kind || '').toLowerCase();
  if (kind === 'scholarship') return true;
  if (c.scholarship || c.scholarship_name) return true;
  return String(c.code || '').toUpperCase().startsWith('SCH-');
}

function promoTypeOf(c: AdminPromoCode): PromoCodeType {
  const t = String(c.type || '').toLowerCase();
  return t === 'flat' || t === 'fixed' ? 'flat' : 'percent';
}

function promoNumericValue(c: AdminPromoCode): number {
  const t = promoTypeOf(c);
  if (t === 'percent') {
    return toNum(c.percent) ?? toNum(c.value) ?? 0;
  }
  const direct = toNum(c.value) ?? toNum(c.amount);
  if (direct !== null) return direct;
  const kobo = toNum(c.value_kobo) ?? toNum(c.amount_kobo);
  if (kobo !== null) return kobo / 100;
  return 0;
}

function promoOfferText(c: AdminPromoCode): string {
  const t = promoTypeOf(c);
  const v = promoNumericValue(c);
  if (t === 'percent') return `${v}% off`;
  return `${ngn(v)} off`;
}

function promoUsesCount(c: AdminPromoCode): number {
  return toNum(c.redemptions_count) ?? toNum(c.uses) ?? 0;
}

function promoIsActive(c: AdminPromoCode): boolean {
  if (typeof c.is_active === 'boolean') return c.is_active;
  const st = String(c.status || '').toLowerCase();
  return st === 'active';
}

function promoIsExpired(c: AdminPromoCode): boolean {
  if (typeof c.is_expired === 'boolean') return c.is_expired;
  if (!c.expires_at) return false;
  const d = new Date(c.expires_at);
  return !Number.isNaN(d.getTime()) && d.getTime() < Date.now();
}

function promoStatusLabel(c: AdminPromoCode): string {
  if (!promoIsActive(c)) return 'Disabled';
  if (promoIsExpired(c)) return 'Expired';
  return 'Active';
}

function promoScholarshipName(c: AdminPromoCode): string {
  if (c.scholarship_name) return c.scholarship_name;
  if (typeof c.scholarship === 'string') return c.scholarship;
  if (c.scholarship && typeof c.scholarship === 'object' && c.scholarship.name) {
    return c.scholarship.name;
  }
  return 'Scholarship';
}

function promoOwnerEmail(c: AdminPromoCode): string {
  if (c.owner_email) return c.owner_email;
  if (c.applicant_email) return c.applicant_email;
  if (typeof c.owner === 'string') return c.owner;
  if (c.owner && typeof c.owner === 'object') return c.owner.email || c.owner.name || '';
  return '';
}

function canDeleteCode(c: AdminPromoCode): boolean {
  return !isScholarshipCode(c) && promoUsesCount(c) === 0;
}

/* ===== Create Campaign Code Modal ===== */

function CreatePromoCodeModal() {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const createMut = useCreatePromoCodeMutation();

  const [code, setCode] = useState('');
  const [type, setType] = useState<PromoCodeType>('percent');
  const [value, setValue] = useState('');
  const [label, setLabel] = useState('');
  const [usageLimit, setUsageLimit] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [fieldErrs, setFieldErrs] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState('');

  const handleSave = async () => {
    setFieldErrs({});
    setFormErr('');
    const nextErrs: Record<string, string> = {};
    const cleanCode = code.trim().toUpperCase();

    if (!cleanCode) {
      nextErrs.code = 'Enter a promo code.';
    } else if (cleanCode.startsWith('SCH-')) {
      nextErrs.code = 'The SCH- prefix is reserved for scholarship codes.';
    }

    const rawVal = value.replace(/,/g, '').trim();
    const numVal = Number(rawVal);
    if (!rawVal || !Number.isFinite(numVal) || numVal <= 0) {
      nextErrs.value =
        type === 'percent' ? 'Enter a percentage between 1 and 100.' : 'Enter an amount in Naira.';
    } else if (type === 'percent' && (numVal < 1 || numVal > 100)) {
      nextErrs.value = 'Percentage must be between 1 and 100.';
    }

    if (usageLimit.trim()) {
      const lim = Number(usageLimit.trim());
      if (!Number.isInteger(lim) || lim < 1) {
        nextErrs.usage_limit = 'Usage limit must be a positive whole number.';
      }
    }

    if (Object.keys(nextErrs).length) {
      setFieldErrs(nextErrs);
      return;
    }

    const payload: CreatePromoCodePayload = {
      code: cleanCode,
      type,
      value: type === 'percent' ? Math.round(numVal) : numVal.toFixed(2),
      label: label.trim() || null,
      usage_limit: usageLimit.trim() ? Number(usageLimit.trim()) : null,
      starts_at: fromDatetimeLocal(startsAt),
      expires_at: fromDatetimeLocal(expiresAt),
      is_active: isActive,
    };

    try {
      await createMut.mutateAsync(payload);
      closeOverlays();
      toast(`Campaign code ${cleanCode} created.`);
    } catch (err) {
      if (err instanceof ApiError) {
        const next: Record<string, string> = {};
        for (const [k, msgs] of Object.entries(err.errors || {})) {
          if (msgs[0]) next[k] = msgs[0];
        }
        setFieldErrs(next);
        setFormErr(err.message);
      } else {
        setFormErr('Unable to create campaign code.');
      }
    }
  };

  return (
    <>
      {formErr && (
        <div className="callout bad" style={{ marginBottom: 12 }}>
          <Ic name="circle-alert" />
          <span>{formErr}</span>
        </div>
      )}

      <div className="fgrid">
        <div className="fld">
          <label>Code</label>
          <input
            className="inp"
            placeholder="e.g. LAUNCH20"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
          />
          <small className="muted">The SCH- prefix is reserved for scholarship codes.</small>
          {fieldErrs.code && <span className="emsg">{fieldErrs.code}</span>}
        </div>

        <div className="fld">
          <label>Discount type</label>
          <CustomDropdown
            value={type}
            options={[
              { v: 'percent', l: 'Percentage off (%)' },
              { v: 'flat', l: 'Fixed amount off (NGN)' },
            ]}
            onChange={(v) => {
              setType(v as PromoCodeType);
              setValue('');
            }}
          />
          {fieldErrs.type && <span className="emsg">{fieldErrs.type}</span>}
        </div>

        <div className="fld">
          <label>{type === 'percent' ? 'Percent (1–100)' : 'Amount (NGN)'}</label>
          <input
            className="inp"
            inputMode="decimal"
            placeholder={type === 'percent' ? 'e.g. 20' : 'e.g. 5,000'}
            value={value}
            onChange={(e) =>
              setValue(
                type === 'percent'
                  ? e.target.value.replace(/[^0-9]/g, '')
                  : formatNairaInput(e.target.value),
              )
            }
          />
          {fieldErrs.value && <span className="emsg">{fieldErrs.value}</span>}
        </div>

        <div className="fld">
          <label>Usage limit (optional)</label>
          <input
            type="number"
            min={1}
            className="inp"
            placeholder="Unlimited"
            value={usageLimit}
            onChange={(e) => setUsageLimit(e.target.value)}
          />
          {fieldErrs.usage_limit && <span className="emsg">{fieldErrs.usage_limit}</span>}
        </div>

        <div className="fld" style={{ gridColumn: '1 / -1' }}>
          <label>Label / description (optional)</label>
          <input
            className="inp"
            placeholder="e.g. Launch offer"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
          {fieldErrs.label && <span className="emsg">{fieldErrs.label}</span>}
        </div>

        <div className="fld">
          <label>Starts at (optional)</label>
          <input
            type="datetime-local"
            className="inp"
            value={startsAt}
            onChange={(e) => setStartsAt(e.target.value)}
          />
          {fieldErrs.starts_at && <span className="emsg">{fieldErrs.starts_at}</span>}
        </div>

        <div className="fld">
          <label>Expires at (optional)</label>
          <input
            type="datetime-local"
            className="inp"
            value={expiresAt}
            onChange={(e) => setExpiresAt(e.target.value)}
          />
          {fieldErrs.expires_at && <span className="emsg">{fieldErrs.expires_at}</span>}
        </div>
      </div>

      <label
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          marginTop: 10,
          fontSize: 13,
          cursor: 'pointer',
        }}
      >
        <input
          type="checkbox"
          checked={isActive}
          onChange={(e) => setIsActive(e.target.checked)}
        />
        <span>Active immediately</span>
      </label>

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          disabled={createMut.isPending}
          onClick={closeOverlays}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          disabled={createMut.isPending}
          onClick={handleSave}
        >
          {createMut.isPending ? 'Creating…' : 'Create code'}
        </button>
      </div>
    </>
  );
}

/* ===== Edit Promo Code Modal ===== */

function EditPromoCodeModal({ promo }: { promo: AdminPromoCode }) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const updateMut = useUpdatePromoCodeMutation();

  const type = promoTypeOf(promo);
  const initialVal = promoNumericValue(promo);

  const [label, setLabel] = useState(promo.label || '');
  const [value, setValue] = useState(
    type === 'percent' ? String(initialVal || '') : formatNairaInput(String(initialVal || '')),
  );
  const [usageLimit, setUsageLimit] = useState(
    promo.usage_limit !== null && promo.usage_limit !== undefined ? String(promo.usage_limit) : '',
  );
  const [startsAt, setStartsAt] = useState(toDatetimeLocal(promo.starts_at));
  const [expiresAt, setExpiresAt] = useState(toDatetimeLocal(promo.expires_at));
  const [isActive, setIsActive] = useState(promoIsActive(promo));
  const [fieldErrs, setFieldErrs] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState('');

  const handleSave = async () => {
    setFieldErrs({});
    setFormErr('');
    const nextErrs: Record<string, string> = {};

    const rawVal = value.replace(/,/g, '').trim();
    const numVal = Number(rawVal);
    if (!rawVal || !Number.isFinite(numVal) || numVal <= 0) {
      nextErrs.value =
        type === 'percent' ? 'Enter a percentage between 1 and 100.' : 'Enter an amount in Naira.';
    } else if (type === 'percent' && (numVal < 1 || numVal > 100)) {
      nextErrs.value = 'Percentage must be between 1 and 100.';
    }

    if (usageLimit.trim()) {
      const lim = Number(usageLimit.trim());
      if (!Number.isInteger(lim) || lim < 1) {
        nextErrs.usage_limit = 'Usage limit must be a positive whole number.';
      }
    }

    if (Object.keys(nextErrs).length) {
      setFieldErrs(nextErrs);
      return;
    }

    const payload: UpdatePromoCodePayload = {
      label: label.trim() || null,
      value: type === 'percent' ? Math.round(numVal) : numVal.toFixed(2),
      usage_limit: usageLimit.trim() ? Number(usageLimit.trim()) : null,
      starts_at: fromDatetimeLocal(startsAt),
      expires_at: fromDatetimeLocal(expiresAt),
      is_active: isActive,
    };

    try {
      await updateMut.mutateAsync({ id: promo.id, payload });
      closeOverlays();
      toast(`Updated code ${promo.code}.`);
    } catch (err) {
      if (err instanceof ApiError) {
        const next: Record<string, string> = {};
        for (const [k, msgs] of Object.entries(err.errors || {})) {
          if (msgs[0]) next[k] = msgs[0];
        }
        setFieldErrs(next);
        setFormErr(err.message);
      } else {
        setFormErr('Unable to update discount code.');
      }
    }
  };

  return (
    <>
      <div className="callout" style={{ marginBottom: 12 }}>
        <Ic name="info" />
        <span>
          Code <b>{promo.code}</b> ({type === 'percent' ? 'Percentage' : 'Fixed amount'}) — code
          and type cannot be changed after creation.
        </span>
      </div>

      {formErr && (
        <div className="callout bad" style={{ marginBottom: 12 }}>
          <Ic name="circle-alert" />
          <span>{formErr}</span>
        </div>
      )}

      <div className="fgrid">
        <div className="fld" style={{ gridColumn: '1 / -1' }}>
          <label>Label / description</label>
          <input
            className="inp"
            placeholder="e.g. Launch offer (extended)"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
          {fieldErrs.label && <span className="emsg">{fieldErrs.label}</span>}
        </div>

        <div className="fld">
          <label>{type === 'percent' ? 'Percent (1–100)' : 'Amount (NGN)'}</label>
          <input
            className="inp"
            inputMode="decimal"
            value={value}
            onChange={(e) =>
              setValue(
                type === 'percent'
                  ? e.target.value.replace(/[^0-9]/g, '')
                  : formatNairaInput(e.target.value),
              )
            }
          />
          {fieldErrs.value && <span className="emsg">{fieldErrs.value}</span>}
        </div>

        <div className="fld">
          <label>Usage limit (optional)</label>
          <input
            type="number"
            min={1}
            className="inp"
            placeholder="Unlimited"
            value={usageLimit}
            onChange={(e) => setUsageLimit(e.target.value)}
          />
          {fieldErrs.usage_limit && <span className="emsg">{fieldErrs.usage_limit}</span>}
        </div>

        <div className="fld">
          <label>Starts at (optional)</label>
          <input
            type="datetime-local"
            className="inp"
            value={startsAt}
            onChange={(e) => setStartsAt(e.target.value)}
          />
          {fieldErrs.starts_at && <span className="emsg">{fieldErrs.starts_at}</span>}
        </div>

        <div className="fld">
          <label>Expires at (optional)</label>
          <input
            type="datetime-local"
            className="inp"
            value={expiresAt}
            onChange={(e) => setExpiresAt(e.target.value)}
          />
          {fieldErrs.expires_at && <span className="emsg">{fieldErrs.expires_at}</span>}
        </div>
      </div>

      <label
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          marginTop: 10,
          fontSize: 13,
          cursor: 'pointer',
        }}
      >
        <input
          type="checkbox"
          checked={isActive}
          onChange={(e) => setIsActive(e.target.checked)}
        />
        <span>Active</span>
      </label>

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          disabled={updateMut.isPending}
          onClick={closeOverlays}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          disabled={updateMut.isPending}
          onClick={handleSave}
        >
          {updateMut.isPending ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </>
  );
}

/* ===== Delete Promo Code Modal ===== */

function DeletePromoCodeModal({
  promo,
  onDeleted,
}: {
  promo: AdminPromoCode;
  onDeleted?: () => void;
}) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const deleteMut = useDeletePromoCodeMutation();
  const [err, setErr] = useState('');

  const handleDelete = async () => {
    setErr('');
    try {
      await deleteMut.mutateAsync(promo.id);
      if (onDeleted) onDeleted();
      else closeOverlays();
      toast(`Deleted discount code ${promo.code}.`);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Unable to delete discount code.');
    }
  };

  return (
    <>
      <p style={{ marginBottom: 12 }}>
        Are you sure you want to permanently delete the unused campaign code <b>{promo.code}</b>?
        This action cannot be undone.
      </p>
      {err && (
        <div className="callout bad" style={{ marginBottom: 12 }}>
          <Ic name="circle-alert" />
          <span>{err}</span>
        </div>
      )}
      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          disabled={deleteMut.isPending}
          onClick={closeOverlays}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          disabled={deleteMut.isPending}
          onClick={handleDelete}
        >
          {deleteMut.isPending ? 'Deleting…' : 'Delete code'}
        </button>
      </div>
    </>
  );
}

/* ===== Promo Code Detail Drawer ===== */

function PromoCodeDetailDrawer({ promoId }: { promoId: string }) {
  const { openModal, closeOverlays } = useOverlay();
  const { toast } = useToast();
  const detailQ = usePromoCodeDetailQuery(promoId);
  const toggleMut = useTogglePromoCodeMutation();

  if (detailQ.isLoading) {
    return <Loader label="Loading discount code…" />;
  }

  if (detailQ.isError) {
    return (
      <div className="callout bad">
        <Ic name="circle-alert" />
        <span>{(detailQ.error as Error)?.message || 'Unable to load discount code.'}</span>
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

  const c = detailQ.data;
  if (!c) return null;

  const isSch = isScholarshipCode(c);
  const active = promoIsActive(c);
  const uses = promoUsesCount(c);
  const owner = promoOwnerEmail(c);
  const redemptions = Array.isArray(c.redemptions) ? c.redemptions : [];

  const handleToggle = async () => {
    try {
      await toggleMut.mutateAsync({ id: c.id, payload: { is_active: !active } });
      toast(active ? `${c.code} disabled.` : `${c.code} enabled.`);
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to update code status.',
        'circle-alert',
      );
    }
  };

  return (
    <>
      <div className="dh">
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 12,
            display: 'grid',
            placeItems: 'center',
            background: 'var(--bg-soft, rgba(59,130,246,.12))',
            color: 'var(--brand)',
            flexShrink: 0,
          }}
        >
          <Ic name={isSch ? 'award' : 'percent'} />
        </div>
        <div>
          <h3>{c.code}</h3>
          <small>{c.label || promoOfferText(c)}</small>
        </div>
        <Pill status={promoStatusLabel(c)} />
      </div>

      <div className="dsec">
        <h5>Code details</h5>
        <dl className="kvl">
          <div>
            <dt>Purpose</dt>
            <dd>{isSch ? `Scholarship · ${promoScholarshipName(c)}` : 'Campaign'}</dd>
          </div>
          {owner && (
            <div>
              <dt>Assigned applicant</dt>
              <dd>{owner}</dd>
            </div>
          )}
          <div>
            <dt>Discount</dt>
            <dd>
              <b>{promoOfferText(c)}</b> (
              {promoTypeOf(c) === 'percent' ? 'Percentage' : 'Fixed amount'})
            </dd>
          </div>
          {c.label && (
            <div>
              <dt>Label</dt>
              <dd>{c.label}</dd>
            </div>
          )}
          <div>
            <dt>Redemptions</dt>
            <dd>
              {c.usage_limit ? `${uses} of ${c.usage_limit}` : `${uses} (Unlimited)`}
            </dd>
          </div>
          <div>
            <dt>Starts</dt>
            <dd>{c.starts_at ? fDT(safeDate(c.starts_at)) : 'Immediately'}</dd>
          </div>
          <div>
            <dt>Expires</dt>
            <dd>{c.expires_at ? fDT(safeDate(c.expires_at)) : 'Never'}</dd>
          </div>
          {c.created_at && (
            <div>
              <dt>Created</dt>
              <dd>{fDT(safeDate(c.created_at))}</dd>
            </div>
          )}
        </dl>
      </div>

      {redemptions.length > 0 && (
        <div className="dsec">
          <h5>Recent redemptions ({redemptions.length})</h5>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {redemptions.map((r, i) => {
              const disc =
                toNum(r.discount) ?? (toNum(r.discount_kobo) !== null ? Number(r.discount_kobo) / 100 : 0);
              const ts = r.redeemed_at || r.created_at;
              return (
                <div
                  key={r.id || i}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 10,
                    border: '1px solid var(--line)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <div>
                    <b style={{ fontSize: 13 }}>
                      {r.student_name || r.student_email || r.payment_reference || 'Payment'}
                    </b>
                    {ts && (
                      <div className="muted" style={{ fontSize: 11.5 }}>
                        {fDT(safeDate(ts))}
                      </div>
                    )}
                  </div>
                  {disc > 0 && <b style={{ fontSize: 13 }}>−{ngn(disc)}</b>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="dsec">
        <h5>Actions</h5>
        <div className="row">
          <button
            type="button"
            className="btn btn-line btn-sm"
            onClick={() => openModal('Edit discount code', () => <EditPromoCodeModal promo={c} />)}
          >
            <Ic name="pencil" />
            Edit
          </button>

          <button
            type="button"
            className="btn btn-line btn-sm"
            disabled={toggleMut.isPending}
            onClick={handleToggle}
          >
            {toggleMut.isPending ? 'Updating…' : active ? 'Disable' : 'Enable'}
          </button>

          {canDeleteCode(c) && (
            <button
              type="button"
              className="btn btn-line btn-sm"
              onClick={() =>
                openModal('Delete discount code', () => (
                  <DeletePromoCodeModal promo={c} onDeleted={closeOverlays} />
                ))
              }
            >
              <Ic name="trash-2" />
              Delete
            </button>
          )}
        </div>
      </div>
    </>
  );
}

/* ===== Main Discount Codes Tab ===== */

const KIND_OPTIONS = [
  { v: '', l: 'All kinds' },
  { v: 'campaign', l: 'Campaign' },
  { v: 'scholarship', l: 'Scholarship' },
];

const TYPE_OPTIONS = [
  { v: '', l: 'All types' },
  { v: 'percent', l: 'Percentage' },
  { v: 'flat', l: 'Fixed amount' },
];

const SORT_OPTIONS = [
  { v: '-created_at', l: 'Newest first' },
  { v: 'created_at', l: 'Oldest first' },
  { v: 'code', l: 'Code (A–Z)' },
  { v: '-redemptions_count', l: 'Most used' },
  { v: 'expires_at', l: 'Expiring soon' },
];

export function DiscountCodesTab() {
  const { openDrawer, openModal } = useOverlay();
  const { toast } = useToast();

  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'disabled'>('all');
  const [kindFilter, setKindFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [sort, setSort] = useState('-created_at');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [page, setPage] = useState(1);
  const perPage = 10;

  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const listQ = usePromoCodesListQuery({
    page,
    per_page: perPage,
    q: debouncedQuery || undefined,
    kind: kindFilter || undefined,
    type: typeFilter || undefined,
    is_active:
      statusFilter === 'active' ? true : statusFilter === 'disabled' ? false : undefined,
    sort,
  });

  const toggleMut = useTogglePromoCodeMutation();

  const rows = listQ.data?.data || [];
  const meta = listQ.data?.meta;
  const totalPages = Math.max(1, meta?.last_page ?? 1);
  const totalRows = meta?.total ?? rows.length;
  const currentPage = meta?.current_page ?? page;

  const handleRowToggle = async (c: AdminPromoCode) => {
    const active = promoIsActive(c);
    setTogglingId(c.id);
    try {
      await toggleMut.mutateAsync({ id: c.id, payload: { is_active: !active } });
      toast(active ? `${c.code} disabled.` : `${c.code} enabled.`);
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to update code status.',
        'circle-alert',
      );
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <>
      <div className="callout" style={{ marginBottom: 12 }}>
        <Ic name="info" />
        <span>
          Campaign codes are shared and reusable. Scholarship codes are generated automatically
          when a partial scholarship is awarded (Admissions &gt; Scholarships) — one code, one
          applicant, single use.
        </span>
      </div>

      <ChipsBar
        chips={[
          { id: 'all', label: 'All' },
          { id: 'active', label: 'Active' },
          { id: 'disabled', label: 'Disabled' },
        ]}
        active={statusFilter}
        onChange={(f) => {
          setStatusFilter(f as 'all' | 'active' | 'disabled');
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
          placeholder="Search codes or labels"
        />
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <div style={{ minWidth: 140 }}>
            <CustomDropdown
              value={kindFilter}
              options={KIND_OPTIONS}
              onChange={(v) => {
                setKindFilter(v);
                setPage(1);
              }}
              placeholder="All kinds"
            />
          </div>
          <div style={{ minWidth: 145 }}>
            <CustomDropdown
              value={typeFilter}
              options={TYPE_OPTIONS}
              onChange={(v) => {
                setTypeFilter(v);
                setPage(1);
              }}
              placeholder="All types"
            />
          </div>
          <div style={{ minWidth: 150 }}>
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
            className="btn btn-brand btn-sm"
            onClick={() => openModal('New campaign code', () => <CreatePromoCodeModal />)}
          >
            <Ic name="plus" />
            New campaign code
          </button>
        </div>
      </div>

      <Card>
        {listQ.isLoading ? (
          <Loader label="Loading discount codes…" />
        ) : listQ.isError ? (
          <div className="callout bad">
            <Ic name="circle-alert" />
            <span>{(listQ.error as Error)?.message || 'Unable to load discount codes.'}</span>
            <button
              type="button"
              className="btn btn-line btn-sm"
              style={{ marginLeft: 'auto' }}
              onClick={() => listQ.refetch()}
            >
              Retry
            </button>
          </div>
        ) : rows.length === 0 ? (
          <div className="empty">
            <Ic name="percent" />
            <p>No discount codes match the current filters.</p>
          </div>
        ) : (
          <>
            <DataTable
              rows={rows}
              rowKey={(d) => d.id}
              onRowClick={(d) =>
                openDrawer(d.code, () => <PromoCodeDetailDrawer promoId={d.id} />)
              }
              cols={[
                {
                  header: 'Code',
                  className: 'nowrap',
                  render: (d) => (
                    <>
                      <b>{d.code}</b>
                      {d.label && <small className="sub">{d.label}</small>}
                    </>
                  ),
                },
                {
                  header: 'Purpose',
                  className: 'nowrap',
                  render: (d) =>
                    isScholarshipCode(d) ? (
                      <>
                        <span className="pl info">
                          <Ic name="award" />
                          {promoScholarshipName(d)}
                        </span>
                        {promoOwnerEmail(d) && <small className="sub">{promoOwnerEmail(d)}</small>}
                      </>
                    ) : (
                      <span className="pl mute">Campaign</span>
                    ),
                },
                {
                  header: 'Offer',
                  className: 'nowrap',
                  render: (d) => promoOfferText(d),
                },
                {
                  header: 'Used',
                  className: 'nowrap',
                  render: (d) => {
                    const uses = promoUsesCount(d);
                    return d.usage_limit ? `${uses} of ${d.usage_limit}` : uses;
                  },
                },
                {
                  header: 'Expires',
                  className: 'nowrap',
                  render: (d) => (d.expires_at ? fD(safeDate(d.expires_at)) : 'Never'),
                },
                {
                  header: 'Status',
                  className: 'nowrap',
                  render: (d) => <Pill status={promoStatusLabel(d)} />,
                },
                {
                  header: '',
                  className: 'ra',
                  render: (d) => {
                    const active = promoIsActive(d);
                    return (
                      <div
                        className="row"
                        style={{ justifyContent: 'flex-end' }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          className="btn btn-line btn-sm"
                          disabled={togglingId === d.id}
                          onClick={() => handleRowToggle(d)}
                        >
                          {togglingId === d.id ? 'Updating…' : active ? 'Disable' : 'Enable'}
                        </button>
                      </div>
                    );
                  },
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
  );
}
