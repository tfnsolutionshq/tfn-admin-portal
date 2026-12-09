import { useEffect, useMemo, useState } from 'react';
import { useOverlay } from '@/app/providers/OverlayContext';
import { useToast } from '@/app/providers/ToastContext';
import type {
  AdminHubBooking,
  AdminHubSpace,
  HubBookingPlan,
} from '@/core/api/hub.types';
import { ApiError } from '@/core/api/types';
import {
  useCheckInHubBookingMutation,
  useCompleteHubBookingMutation,
  useConfirmHubBookingMutation,
  useCreateHubBookingMutation,
  useDeclineHubBookingMutation,
  useHubBookingDetailQuery,
  useHubBookingsListQuery,
  useHubSpacesListQuery,
  useMarkHubBookingPaidMutation,
} from '@/hooks/queries';
import { safeDate } from '@/pages/admin/generalHelpers';
import { Ic } from '@/shared/components/Icon';
import { Av } from '@/shared/components/ui/Avatar';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { DataTable, Pagination, SearchBox } from '@/shared/components/ui/DataTable';
import { Loader } from '@/shared/components/ui/Loader';
import { Card } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ChipsBar } from '@/shared/components/ui/TabsBar';
import { fD, fDT, fT, ngn, ymd } from '@/shared/utils/format';

/* ===== Helpers ===== */

function toNum(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim()) {
    const n = Number(v.replace(/,/g, '').trim());
    if (Number.isFinite(n)) return n;
  }
  return null;
}

const BOOKING_STATUS_LABELS: Record<string, string> = {
  requested: 'Requested',
  confirmed: 'Confirmed',
  paid: 'Paid',
  checked_in: 'Checked in',
  completed: 'Completed',
  cancelled: 'Cancelled',
  declined: 'Cancelled',
};

function bookingStatusKey(b: AdminHubBooking): string {
  return String(b.status || '').toLowerCase();
}

function bookingStatusLabel(b: AdminHubBooking): string {
  const k = bookingStatusKey(b);
  return BOOKING_STATUS_LABELS[k] || (k ? k.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase()) : 'Requested');
}

const PLAN_LABELS: Record<string, string> = {
  hourly: 'Hourly',
  daily: 'Daily',
  monthly: 'Monthly',
  annual: 'Annual',
};

function bookingPlanLabel(plan: string | null | undefined): string {
  const k = String(plan || '').toLowerCase();
  return PLAN_LABELS[k] || (k ? k.replace(/^\w/, (c) => c.toUpperCase()) : '—');
}

function bookingRef(b: AdminHubBooking): string {
  return b.reference || b.id.slice(0, 8);
}

function bookingClientName(b: AdminHubBooking): string {
  return b.name || b.client_name || 'Guest';
}

function bookingClientEmail(b: AdminHubBooking): string {
  return b.email || b.client_email || '';
}

function bookingClientPhone(b: AdminHubBooking): string {
  return b.phone || b.client_phone || '';
}

function bookingSpaceName(b: AdminHubBooking): string {
  if (b.space_name) return b.space_name;
  if (typeof b.space === 'string') return b.space;
  if (b.space && typeof b.space === 'object' && b.space.name) return b.space.name;
  return '—';
}

function bookingTotalNgn(b: AdminHubBooking): number {
  const direct = toNum(b.total) ?? toNum(b.amount);
  if (direct !== null) return direct;
  const kobo = toNum(b.total_kobo) ?? toNum(b.amount_kobo);
  if (kobo !== null) return kobo / 100;
  return 0;
}

function bookingWhenText(b: AdminHubBooking): { date: string; time: string } {
  if (b.starts_at) {
    const startD = safeDate(b.starts_at);
    const endD = b.ends_at ? safeDate(b.ends_at) : null;
    return {
      date: fD(startD),
      time: endD ? `${fT(startD)} to ${fT(endD)}` : fT(startD),
    };
  }
  const datePart = b.start_date
    ? b.end_date && b.end_date !== b.start_date
      ? `${fD(safeDate(b.start_date))} – ${fD(safeDate(b.end_date))}`
      : fD(safeDate(b.start_date))
    : '—';
  const timePart =
    b.start_time && b.end_time
      ? `${String(b.start_time).slice(0, 5)} to ${String(b.end_time).slice(0, 5)}`
      : b.start_time
      ? String(b.start_time).slice(0, 5)
      : '';
  return { date: datePart, time: timePart };
}

function isFlexiSpace(sp: AdminHubSpace | undefined): boolean {
  if (!sp) return false;
  if (sp.supports_hourly === false) return true;
  const slug = String(sp.slug || '').toLowerCase();
  const name = String(sp.name || '').toLowerCase();
  return slug.includes('flexi') || name.includes('flexi');
}

function unitsLabelForPlan(plan: HubBookingPlan): string {
  if (plan === 'hourly') return 'Hours (units)';
  if (plan === 'daily') return 'Days (units)';
  if (plan === 'monthly') return 'Months (units)';
  return 'Years (units)';
}

/* ===== Create Booking Modal ===== */

function CreateBookingModal() {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const spacesQ = useHubSpacesListQuery({ per_page: 100, is_active: true });
  const createMut = useCreateHubBookingMutation();

  const spaces = spacesQ.data?.data || [];

  const [spaceSlug, setSpaceSlug] = useState('');
  const [plan, setPlan] = useState<HubBookingPlan>('daily');
  const [units, setUnits] = useState('1');
  const [guests, setGuests] = useState('1');
  const [startDate, setStartDate] = useState(ymd(new Date()));
  const [startTime, setStartTime] = useState('09:00');
  const [status, setStatus] = useState<'confirmed' | 'requested'>('confirmed');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [fieldErrs, setFieldErrs] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState('');

  useEffect(() => {
    if (!spaceSlug && spaces.length > 0) {
      setSpaceSlug(spaces[0].slug || spaces[0].id);
    }
  }, [spaces, spaceSlug]);

  const selectedSpace = spaces.find((s) => (s.slug || s.id) === spaceSlug);
  const flexi = isFlexiSpace(selectedSpace);

  useEffect(() => {
    if (flexi && plan === 'hourly') {
      setPlan('daily');
    }
  }, [flexi, plan]);

  const planOptions = useMemo(() => {
    const all: { v: HubBookingPlan; l: string }[] = [
      { v: 'hourly', l: 'Hourly' },
      { v: 'daily', l: 'Daily' },
      { v: 'monthly', l: 'Monthly' },
      { v: 'annual', l: 'Annual' },
    ];
    return flexi ? all.filter((o) => o.v !== 'hourly') : all;
  }, [flexi]);

  const handleCreate = async () => {
    setFieldErrs({});
    setFormErr('');
    const next: Record<string, string> = {};
    if (!spaceSlug) next.space = 'Select a space.';
    if (!name.trim()) next.name = 'Enter client name.';
    if (!email.trim()) next.email = 'Enter client email.';
    if (!phone.trim()) next.phone = 'Enter client phone.';
    if (!startDate) next.start_date = 'Select a start date.';
    const uNum = Number(units);
    const gNum = Number(guests);
    if (!Number.isInteger(uNum) || uNum < 1) next.units = 'Enter at least 1 unit.';
    if (!Number.isInteger(gNum) || gNum < 1) next.guests = 'Enter at least 1 guest.';
    if (selectedSpace?.capacity && gNum > selectedSpace.capacity) {
      next.guests = `${selectedSpace.name} allows at most ${selectedSpace.capacity} guests.`;
    }

    if (Object.keys(next).length) {
      setFieldErrs(next);
      return;
    }

    try {
      const created = await createMut.mutateAsync({
        space: spaceSlug,
        plan,
        units: uNum,
        guests: gNum,
        start_date: startDate,
        start_time: startTime || undefined,
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        notes: notes.trim() || undefined,
        status,
      });
      closeOverlays();
      toast(`Booking ${bookingRef(created)} created.`);
    } catch (err) {
      if (err instanceof ApiError) {
        const errs: Record<string, string> = {};
        for (const [k, msgs] of Object.entries(err.errors || {})) {
          if (msgs[0]) errs[k] = msgs[0];
        }
        setFieldErrs(errs);
        setFormErr(err.message);
      } else {
        setFormErr('Unable to create booking.');
      }
    }
  };

  if (spacesQ.isLoading) {
    return <Loader label="Loading hub spaces…" />;
  }

  return (
    <>
      <div className="callout" style={{ marginBottom: 12 }}>
        <Ic name="info" />
        <span>The booking total is calculated automatically by the server from the space's rates.</span>
      </div>

      {formErr && (
        <div className="callout bad" style={{ marginBottom: 12 }}>
          <Ic name="circle-alert" />
          <span>{formErr}</span>
        </div>
      )}

      <div className="fgrid">
        <div className="fld">
          <label>Space</label>
          <CustomDropdown
            value={spaceSlug}
            options={spaces.map((s) => ({ v: s.slug || s.id, l: s.name }))}
            onChange={setSpaceSlug}
            placeholder="Select space"
          />
          {fieldErrs.space && <span className="emsg">{fieldErrs.space}</span>}
        </div>

        <div className="fld">
          <label>Plan</label>
          <CustomDropdown
            value={plan}
            options={planOptions}
            onChange={(v) => setPlan(v as HubBookingPlan)}
          />
          {fieldErrs.plan && <span className="emsg">{fieldErrs.plan}</span>}
        </div>

        <div className="fld">
          <label>{unitsLabelForPlan(plan)}</label>
          <input
            type="number"
            min={1}
            className="inp"
            value={units}
            onChange={(e) => setUnits(e.target.value)}
          />
          {fieldErrs.units && <span className="emsg">{fieldErrs.units}</span>}
        </div>

        <div className="fld">
          <label>
            Guests{selectedSpace?.capacity ? ` (max ${selectedSpace.capacity})` : ''}
          </label>
          <input
            type="number"
            min={1}
            className="inp"
            value={guests}
            onChange={(e) => setGuests(e.target.value)}
          />
          {fieldErrs.guests && <span className="emsg">{fieldErrs.guests}</span>}
        </div>

        <div className="fld">
          <label>Start date</label>
          <input
            type="date"
            className="inp"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          {fieldErrs.start_date && <span className="emsg">{fieldErrs.start_date}</span>}
        </div>

        <div className="fld">
          <label>Start time</label>
          <input
            type="time"
            className="inp"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
          />
          {fieldErrs.start_time && <span className="emsg">{fieldErrs.start_time}</span>}
        </div>

        <div className="fld">
          <label>Client name</label>
          <input
            className="inp"
            placeholder="e.g. Ngozi Eze"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          {fieldErrs.name && <span className="emsg">{fieldErrs.name}</span>}
        </div>

        <div className="fld">
          <label>Client email</label>
          <input
            type="email"
            className="inp"
            placeholder="ngozi.eze@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {fieldErrs.email && <span className="emsg">{fieldErrs.email}</span>}
        </div>

        <div className="fld">
          <label>Client phone / WhatsApp</label>
          <input
            className="inp"
            placeholder="08031234567"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          {fieldErrs.phone && <span className="emsg">{fieldErrs.phone}</span>}
        </div>

        <div className="fld">
          <label>Initial status</label>
          <CustomDropdown
            value={status}
            options={[
              { v: 'confirmed', l: 'Confirmed' },
              { v: 'requested', l: 'Requested' },
            ]}
            onChange={(v) => setStatus(v as 'confirmed' | 'requested')}
          />
          {fieldErrs.status && <span className="emsg">{fieldErrs.status}</span>}
        </div>

        <div className="fld" style={{ gridColumn: '1 / -1' }}>
          <label>Notes (optional)</label>
          <textarea
            className="inp"
            rows={2}
            placeholder="e.g. Team workshop"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          {fieldErrs.notes && <span className="emsg">{fieldErrs.notes}</span>}
        </div>
      </div>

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
          onClick={handleCreate}
        >
          {createMut.isPending ? 'Creating…' : 'Create booking'}
        </button>
      </div>
    </>
  );
}

/* ===== Mark Paid Modal ===== */

function MarkBookingPaidModal({ booking }: { booking: AdminHubBooking }) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const markPaidMut = useMarkHubBookingPaidMutation();

  const [method, setMethod] = useState<'cash' | 'transfer'>('cash');
  const [formErr, setFormErr] = useState('');

  const handleSubmit = async () => {
    setFormErr('');
    try {
      await markPaidMut.mutateAsync({ id: booking.id, payload: { method } });
      closeOverlays();
      toast(`Booking ${bookingRef(booking)} marked as paid (${method}).`);
    } catch (err) {
      setFormErr(err instanceof ApiError ? err.message : 'Unable to mark booking as paid.');
    }
  };

  return (
    <>
      <dl className="kvl" style={{ marginBottom: 12 }}>
        <div>
          <dt>Booking</dt>
          <dd>
            <b>{bookingRef(booking)}</b> · {bookingClientName(booking)}
          </dd>
        </div>
        <div>
          <dt>Space</dt>
          <dd>{bookingSpaceName(booking)}</dd>
        </div>
        <div>
          <dt>Total</dt>
          <dd>
            <b>{ngn(bookingTotalNgn(booking))}</b>
          </dd>
        </div>
      </dl>

      {formErr && (
        <div className="callout bad" style={{ marginBottom: 12 }}>
          <Ic name="circle-alert" />
          <span>{formErr}</span>
        </div>
      )}

      <div className="fld">
        <label>Payment method</label>
        <CustomDropdown
          value={method}
          options={[
            { v: 'cash', l: 'Cash' },
            { v: 'transfer', l: 'Bank transfer' },
          ]}
          onChange={(v) => setMethod(v as 'cash' | 'transfer')}
        />
      </div>

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          disabled={markPaidMut.isPending}
          onClick={closeOverlays}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          disabled={markPaidMut.isPending}
          onClick={handleSubmit}
        >
          {markPaidMut.isPending ? 'Saving…' : 'Mark as paid'}
        </button>
      </div>
    </>
  );
}

/* ===== Decline / Cancel Booking Modal ===== */

function DeclineBookingModal({ booking }: { booking: AdminHubBooking }) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const declineMut = useDeclineHubBookingMutation();

  const [reason, setReason] = useState('');
  const [fieldErr, setFieldErr] = useState('');
  const [formErr, setFormErr] = useState('');

  const handleDecline = async () => {
    setFieldErr('');
    setFormErr('');
    if (!reason.trim()) {
      setFieldErr('Enter a reason for declining or cancelling this booking.');
      return;
    }
    try {
      await declineMut.mutateAsync({ id: booking.id, payload: { reason: reason.trim() } });
      closeOverlays();
      toast(`Booking ${bookingRef(booking)} cancelled.`);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.errors?.reason?.[0]) setFieldErr(err.errors.reason[0]);
        setFormErr(err.message);
      } else {
        setFormErr('Unable to decline booking.');
      }
    }
  };

  return (
    <>
      <p style={{ marginBottom: 12 }}>
        Decline or cancel booking <b>{bookingRef(booking)}</b> for{' '}
        <b>{bookingClientName(booking)}</b> ({bookingSpaceName(booking)}).
      </p>

      {formErr && (
        <div className="callout bad" style={{ marginBottom: 12 }}>
          <Ic name="circle-alert" />
          <span>{formErr}</span>
        </div>
      )}

      <div className="fld">
        <label>Reason</label>
        <textarea
          className="inp"
          rows={3}
          placeholder="e.g. Space unavailable"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        {fieldErr && <span className="emsg">{fieldErr}</span>}
      </div>

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          disabled={declineMut.isPending}
          onClick={closeOverlays}
        >
          Back
        </button>
        <button
          type="button"
          className="btn btn-brand"
          disabled={declineMut.isPending}
          onClick={handleDecline}
        >
          {declineMut.isPending ? 'Cancelling…' : 'Decline / cancel booking'}
        </button>
      </div>
    </>
  );
}

/* ===== Booking Detail Drawer ===== */

function BookingDetailDrawer({ bookingId }: { bookingId: string }) {
  const { openModal } = useOverlay();
  const { toast } = useToast();

  const detailQ = useHubBookingDetailQuery(bookingId);
  const confirmMut = useConfirmHubBookingMutation();
  const checkInMut = useCheckInHubBookingMutation();
  const completeMut = useCompleteHubBookingMutation();

  if (detailQ.isLoading) {
    return <Loader label="Loading booking details…" />;
  }

  if (detailQ.isError) {
    return (
      <div className="callout bad">
        <Ic name="circle-alert" />
        <span>{(detailQ.error as Error)?.message || 'Unable to load booking details.'}</span>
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

  const b = detailQ.data;
  if (!b) return null;

  const st = bookingStatusKey(b);
  const client = bookingClientName(b);
  const email = bookingClientEmail(b);
  const phone = bookingClientPhone(b);
  const when = bookingWhenText(b);
  const declineReason = b.decline_reason || b.cancel_reason || b.reason || '';

  const runAction = async (fn: () => Promise<unknown>, successMsg: string) => {
    try {
      await fn();
      toast(successMsg);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Action failed.', 'circle-alert');
    }
  };

  return (
    <>
      <div className="dh">
        <Av name={client} size={52} />
        <div>
          <h3>{bookingRef(b)}</h3>
          <small>
            {client}
            {email ? ` · ${email}` : ''}
          </small>
        </div>
        <Pill status={bookingStatusLabel(b)} />
      </div>

      <div className="dsec">
        <h5>Booking details</h5>
        <dl className="kvl">
          <div>
            <dt>Space</dt>
            <dd>
              <b>{bookingSpaceName(b)}</b>
            </dd>
          </div>
          <div>
            <dt>Plan</dt>
            <dd>
              {bookingPlanLabel(b.plan)}
              {b.units ? ` (${b.units} ${b.units === 1 ? 'unit' : 'units'})` : ''}
            </dd>
          </div>
          <div>
            <dt>When</dt>
            <dd>
              {when.date}
              {when.time ? ` · ${when.time}` : ''}
            </dd>
          </div>
          <div>
            <dt>Guests</dt>
            <dd>{b.guests ?? 1}</dd>
          </div>
          <div>
            <dt>Total</dt>
            <dd>
              <b>{ngn(bookingTotalNgn(b))}</b>
            </dd>
          </div>
          {b.payment_method && (
            <div>
              <dt>Payment method</dt>
              <dd>{String(b.payment_method).replace(/_/g, ' ')}</dd>
            </div>
          )}
          {phone && (
            <div>
              <dt>Phone</dt>
              <dd>{phone}</dd>
            </div>
          )}
          {b.notes && (
            <div>
              <dt>Notes</dt>
              <dd>{b.notes}</dd>
            </div>
          )}
          {b.created_at && (
            <div>
              <dt>Created</dt>
              <dd>{fDT(safeDate(b.created_at))}</dd>
            </div>
          )}
          {b.paid_at && (
            <div>
              <dt>Paid at</dt>
              <dd>{fDT(safeDate(b.paid_at))}</dd>
            </div>
          )}
          {b.checked_in_at && (
            <div>
              <dt>Checked in</dt>
              <dd>{fDT(safeDate(b.checked_in_at))}</dd>
            </div>
          )}
          {b.completed_at && (
            <div>
              <dt>Completed</dt>
              <dd>{fDT(safeDate(b.completed_at))}</dd>
            </div>
          )}
          {declineReason && (
            <div>
              <dt>Cancellation reason</dt>
              <dd>{declineReason}</dd>
            </div>
          )}
        </dl>
      </div>

      <div className="dsec">
        <h5>Actions</h5>
        <div className="row">
          {st === 'requested' && (
            <button
              type="button"
              className="btn btn-brand btn-sm"
              disabled={confirmMut.isPending}
              onClick={() =>
                runAction(
                  () => confirmMut.mutateAsync(b.id),
                  `Booking ${bookingRef(b)} confirmed.`,
                )
              }
            >
              {confirmMut.isPending ? 'Confirming…' : 'Confirm'}
            </button>
          )}

          {(st === 'confirmed' || st === 'requested') && (
            <button
              type="button"
              className="btn btn-line btn-sm"
              onClick={() =>
                openModal('Mark booking paid', () => <MarkBookingPaidModal booking={b} />)
              }
            >
              <Ic name="banknote" />
              Mark paid
            </button>
          )}

          {(st === 'confirmed' || st === 'paid') && (
            <button
              type="button"
              className="btn btn-brand btn-sm"
              disabled={checkInMut.isPending}
              onClick={() =>
                runAction(
                  () => checkInMut.mutateAsync(b.id),
                  `${client} checked in.`,
                )
              }
            >
              {checkInMut.isPending ? 'Checking in…' : 'Check in'}
            </button>
          )}

          {st === 'checked_in' && (
            <button
              type="button"
              className="btn btn-brand btn-sm"
              disabled={completeMut.isPending}
              onClick={() =>
                runAction(
                  () => completeMut.mutateAsync(b.id),
                  `Booking ${bookingRef(b)} marked complete.`,
                )
              }
            >
              {completeMut.isPending ? 'Completing…' : 'Complete'}
            </button>
          )}

          {!['completed', 'cancelled', 'declined'].includes(st) && (
            <button
              type="button"
              className="btn btn-line btn-sm"
              onClick={() =>
                openModal('Decline / cancel booking', () => <DeclineBookingModal booking={b} />)
              }
            >
              Decline / cancel
            </button>
          )}
        </div>
      </div>
    </>
  );
}

/* ===== Main Hub Bookings Tab ===== */

const STATUS_CHIPS = [
  { id: 'all', label: 'All' },
  { id: 'requested', label: 'Requested' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'paid', label: 'Paid' },
  { id: 'checked_in', label: 'Checked in' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
] as const;

const PLAN_FILTER_OPTIONS = [
  { v: '', l: 'All plans' },
  { v: 'hourly', l: 'Hourly' },
  { v: 'daily', l: 'Daily' },
  { v: 'monthly', l: 'Monthly' },
  { v: 'annual', l: 'Annual' },
];

const BOOKING_SORT_OPTIONS = [
  { v: '-start_date', l: 'Start date (latest)' },
  { v: 'start_date', l: 'Start date (earliest)' },
  { v: '-created_at', l: 'Newest created' },
  { v: '-total', l: 'Total (high–low)' },
];

export function HubBookingsTab() {
  const { openDrawer, openModal } = useOverlay();
  const { toast } = useToast();

  const [statusFilter, setStatusFilter] = useState('all');
  const [spaceFilter, setSpaceFilter] = useState('');
  const [planFilter, setPlanFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sort, setSort] = useState('-start_date');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [page, setPage] = useState(1);
  const perPage = 15;
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const spacesQ = useHubSpacesListQuery({ per_page: 100 });
  const listQ = useHubBookingsListQuery({
    page,
    per_page: perPage,
    q: debouncedQuery || undefined,
    space_id: spaceFilter || undefined,
    status: statusFilter === 'all' ? undefined : statusFilter,
    plan: planFilter || undefined,
    date_from: dateFrom || undefined,
    date_to: dateTo || undefined,
    sort,
  });

  const confirmMut = useConfirmHubBookingMutation();
  const checkInMut = useCheckInHubBookingMutation();
  const completeMut = useCompleteHubBookingMutation();

  const spaceOptions = useMemo(
    () => [
      { v: '', l: 'All spaces' },
      ...(spacesQ.data?.data || []).map((s) => ({
        v: s.id,
        l: s.name || 'Space',
      })),
    ],
    [spacesQ.data],
  );

  const rows = listQ.data?.data || [];
  const meta = listQ.data?.meta;
  const totalPages = Math.max(1, meta?.last_page ?? 1);
  const totalRows = meta?.total ?? rows.length;
  const currentPage = meta?.current_page ?? page;

  const runRowAction = async (id: string, fn: () => Promise<unknown>, okMsg: string) => {
    setBusyId(id);
    try {
      await fn();
      toast(okMsg);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Action failed.', 'circle-alert');
    } finally {
      setBusyId(null);
    }
  };

  return (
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
          placeholder="Search client, email, reference"
        />
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <div style={{ minWidth: 160 }}>
            <CustomDropdown
              value={spaceFilter}
              options={spaceOptions}
              onChange={(v) => {
                setSpaceFilter(v);
                setPage(1);
              }}
              placeholder="All spaces"
            />
          </div>
          <div style={{ minWidth: 130 }}>
            <CustomDropdown
              value={planFilter}
              options={PLAN_FILTER_OPTIONS}
              onChange={(v) => {
                setPlanFilter(v);
                setPage(1);
              }}
              placeholder="All plans"
            />
          </div>
          <input
            type="date"
            className="inp"
            aria-label="Date from"
            title="Date from"
            style={{ width: 136, height: 34, padding: '4px 8px', fontSize: 12.5 }}
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
          />
          <input
            type="date"
            className="inp"
            aria-label="Date to"
            title="Date to"
            style={{ width: 136, height: 34, padding: '4px 8px', fontSize: 12.5 }}
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
          />
          <div style={{ minWidth: 155 }}>
            <CustomDropdown
              value={sort}
              options={BOOKING_SORT_OPTIONS}
              onChange={(v) => {
                setSort(v);
                setPage(1);
              }}
            />
          </div>
          <button
            type="button"
            className="btn btn-brand btn-sm"
            onClick={() => openModal('New booking', () => <CreateBookingModal />)}
          >
            <Ic name="plus" />
            New booking
          </button>
        </div>
      </div>

      <Card>
        {listQ.isLoading ? (
          <Loader label="Loading hub bookings…" />
        ) : listQ.isError ? (
          <div className="callout bad">
            <Ic name="circle-alert" />
            <span>{(listQ.error as Error)?.message || 'Unable to load hub bookings.'}</span>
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
            <Ic name="calendar-days" />
            <p>No bookings match the current filters.</p>
          </div>
        ) : (
          <>
            <DataTable
              rows={rows}
              rowKey={(b) => b.id}
              onRowClick={(b) =>
                openDrawer(bookingRef(b), () => <BookingDetailDrawer bookingId={b.id} />)
              }
              cols={[
                {
                  header: 'Booking',
                  render: (b) => {
                    const email = bookingClientEmail(b);
                    const phone = bookingClientPhone(b);
                    return (
                      <>
                        <b>{bookingRef(b)}</b>
                        <small className="sub">{bookingClientName(b)}</small>
                        {(email || phone) && (
                          <small className="sub">
                            {email}
                            {email && phone ? ' · ' : ''}
                            {phone}
                          </small>
                        )}
                      </>
                    );
                  },
                },
                { header: 'Space', className: 'nowrap', render: (b) => bookingSpaceName(b) },
                {
                  header: 'When',
                  className: 'col-when',
                  render: (b) => {
                    const w = bookingWhenText(b);
                    return (
                      <>
                        <div className="nowrap">{w.date}</div>
                        {w.time && <small className="sub nowrap">{w.time}</small>}
                      </>
                    );
                  },
                },
                {
                  header: 'Plan',
                  className: 'nowrap',
                  render: (b) => bookingPlanLabel(b.plan),
                },
                { header: 'Guests', className: 'c nowrap', render: (b) => b.guests ?? 1 },
                {
                  header: 'Total',
                  className: 'nowrap',
                  render: (b) => <b>{ngn(bookingTotalNgn(b))}</b>,
                },
                {
                  header: 'Status',
                  className: 'nowrap',
                  render: (b) => <Pill status={bookingStatusLabel(b)} />,
                },
                {
                  header: '',
                  className: 'ra',
                  render: (b) => {
                    const st = bookingStatusKey(b);
                    const busy = busyId === b.id;
                    return (
                      <div
                        className="row"
                        style={{ justifyContent: 'flex-end' }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        {st === 'requested' && (
                          <>
                            <button
                              type="button"
                              className="btn btn-brand btn-sm"
                              disabled={busy}
                              onClick={() =>
                                runRowAction(
                                  b.id,
                                  () => confirmMut.mutateAsync(b.id),
                                  `Booking ${bookingRef(b)} confirmed.`,
                                )
                              }
                            >
                              {busy ? '…' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-line btn-sm"
                              disabled={busy}
                              onClick={() =>
                                openModal('Decline / cancel booking', () => (
                                  <DeclineBookingModal booking={b} />
                                ))
                              }
                            >
                              Decline
                            </button>
                          </>
                        )}
                        {st === 'confirmed' && (
                          <button
                            type="button"
                            className="btn btn-line btn-sm"
                            disabled={busy}
                            onClick={() =>
                              openModal('Mark booking paid', () => (
                                <MarkBookingPaidModal booking={b} />
                              ))
                            }
                          >
                            Mark paid
                          </button>
                        )}
                        {(st === 'confirmed' || st === 'paid') && (
                          <button
                            type="button"
                            className="btn btn-line btn-sm"
                            disabled={busy}
                            onClick={() =>
                              runRowAction(
                                b.id,
                                () => checkInMut.mutateAsync(b.id),
                                `${bookingClientName(b)} checked in.`,
                              )
                            }
                          >
                            {busy ? '…' : 'Check in'}
                          </button>
                        )}
                        {st === 'checked_in' && (
                          <button
                            type="button"
                            className="btn btn-line btn-sm"
                            disabled={busy}
                            onClick={() =>
                              runRowAction(
                                b.id,
                                () => completeMut.mutateAsync(b.id),
                                `Booking ${bookingRef(b)} completed.`,
                              )
                            }
                          >
                            {busy ? '…' : 'Complete'}
                          </button>
                        )}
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
