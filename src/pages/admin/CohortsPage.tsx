import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useOverlay } from '@/app/providers/OverlayContext';
import { useToast } from '@/app/providers/ToastContext';
import { ApiError } from '@/core/api';
import type {
  CohortFacilitatorBrief,
  CohortItem,
  CohortMemberItem,
  CohortMode,
  CohortStatus,
  CreateCohortPayload,
  FacilitatorRole,
  UpdateCohortPayload,
  WeekdayCode,
} from '@/core/api/cohorts.types';
import {
  useAssignFacilitatorMutation,
  useCloseCohortMutation,
  useCohortDetailQuery,
  useCohortMembersQuery,
  useCohortsListQuery,
  useCompleteCohortMutation,
  useCreateCohortMutation,
  useDeleteCohortMutation,
  useFacilitatorOptionsQuery,
  useMoveCohortMemberMutation,
  useOpenCohortMutation,
  useProgrammeOptionsQuery,
  useStartCohortMutation,
  useUnassignFacilitatorMutation,
  useUpdateCohortMutation,
} from '@/hooks/queries';
import { Ic } from '@/shared/components/Icon';
import { Av } from '@/shared/components/ui/Avatar';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { DataTable, Pagination, SearchBox } from '@/shared/components/ui/DataTable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { KpiCard } from '@/shared/components/ui/KpiCard';
import { Loader } from '@/shared/components/ui/Loader';
import { Bar, Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ChipsBar, TabsBar } from '@/shared/components/ui/TabsBar';
import { ago, fD, fDY, ngn } from '@/shared/utils/format';
import { CohortScheduleTab } from './CohortScheduleTab';
import { safeDate } from './generalHelpers';

/* ===== Normalization & Formatting Helpers ===== */

const WEEKDAYS: { code: WeekdayCode; label: string }[] = [
  { code: 'mon', label: 'Mon' },
  { code: 'tue', label: 'Tue' },
  { code: 'wed', label: 'Wed' },
  { code: 'thu', label: 'Thu' },
  { code: 'fri', label: 'Fri' },
  { code: 'sat', label: 'Sat' },
  { code: 'sun', label: 'Sun' },
];

const MODE_LABELS: Record<string, string> = {
  in_person: 'In person',
  hybrid: 'Hybrid',
  online_live: 'Online live',
};

const STATUS_LABELS: Record<CohortStatus, string> = {
  draft: 'Draft',
  open: 'Open',
  running: 'Running',
  completed: 'Completed',
};

function normalizeStatus(status?: string): CohortStatus {
  const s = (status || 'draft').toLowerCase().trim();
  if (s === 'open') return 'open';
  if (s === 'running' || s === 'active' || s === 'in_progress') return 'running';
  if (s === 'completed' || s === 'finished') return 'completed';
  return 'draft';
}

function displayStatus(status?: string): string {
  return STATUS_LABELS[normalizeStatus(status)] || status || 'Draft';
}

function rawModeOf(c: CohortItem): string {
  return String(c.mode || c.delivery_mode || '').trim();
}

function normalizeMode(mode?: string | null): CohortMode {
  const m = (mode || 'in_person').toLowerCase().replace(/[\s-]+/g, '_');
  if (m === 'hybrid') return 'hybrid';
  if (m === 'online_live' || m === 'online') return 'online_live';
  return 'in_person';
}

function displayMode(mode?: string | null): string {
  if (!mode || !mode.trim()) return '—';
  const key = mode.toLowerCase().replace(/[\s-]+/g, '_');
  if (MODE_LABELS[key]) return MODE_LABELS[key];
  return mode
    .replace(/[_-]+/g, ' ')
    .replace(/^\w/, (ch) => ch.toUpperCase());
}

function leadFacilitatorIdOf(c?: CohortItem): string {
  if (!c || !Array.isArray(c.facilitators) || !c.facilitators.length) return '';
  const lead =
    c.facilitators.find(
      (f) => (f.role || f.pivot?.role || '').toLowerCase() === 'lead',
    ) || c.facilitators[0];
  return lead?.user_id || lead?.id || '';
}

function programmeNameOf(c: CohortItem): string {
  if (typeof c.programme === 'string' && c.programme.trim()) return c.programme;
  if (c.programme && typeof c.programme === 'object') {
    return c.programme.name || c.programme.title || 'Programme';
  }
  return c.programme_name || 'Programme';
}

function programmeIdOf(c: CohortItem): string {
  if (c.programme_id) return c.programme_id;
  if (c.programme && typeof c.programme === 'object' && c.programme.id) return c.programme.id;
  return '';
}

function capacityOf(c: CohortItem): number {
  const cap = c.capacity ?? c.seats_total ?? 0;
  return typeof cap === 'number' && !Number.isNaN(cap) ? cap : 0;
}

function seatsTakenOf(c: CohortItem): number {
  const taken = c.seats_taken ?? c.enrolled_count ?? c.members_count;
  if (typeof taken === 'number' && !Number.isNaN(taken)) return taken;
  const cap = capacityOf(c);
  if (typeof c.seats_left === 'number' && cap > 0) {
    return Math.max(0, cap - c.seats_left);
  }
  return 0;
}

function seatsLeftOf(c: CohortItem): number {
  if (typeof c.seats_left === 'number' && !Number.isNaN(c.seats_left)) {
    return Math.max(0, c.seats_left);
  }
  return Math.max(0, capacityOf(c) - seatsTakenOf(c));
}

function feeNumberOf(c: CohortItem): number | null {
  if (c.fee === null || c.fee === undefined || c.fee === '') return null;
  const num = Number(c.fee);
  return Number.isNaN(num) ? null : num;
}

function toDateInputValue(val?: string | null): string {
  if (!val) return '';
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(val);
  if (match) return match[1];
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

function formatDateRange(start?: string | null, end?: string | null, withYear = false): string {
  const fmt = withYear ? fDY : fD;
  const s = start ? new Date(start) : null;
  const e = end ? new Date(end) : null;
  const sValid = s && !Number.isNaN(s.getTime());
  const eValid = e && !Number.isNaN(e.getTime());
  if (sValid && eValid) return `${fmt(s)} to ${fmt(e)}`;
  if (sValid) return `Starts ${fmt(s)}`;
  if (eValid) return `Ends ${fmt(e)}`;
  return 'Dates not set';
}

function normalizeWeekdays(days?: string[] | null): WeekdayCode[] {
  if (!Array.isArray(days)) return [];
  const valid = new Set<string>(WEEKDAYS.map((w) => w.code));
  return days
    .map((d) => String(d).toLowerCase().slice(0, 3))
    .filter((d): d is WeekdayCode => valid.has(d));
}

function formatWeekdays(days?: string[] | null): string {
  const normalized = normalizeWeekdays(days);
  if (!normalized.length) return 'Days not set';
  return normalized
    .map((code) => WEEKDAYS.find((w) => w.code === code)?.label || code)
    .join(', ');
}

function formatTimeInput(val?: string | null): string {
  if (!val) return '';
  const match = /^(\d{2}:\d{2})/.exec(val.trim());
  return match ? match[1] : val.trim();
}

function formatDuration(minutes?: number | null): string {
  if (!minutes || minutes <= 0) return '';
  if (minutes % 60 === 0) {
    const hrs = minutes / 60;
    return `${hrs} ${hrs === 1 ? 'hour' : 'hours'}`;
  }
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins} mins`;
}

const FACILITATOR_ROLE_LABELS: Record<string, string> = {
  lead: 'Lead',
  co_facilitator: 'Co-facilitator',
  assistant: 'Assistant',
  mentor: 'Mentor',
};

function displayFacilitatorRole(f: CohortFacilitatorBrief): string {
  const raw = (f.role || f.pivot?.role || 'lead').toLowerCase().replace(/[\s-]+/g, '_');
  return FACILITATOR_ROLE_LABELS[raw] || f.role || f.pivot?.role || 'Facilitator';
}

function facilitatorUserIdOf(f: CohortFacilitatorBrief): string {
  return f.user_id || f.id;
}

function memberEnrolmentIdOf(m: CohortMemberItem): string {
  return m.enrolment_id || m.id;
}

function memberNameOf(m: CohortMemberItem): string {
  return m.student?.name || m.user?.name || m.name || 'Student';
}

function memberEmailOf(m: CohortMemberItem): string {
  return m.student?.email || m.user?.email || m.email || '';
}

function memberStatusLabel(status?: string): string {
  const s = (status || 'active').toLowerCase().replace(/[\s-]+/g, '_');
  if (s === 'active') return 'Active';
  if (s === 'completed') return 'Completed';
  if (s === 'withdrawn') return 'Withdrawn';
  if (s === 'pending') return 'Pending';
  return status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Active';
}

function memberProgressOf(m: CohortMemberItem): number | null {
  const val = m.progress ?? m.progress_pct;
  return typeof val === 'number' && !Number.isNaN(val) ? Math.round(val) : null;
}

function memberAttendanceOf(m: CohortMemberItem): number | null {
  const val = m.attendance_pct ?? m.attendance;
  return typeof val === 'number' && !Number.isNaN(val) ? Math.round(val) : null;
}

function facilitatorNamesOf(c: CohortItem): string {
  if (!Array.isArray(c.facilitators) || !c.facilitators.length) return '';
  return c.facilitators
    .map((f) => f.name)
    .filter(Boolean)
    .join(', ');
}

/* ===== Modals ===== */

export function CohortFormModal({
  cohort,
  defaultProg,
  defaultProgName,
}: {
  cohort?: CohortItem;
  defaultProg?: string;
  defaultProgName?: string;
}) {
  const isEdit = Boolean(cohort);
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const progsQ = useProgrammeOptionsQuery(true);
  const facsQ = useFacilitatorOptionsQuery(!isEdit);
  const createMut = useCreateCohortMutation();
  const updateMut = useUpdateCohortMutation();

  const initialValues = useMemo(
    () => ({
      name: cohort?.name || '',
      programme_id: cohort ? programmeIdOf(cohort) : defaultProg || '',
      mode: cohort ? normalizeMode(rawModeOf(cohort)) : ('in_person' as CohortMode),
      capacity: cohort ? String(capacityOf(cohort) || '') : '25',
      start_date: cohort ? toDateInputValue(cohort.start_date) : '',
      end_date: cohort ? toDateInputValue(cohort.end_date) : '',
      fee:
        cohort && feeNumberOf(cohort) !== null
          ? String(feeNumberOf(cohort))
          : '150000',
      venue: cohort?.venue || '',
      whatsapp_link: cohort?.whatsapp_link || '',
      weekly_days: cohort
        ? normalizeWeekdays(cohort.weekly_days)
        : (['mon', 'wed', 'fri'] as WeekdayCode[]),
      start_time: cohort ? formatTimeInput(cohort.start_time) : '10:00',
      session_minutes:
        cohort?.session_minutes !== undefined && cohort?.session_minutes !== null
          ? String(cohort.session_minutes)
          : '120',
      facilitator_id: leadFacilitatorIdOf(cohort),
    }),
    [cohort, defaultProg],
  );

  const [name, setName] = useState(initialValues.name);
  const [programmeId, setProgrammeId] = useState(initialValues.programme_id);
  const [mode, setMode] = useState<CohortMode>(initialValues.mode);
  const [capacity, setCapacity] = useState(initialValues.capacity);
  const [startDate, setStartDate] = useState(initialValues.start_date);
  const [endDate, setEndDate] = useState(initialValues.end_date);
  const [fee, setFee] = useState(initialValues.fee);
  const [venue, setVenue] = useState(initialValues.venue);
  const [whatsappLink, setWhatsappLink] = useState(initialValues.whatsapp_link);
  const [weeklyDays, setWeeklyDays] = useState<WeekdayCode[]>(initialValues.weekly_days);
  const [startTime, setStartTime] = useState(initialValues.start_time);
  const [sessionMinutes, setSessionMinutes] = useState(initialValues.session_minutes);
  const [facilitatorId, setFacilitatorId] = useState(initialValues.facilitator_id);

  const [errMsg, setErrMsg] = useState('');
  const [fieldErrs, setFieldErrs] = useState<Record<string, string[]>>({});

  const isBusy = createMut.isPending || updateMut.isPending;

  const facilitatorOptions = useMemo(() => {
    const items = facsQ.data?.data || [];
    const opts = [
      { v: '', l: 'Assign later', r: undefined as string | undefined },
      ...items.map((f) => ({
        v: f.user_id || f.id,
        l: f.name,
        r: f.email || undefined,
      })),
    ];
    if (
      cohort &&
      facilitatorId &&
      !opts.some((o) => o.v === facilitatorId)
    ) {
      const existing = cohort.facilitators?.find(
        (f) => (f.user_id || f.id) === facilitatorId,
      );
      if (existing) {
        opts.push({
          v: facilitatorId,
          l: existing.name || 'Assigned facilitator',
          r: existing.email || undefined,
        });
      }
    }
    return opts;
  }, [facsQ.data, cohort, facilitatorId]);

  const progOptions = useMemo(() => {
    const items = progsQ.data?.data || [];
    const opts = items.map((p) => ({
      v: p.id,
      l: p.name || p.title || 'Programme',
      r: p.status ? p.status.charAt(0).toUpperCase() + p.status.slice(1) : undefined,
    }));
    if (
      cohort &&
      programmeId &&
      !opts.some((o) => o.v === programmeId)
    ) {
      opts.unshift({
        v: programmeId,
        l: programmeNameOf(cohort),
        r: undefined,
      });
    } else if (
      defaultProg &&
      defaultProgName &&
      !opts.some((o) => o.v === defaultProg)
    ) {
      opts.unshift({
        v: defaultProg,
        l: defaultProgName,
        r: 'Draft',
      });
    }
    return opts;
  }, [progsQ.data, cohort, programmeId, defaultProg, defaultProgName]);

  const toggleDay = (code: WeekdayCode) => {
    setWeeklyDays((prev) =>
      prev.includes(code)
        ? prev.filter((d) => d !== code)
        : WEEKDAYS.map((w) => w.code).filter((c) => c === code || prev.includes(c)),
    );
  };

  const handleSubmit = async () => {
    setErrMsg('');
    setFieldErrs({});

    const nextErrs: Record<string, string[]> = {};
    if (!name.trim()) nextErrs.name = ['Enter a cohort name.'];
    if (!programmeId) nextErrs.programme_id = ['Choose a programme.'];
    if (!startDate) nextErrs.start_date = ['Choose a start date.'];
    if (!endDate) nextErrs.end_date = ['Choose an end date.'];
    if (startDate && endDate && endDate < startDate) {
      nextErrs.end_date = ['End date must be on or after the start date.'];
    }

    const capNum = Number(capacity);
    if (!capacity.trim() || Number.isNaN(capNum) || !Number.isInteger(capNum) || capNum < 1) {
      nextErrs.capacity = ['Enter a whole number of at least 1 seat.'];
    }

    const feeNum = Number(fee);
    if (!fee.trim() || Number.isNaN(feeNum) || feeNum < 0) {
      nextErrs.fee = ['Enter a valid course fee in NGN.'];
    }

    if (sessionMinutes.trim()) {
      const minsNum = Number(sessionMinutes);
      if (Number.isNaN(minsNum) || !Number.isInteger(minsNum) || minsNum < 15 || minsNum > 720) {
        nextErrs.session_minutes = ['Enter session duration between 15 and 720 minutes.'];
      }
    }

    if (whatsappLink.trim() && !/^https?:\/\/.+/i.test(whatsappLink.trim())) {
      nextErrs.whatsapp_link = ['Enter a valid URL starting with http:// or https://.'];
    }

    if (Object.keys(nextErrs).length) {
      setFieldErrs(nextErrs);
      return;
    }

    const formattedFee = feeNum.toFixed(2);
    const trimmedVenue = venue.trim();
    const trimmedWa = whatsappLink.trim();
    const trimmedTime = startTime.trim();
    const minsVal = sessionMinutes.trim() ? Number(sessionMinutes) : null;

    try {
      if (isEdit && cohort) {
        const diff: UpdateCohortPayload = {};
        if (name.trim() !== initialValues.name) diff.name = name.trim();
        if (programmeId !== initialValues.programme_id) diff.programme_id = programmeId;
        if (mode !== initialValues.mode) diff.mode = mode;
        // Only send capacity when actually modified (changing capacity requires cohorts.manage-seats)
        if (String(capNum) !== initialValues.capacity) diff.capacity = capNum;
        if (startDate !== initialValues.start_date) diff.start_date = startDate;
        if (endDate !== initialValues.end_date) diff.end_date = endDate;
        if (formattedFee !== Number(initialValues.fee || 0).toFixed(2)) diff.fee = formattedFee;
        if (trimmedVenue !== initialValues.venue) diff.venue = trimmedVenue || null;
        if (trimmedWa !== initialValues.whatsapp_link) diff.whatsapp_link = trimmedWa || null;
        if (weeklyDays.join(',') !== initialValues.weekly_days.join(',')) {
          diff.weekly_days = weeklyDays;
        }
        if (trimmedTime !== initialValues.start_time) diff.start_time = trimmedTime || null;
        if (String(minsVal ?? '') !== initialValues.session_minutes) {
          diff.session_minutes = minsVal;
        }

        if (Object.keys(diff).length === 0) {
          closeOverlays();
          toast('No changes to save');
          return;
        }

        await updateMut.mutateAsync({ id: cohort.id, payload: diff });
        closeOverlays();
        toast(`${name.trim()} updated`);
      } else {
        const payload: CreateCohortPayload = {
          programme_id: programmeId,
          name: name.trim(),
          mode,
          capacity: capNum,
          start_date: startDate,
          end_date: endDate,
          fee: formattedFee,
          venue: trimmedVenue || undefined,
          whatsapp_link: trimmedWa || undefined,
          weekly_days: weeklyDays.length ? weeklyDays : undefined,
          start_time: trimmedTime || undefined,
          session_minutes: minsVal ?? undefined,
          lead_facilitator_id: facilitatorId || undefined,
        };
        await createMut.mutateAsync(payload);
        closeOverlays();
        toast(`${payload.name} created as draft`);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setErrMsg(err.message);
        setFieldErrs(err.errors);
      } else {
        setErrMsg(
          isEdit
            ? 'Unable to update cohort. Please try again.'
            : 'Unable to create cohort. Please try again.',
        );
      }
    }
  };

  return (
    <>
      {errMsg && (
        <div className="callout bad" style={{ marginBottom: 14 }}>
          <Ic name="circle-alert" />
          <span>{errMsg}</span>
        </div>
      )}

      {progsQ.isError && (
        <div className="callout warn" style={{ marginBottom: 14 }}>
          <Ic name="circle-alert" />
          <span>Unable to load programmes list.</span>
          <button
            type="button"
            className="btn btn-line btn-sm"
            style={{ marginLeft: 'auto' }}
            onClick={() => progsQ.refetch()}
          >
            Retry
          </button>
        </div>
      )}

      <div className="fgrid">
        <div className="fld">
          <label htmlFor="coh-name">Cohort name</label>
          <input
            id="coh-name"
            className="inp"
            placeholder="e.g. Cloud Engineering - March 2027"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={isBusy}
          />
          {fieldErrs.name?.[0] && <span className="emsg">{fieldErrs.name[0]}</span>}
        </div>

        <div className="fld">
          <label>Programme</label>
          <CustomDropdown
            value={programmeId}
            options={progOptions}
            onChange={setProgrammeId}
            placeholder={progsQ.isLoading ? 'Loading programmes…' : 'Choose a programme'}
          />
          {fieldErrs.programme_id?.[0] && (
            <span className="emsg">{fieldErrs.programme_id[0]}</span>
          )}
        </div>

        <div className="fld">
          <label>Delivery mode</label>
          <CustomDropdown
            value={mode}
            options={[
              { v: 'in_person', l: 'In person' },
              { v: 'hybrid', l: 'Hybrid' },
              { v: 'online_live', l: 'Online live' },
            ]}
            onChange={(v) => setMode(v as CohortMode)}
          />
          {fieldErrs.mode?.[0] && <span className="emsg">{fieldErrs.mode[0]}</span>}
        </div>

        <div className="fld">
          <label htmlFor="coh-cap">Capacity (seats)</label>
          <input
            id="coh-cap"
            type="number"
            min="1"
            step="1"
            className="inp"
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
            disabled={isBusy}
          />
          {isEdit && (
            <span className="hint">Changing capacity requires seat-management permission.</span>
          )}
          {fieldErrs.capacity?.[0] && <span className="emsg">{fieldErrs.capacity[0]}</span>}
        </div>

        <div className="fld">
          <label htmlFor="coh-start">Start date</label>
          <input
            id="coh-start"
            type="date"
            className="inp"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            disabled={isBusy}
          />
          {fieldErrs.start_date?.[0] && <span className="emsg">{fieldErrs.start_date[0]}</span>}
        </div>

        <div className="fld">
          <label htmlFor="coh-end">End date</label>
          <input
            id="coh-end"
            type="date"
            className="inp"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            disabled={isBusy}
          />
          {fieldErrs.end_date?.[0] && <span className="emsg">{fieldErrs.end_date[0]}</span>}
        </div>

        <div className="fld">
          <label htmlFor="coh-fee">Course fee (NGN)</label>
          <input
            id="coh-fee"
            type="number"
            min="0"
            step="0.01"
            className="inp"
            placeholder="150000"
            value={fee}
            onChange={(e) => setFee(e.target.value)}
            disabled={isBusy}
          />
          {fieldErrs.fee?.[0] && <span className="emsg">{fieldErrs.fee[0]}</span>}
        </div>

        <div className="fld">
          <label htmlFor="coh-venue">Venue</label>
          <input
            id="coh-venue"
            className="inp"
            placeholder="e.g. TFN Hub training room"
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            disabled={isBusy}
          />
          {fieldErrs.venue?.[0] && <span className="emsg">{fieldErrs.venue[0]}</span>}
        </div>

        {!isEdit && (
          <div className="fld">
            <label>Lead facilitator (optional)</label>
            <CustomDropdown
              value={facilitatorId}
              options={facilitatorOptions}
              onChange={setFacilitatorId}
              placeholder={facsQ.isLoading ? 'Loading facilitators…' : 'Assign later'}
            />
            {(fieldErrs.lead_facilitator_id?.[0] || fieldErrs.user_id?.[0]) && (
              <span className="emsg">
                {fieldErrs.lead_facilitator_id?.[0] || fieldErrs.user_id?.[0]}
              </span>
            )}
          </div>
        )}

        <div className="fld">
          <label htmlFor="coh-time">Session start time</label>
          <input
            id="coh-time"
            type="time"
            className="inp"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            disabled={isBusy}
          />
          {fieldErrs.start_time?.[0] && <span className="emsg">{fieldErrs.start_time[0]}</span>}
        </div>

        <div className="fld">
          <label htmlFor="coh-mins">Session duration (minutes)</label>
          <input
            id="coh-mins"
            type="number"
            min="15"
            max="720"
            step="15"
            className="inp"
            placeholder="120"
            value={sessionMinutes}
            onChange={(e) => setSessionMinutes(e.target.value)}
            disabled={isBusy}
          />
          {fieldErrs.session_minutes?.[0] && (
            <span className="emsg">{fieldErrs.session_minutes[0]}</span>
          )}
        </div>
      </div>

      <div className="fld" style={{ marginTop: 12 }}>
        <label>Weekly class days</label>
        <div className="chips" style={{ marginBottom: 0 }}>
          {WEEKDAYS.map((d) => {
            const active = weeklyDays.includes(d.code);
            return (
              <button
                key={d.code}
                type="button"
                className={`chip ${active ? 'on' : ''}`}
                disabled={isBusy}
                onClick={() => toggleDay(d.code)}
              >
                {d.label}
              </button>
            );
          })}
        </div>
        {fieldErrs.weekly_days?.[0] && <span className="emsg">{fieldErrs.weekly_days[0]}</span>}
      </div>

      <div className="fld">
        <label htmlFor="coh-wa">WhatsApp group link (optional)</label>
        <input
          id="coh-wa"
          type="url"
          className="inp"
          placeholder="https://chat.whatsapp.com/..."
          value={whatsappLink}
          onChange={(e) => setWhatsappLink(e.target.value)}
          disabled={isBusy}
        />
        {fieldErrs.whatsapp_link?.[0] && (
          <span className="emsg">{fieldErrs.whatsapp_link[0]}</span>
        )}
      </div>

      {!isEdit && (
        <div className="callout">
          <Ic name="info" />
          <span>
            New cohorts are saved as <b>Draft</b>. Open enrolment when you are ready for
            applicants to enrol.
          </span>
        </div>
      )}

      <div className="mf">
        <button type="button" className="btn btn-line" onClick={closeOverlays} disabled={isBusy}>
          Cancel
        </button>
        <button type="button" className="btn btn-brand" onClick={handleSubmit} disabled={isBusy}>
          {isBusy
            ? isEdit
              ? 'Saving…'
              : 'Creating…'
            : isEdit
            ? 'Save changes'
            : 'Create cohort'}
        </button>
      </div>
    </>
  );
}

export function NewCohortModal({ defaultProg }: { defaultProg?: string }) {
  return <CohortFormModal defaultProg={defaultProg} />;
}

function EditCohortModal({ cohortId }: { cohortId: string }) {
  const detailQ = useCohortDetailQuery(cohortId);

  if (detailQ.isLoading) {
    return <Loader label="Loading cohort details…" />;
  }

  if (detailQ.isError || !detailQ.data) {
    return (
      <div className="callout bad">
        <Ic name="circle-alert" />
        <span>{(detailQ.error as Error)?.message || 'Unable to load cohort details.'}</span>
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

  return <CohortFormModal cohort={detailQ.data} />;
}

function ConfirmCohortActionModal({
  cohort,
  action,
  onSuccess,
}: {
  cohort: CohortItem;
  action: 'start' | 'complete' | 'delete';
  onSuccess?: () => void;
}) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const startMut = useStartCohortMutation();
  const completeMut = useCompleteCohortMutation();
  const deleteMut = useDeleteCohortMutation();

  const [errMsg, setErrMsg] = useState('');

  const isBusy = startMut.isPending || completeMut.isPending || deleteMut.isPending;

  const meta = {
    start: {
      desc: `Starting "${cohort.name}" moves it from Open to Running. Enrolled learners can begin attending scheduled sessions.`,
      confirmLabel: 'Start cohort',
      pendingLabel: 'Starting…',
      successMsg: `${cohort.name} is now running`,
      tone: 'warn' as const,
    },
    complete: {
      desc: `Marking "${cohort.name}" as Completed closes out the active cohort run. This cannot be undone.`,
      confirmLabel: 'Complete cohort',
      pendingLabel: 'Completing…',
      successMsg: `${cohort.name} marked as completed`,
      tone: 'warn' as const,
    },
    delete: {
      desc: `Deleting "${cohort.name}" permanently removes this cohort. Cohorts with enrolled learners cannot be deleted.`,
      confirmLabel: 'Delete cohort',
      pendingLabel: 'Deleting…',
      successMsg: `${cohort.name} deleted`,
      tone: 'bad' as const,
    },
  }[action];

  const handleConfirm = async () => {
    setErrMsg('');
    try {
      if (action === 'start') {
        await startMut.mutateAsync(cohort.id);
      } else if (action === 'complete') {
        await completeMut.mutateAsync(cohort.id);
      } else {
        await deleteMut.mutateAsync(cohort.id);
      }
      closeOverlays();
      toast(meta.successMsg);
      onSuccess?.();
    } catch (err) {
      setErrMsg(
        err instanceof ApiError ? err.message : 'Unable to complete this action right now.',
      );
    }
  };

  return (
    <>
      {errMsg && (
        <div className="callout bad" style={{ marginBottom: 14 }}>
          <Ic name="circle-alert" />
          <span>{errMsg}</span>
        </div>
      )}

      <div className={`callout ${meta.tone}`}>
        <Ic name="circle-alert" />
        <span>{meta.desc}</span>
      </div>

      <div className="mf">
        <button type="button" className="btn btn-line" onClick={closeOverlays} disabled={isBusy}>
          Cancel
        </button>
        <button type="button" className="btn btn-brand" onClick={handleConfirm} disabled={isBusy}>
          {isBusy ? meta.pendingLabel : meta.confirmLabel}
        </button>
      </div>
    </>
  );
}

/* ===== Facilitators & Members Modals & Tabs ===== */

function AssignFacilitatorModal({ cohort }: { cohort: CohortItem }) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const facsQ = useFacilitatorOptionsQuery(true);
  const assignMut = useAssignFacilitatorMutation();

  const existingIds = useMemo(
    () => new Set((cohort.facilitators || []).map((f) => facilitatorUserIdOf(f))),
    [cohort.facilitators],
  );

  const allActiveFacs = useMemo(() => facsQ.data?.data || [], [facsQ.data]);

  const availableFacs = useMemo(
    () => allActiveFacs.filter((f) => !existingIds.has(f.user_id || f.id)),
    [allActiveFacs, existingIds],
  );

  const [userId, setUserId] = useState('');
  const [role, setRole] = useState<FacilitatorRole>(
    (cohort.facilitators || []).length === 0 ? 'lead' : 'co_facilitator',
  );
  const [errMsg, setErrMsg] = useState('');
  const [fieldErrs, setFieldErrs] = useState<Record<string, string[]>>({});

  const handleAssign = async () => {
    setErrMsg('');
    setFieldErrs({});
    if (!userId) {
      setFieldErrs({ user_id: ['Choose a facilitator to assign.'] });
      return;
    }

    try {
      await assignMut.mutateAsync({
        cohortId: cohort.id,
        payload: { user_id: userId, role },
      });
      const chosen = availableFacs.find((f) => (f.user_id || f.id) === userId);
      closeOverlays();
      toast(chosen ? `${chosen.name} assigned to ${cohort.name}` : 'Facilitator assigned');
    } catch (err) {
      if (err instanceof ApiError) {
        setErrMsg(err.message);
        setFieldErrs(err.errors);
      } else {
        setErrMsg('Unable to assign facilitator right now.');
      }
    }
  };

  return (
    <>
      {errMsg && (
        <div className="callout bad" style={{ marginBottom: 14 }}>
          <Ic name="circle-alert" />
          <span>{errMsg}</span>
        </div>
      )}

      {facsQ.isError && (
        <div className="callout warn" style={{ marginBottom: 14 }}>
          <Ic name="circle-alert" />
          <span>Unable to load facilitators list.</span>
          <button
            type="button"
            className="btn btn-line btn-sm"
            style={{ marginLeft: 'auto' }}
            onClick={() => facsQ.refetch()}
          >
            Retry
          </button>
        </div>
      )}

      {facsQ.isLoading ? (
        <Loader label="Loading facilitators…" />
      ) : allActiveFacs.length === 0 ? (
        <div className="callout">
          <Ic name="info" />
          <span>
            No active facilitators found. Add or activate a facilitator under People before
            assigning one to this cohort.
          </span>
        </div>
      ) : availableFacs.length === 0 ? (
        <div className="callout">
          <Ic name="info" />
          <span>All active facilitators are already assigned to this cohort.</span>
        </div>
      ) : (
        <>
          <div className="fld">
            <label>Facilitator</label>
            <CustomDropdown
              value={userId}
              options={availableFacs.map((f) => ({
                v: f.user_id || f.id,
                l: f.name,
                r: f.email || undefined,
              }))}
              onChange={setUserId}
              placeholder="Choose one"
            />
            {(fieldErrs.lead_facilitator_id?.[0] || fieldErrs.user_id?.[0]) && (
              <span className="emsg">
                {fieldErrs.lead_facilitator_id?.[0] || fieldErrs.user_id?.[0]}
              </span>
            )}
          </div>

          <div className="fld">
            <label>Role</label>
            <CustomDropdown
              value={role}
              options={[
                { v: 'lead', l: 'Lead' },
                { v: 'co_facilitator', l: 'Co-facilitator' },
                { v: 'assistant', l: 'Assistant' },
                { v: 'mentor', l: 'Mentor' },
              ]}
              onChange={(v) => setRole(v as FacilitatorRole)}
            />
            {fieldErrs.role?.[0] && <span className="emsg">{fieldErrs.role[0]}</span>}
          </div>
        </>
      )}

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          onClick={closeOverlays}
          disabled={assignMut.isPending}
        >
          Cancel
        </button>
        {availableFacs.length > 0 && (
          <button
            type="button"
            className="btn btn-brand"
            onClick={handleAssign}
            disabled={assignMut.isPending || facsQ.isLoading}
          >
            {assignMut.isPending ? 'Assigning…' : 'Assign'}
          </button>
        )}
      </div>
    </>
  );
}

function MoveCohortMemberModal({
  cohort,
  member,
}: {
  cohort: CohortItem;
  member: CohortMemberItem;
}) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const cohortsQ = useCohortsListQuery({ per_page: 100, sort: 'name' });
  const moveMut = useMoveCohortMemberMutation();

  const targetCohorts = useMemo(
    () =>
      (cohortsQ.data?.data || []).filter((c) => {
        if (c.id === cohort.id) return false;
        const st = normalizeStatus(c.status);
        return st === 'open' || st === 'running';
      }),
    [cohortsQ.data, cohort.id],
  );

  const [targetCohortId, setTargetCohortId] = useState('');
  const [errMsg, setErrMsg] = useState('');
  const [fieldErrs, setFieldErrs] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (!targetCohortId && targetCohorts.length > 0) {
      setTargetCohortId(targetCohorts[0].id);
    }
  }, [targetCohortId, targetCohorts]);

  const studentName = memberNameOf(member);
  const studentEmail = memberEmailOf(member);
  const enrolmentId = memberEnrolmentIdOf(member);

  const handleMove = async () => {
    setErrMsg('');
    setFieldErrs({});
    if (!targetCohortId) {
      setFieldErrs({ target_cohort_id: ['Choose a destination cohort.'] });
      return;
    }

    try {
      await moveMut.mutateAsync({
        cohortId: cohort.id,
        enrolmentId,
        targetCohortId,
      });
      const dest = targetCohorts.find((c) => c.id === targetCohortId);
      closeOverlays();
      toast(
        dest
          ? `${studentName} moved to ${dest.name}`
          : `${studentName} moved to the selected cohort`,
      );
    } catch (err) {
      if (err instanceof ApiError) {
        setErrMsg(err.message);
        setFieldErrs(err.errors);
      } else {
        setErrMsg('Unable to move learner right now.');
      }
    }
  };

  return (
    <>
      <div className="pc big">
        <Av name={studentName} size={44} />
        <span>
          <b>{studentName}</b>
          <small>
            {studentEmail ? `${studentEmail} · ` : ''}Currently in {cohort.name}
          </small>
        </span>
      </div>

      {errMsg && (
        <div className="callout bad" style={{ marginBottom: 14 }}>
          <Ic name="circle-alert" />
          <span>{errMsg}</span>
        </div>
      )}

      {cohortsQ.isError && (
        <div className="callout warn" style={{ marginBottom: 14 }}>
          <Ic name="circle-alert" />
          <span>Unable to load available cohorts.</span>
          <button
            type="button"
            className="btn btn-line btn-sm"
            style={{ marginLeft: 'auto' }}
            onClick={() => cohortsQ.refetch()}
          >
            Retry
          </button>
        </div>
      )}

      {cohortsQ.isLoading ? (
        <Loader label="Loading target cohorts…" />
      ) : targetCohorts.length === 0 ? (
        <div className="callout">
          <Ic name="info" />
          <span>No other open or running cohorts are available to move this student into.</span>
        </div>
      ) : (
        <div className="fld">
          <label>Move to cohort</label>
          <CustomDropdown
            value={targetCohortId}
            options={targetCohorts.map((c) => ({
              v: c.id,
              l: c.name,
              r: `${seatsLeftOf(c)} seats left · ${displayStatus(c.status)}`,
            }))}
            onChange={setTargetCohortId}
            placeholder="Choose a cohort"
          />
          {fieldErrs.target_cohort_id?.[0] && (
            <span className="emsg">{fieldErrs.target_cohort_id[0]}</span>
          )}
        </div>
      )}

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          onClick={closeOverlays}
          disabled={moveMut.isPending}
        >
          Cancel
        </button>
        {targetCohorts.length > 0 && (
          <button
            type="button"
            className="btn btn-brand"
            onClick={handleMove}
            disabled={moveMut.isPending || cohortsQ.isLoading}
          >
            {moveMut.isPending ? 'Moving…' : 'Move student'}
          </button>
        )}
      </div>
    </>
  );
}

function CohortMembersTab({ cohort }: { cohort: CohortItem }) {
  const { openModal } = useOverlay();

  const [statusFilter, setStatusFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [page, setPage] = useState(1);
  const perPage = 10;

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const membersQ = useCohortMembersQuery(cohort.id, {
    page,
    per_page: perPage,
    q: debouncedQuery || undefined,
    status: statusFilter === 'all' ? undefined : statusFilter,
    sort: '-created_at',
  });

  const rows = membersQ.data?.data || [];
  const meta = membersQ.data?.meta;
  const totalPages = Math.max(1, meta?.last_page ?? 1);
  const totalRows = meta?.total ?? rows.length;
  const currentPage = meta?.current_page ?? page;
  const cohortCompleted = normalizeStatus(cohort.status) === 'completed';

  return (
    <Card title="Members">
      <ChipsBar
        chips={[
          { id: 'all', label: 'All' },
          { id: 'active', label: 'Active' },
          { id: 'completed', label: 'Completed' },
          { id: 'withdrawn', label: 'Withdrawn' },
        ]}
        active={statusFilter}
        onChange={(s) => {
          setStatusFilter(s);
          setPage(1);
        }}
      />

      <div className="toolbar">
        <SearchBox
          value={query}
          onChange={(v) => {
            setQuery(v);
            setPage(1);
          }}
          placeholder="Search members"
        />
        <span className="muted">
          {membersQ.isLoading ? 'Loading…' : `${totalRows} member${totalRows === 1 ? '' : 's'}`}
        </span>
      </div>

      {membersQ.isError && (
        <div className="callout bad" style={{ marginBottom: 14 }}>
          <Ic name="circle-alert" />
          <span>{(membersQ.error as Error)?.message || 'Unable to load cohort members.'}</span>
          <button
            type="button"
            className="btn btn-line btn-sm"
            style={{ marginLeft: 'auto' }}
            onClick={() => membersQ.refetch()}
          >
            Retry
          </button>
        </div>
      )}

      {membersQ.isLoading ? (
        <Loader label="Loading members…" />
      ) : rows.length ? (
        <>
          <DataTable
            rows={rows}
            rowKey={(m) => memberEnrolmentIdOf(m)}
            emptyTitle="No members yet"
            emptyText="Allocate paid students to fill this cohort."
            cols={[
              {
                header: 'Student',
                render: (m) => {
                  const name = memberNameOf(m);
                  const email = memberEmailOf(m);
                  return (
                    <div className="pc">
                      <Av name={name} size={30} />
                      <span>
                        <b>{name}</b>
                        {email && <small>{email}</small>}
                      </span>
                    </div>
                  );
                },
              },
              {
                header: 'Status',
                className: 'nowrap',
                render: (m) => <Pill status={memberStatusLabel(m.status)} />,
              },
              {
                header: 'Progress',
                render: (m) => {
                  const pct = memberProgressOf(m);
                  if (pct === null) return <span className="muted">—</span>;
                  return (
                    <div className="seatc">
                      <Bar pct={pct} />
                      <small>{pct}%</small>
                    </div>
                  );
                },
              },
              {
                header: 'Attendance',
                className: 'nowrap',
                render: (m) => {
                  const pct = memberAttendanceOf(m);
                  return pct !== null ? `${pct}%` : <span className="muted">—</span>;
                },
              },
              {
                header: 'Last active',
                className: 'nowrap',
                render: (m) => {
                  const rawDate = m.last_active_at || m.activated_at || m.created_at;
                  return rawDate ? ago(safeDate(rawDate)) : <span className="muted">—</span>;
                },
              },
              {
                header: '',
                className: 'ra',
                render: (m) => {
                  const st = (m.status || 'active').toLowerCase();
                  if (cohortCompleted || st === 'withdrawn' || st === 'completed') return null;
                  return (
                    <button
                      type="button"
                      className="btn btn-line btn-sm"
                      onClick={() =>
                        openModal('Move student to another cohort', () => (
                          <MoveCohortMemberModal cohort={cohort} member={m} />
                        ))
                      }
                    >
                      Move
                    </button>
                  );
                },
              },
            ]}
          />
          <Pagination
            page={currentPage}
            totalPages={totalPages}
            totalRows={totalRows}
            perPage={meta?.per_page ?? perPage}
            onPageChange={setPage}
          />
        </>
      ) : (
        <EmptyState
          title={
            debouncedQuery || statusFilter !== 'all' ? 'No members match' : 'No members yet'
          }
          text={
            debouncedQuery || statusFilter !== 'all'
              ? 'Try clearing your search or status filter.'
              : 'Allocate paid students to fill this cohort.'
          }
          icon="users"
        />
      )}
    </Card>
  );
}

function CohortFacilitatorsTab({ cohort }: { cohort: CohortItem }) {
  const { openModal } = useOverlay();
  const { toast } = useToast();
  const unassignMut = useUnassignFacilitatorMutation();
  const [removingId, setRemovingId] = useState<string | null>(null);

  const facs = Array.isArray(cohort.facilitators) ? cohort.facilitators : [];
  const cohortCompleted = normalizeStatus(cohort.status) === 'completed';

  const handleRemove = async (f: CohortFacilitatorBrief) => {
    const uid = facilitatorUserIdOf(f);
    setRemovingId(uid);
    try {
      await unassignMut.mutateAsync({ cohortId: cohort.id, userId: uid });
      toast(`${f.name || 'Facilitator'} removed from ${cohort.name}`);
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to remove facilitator',
        'circle-alert',
      );
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <Card
      title="Facilitators"
      right={
        !cohortCompleted ? (
          <button
            type="button"
            className="btn btn-brand btn-sm"
            onClick={() =>
              openModal('Assign a facilitator', () => (
                <AssignFacilitatorModal cohort={cohort} />
              ))
            }
          >
            <Ic name="plus" />
            Assign facilitator
          </button>
        ) : undefined
      }
    >
      {facs.length ? (
        <DataTable
          rows={facs}
          rowKey={(f) => facilitatorUserIdOf(f)}
          emptyTitle="No facilitator assigned"
          emptyText="Assign a facilitator to run this cohort."
          cols={[
            {
              header: 'Name',
              render: (f) => (
                <div className="pc">
                  <Av name={f.name || 'Facilitator'} size={30} />
                  <span>
                    <b>{f.name || 'Facilitator'}</b>
                    {f.email && <small>{f.email}</small>}
                  </span>
                </div>
              ),
            },
            {
              header: 'Role',
              className: 'nowrap',
              render: (f) => displayFacilitatorRole(f),
            },
            {
              header: '',
              className: 'ra',
              render: (f) => {
                if (cohortCompleted) return null;
                const uid = facilitatorUserIdOf(f);
                const isRemoving = removingId === uid;
                return (
                  <button
                    type="button"
                    className="btn btn-line btn-sm"
                    disabled={unassignMut.isPending}
                    onClick={() => handleRemove(f)}
                  >
                    {isRemoving ? 'Removing…' : 'Remove'}
                  </button>
                );
              },
            },
          ]}
        />
      ) : (
        <EmptyState
          title="No facilitator assigned"
          text="Assign a facilitator to run this cohort."
          icon="user-check"
        />
      )}
    </Card>
  );
}

/* ===== Cohort Detail Page ===== */

export function CohortDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { openModal } = useOverlay();
  const { toast } = useToast();
  const [tab, setTab] = useState('overview');

  const detailQ = useCohortDetailQuery(id || '');
  const openMut = useOpenCohortMutation();
  const closeMut = useCloseCohortMutation();

  if (detailQ.isLoading) {
    return (
      <Card>
        <Loader label="Loading cohort details…" />
      </Card>
    );
  }

  if (detailQ.isError) {
    return (
      <>
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link to="/admin/cohorts">Cohorts</Link>
          <Ic name="chevron-right" />
          <span>Cohort details</span>
        </nav>
        <div className="callout bad">
          <Ic name="circle-alert" />
          <span>{(detailQ.error as Error)?.message || 'Unable to load cohort details.'}</span>
          <button
            type="button"
            className="btn btn-line btn-sm"
            style={{ marginLeft: 'auto' }}
            onClick={() => detailQ.refetch()}
          >
            Retry
          </button>
        </div>
      </>
    );
  }

  const cohort = detailQ.data;
  if (!cohort) {
    return (
      <Card>
        <EmptyState
          title="Cohort not found"
          text="This cohort may have been deleted or does not exist."
          icon="layers"
        />
      </Card>
    );
  }

  const status = normalizeStatus(cohort.status);
  const cap = capacityOf(cohort);
  const taken = seatsTakenOf(cohort);
  const left = seatsLeftOf(cohort);
  const feeNum = feeNumberOf(cohort);
  const durationLabel = formatDuration(cohort.session_minutes);
  const startTimeLabel = formatTimeInput(cohort.start_time);
  const avgProgress =
    typeof cohort.average_progress === 'number' && !Number.isNaN(cohort.average_progress)
      ? `${Math.round(cohort.average_progress)}%`
      : '—';

  const transitionBusy = openMut.isPending || closeMut.isPending;

  const handleOpenEnrolment = async () => {
    try {
      await openMut.mutateAsync(cohort.id);
      toast(`Enrolment opened for ${cohort.name}`);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to open enrolment', 'circle-alert');
    }
  };

  const handleCloseEnrolment = async () => {
    try {
      await closeMut.mutateAsync(cohort.id);
      toast(`Enrolment closed — ${cohort.name} moved back to Draft`);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to close enrolment', 'circle-alert');
    }
  };

  return (
    <>
      <div className="phd">
        <div>
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/admin/cohorts">Cohorts</Link>
            <Ic name="chevron-right" />
            <span>{cohort.name}</span>
          </nav>
          <h1>{cohort.name}</h1>
          <p>
            {programmeNameOf(cohort)} · {displayMode(rawModeOf(cohort))} ·{' '}
            <Pill status={displayStatus(cohort.status)} />
          </p>
        </div>
        <div className="pha">
          <Link className="btn btn-line btn-sm" to={`/admin/classrooms/${cohort.id}`}>
            <Ic name="message-square" />
            Open classroom
          </Link>

          {status !== 'completed' && (
            <button
              type="button"
              className="btn btn-line btn-sm"
              onClick={() =>
                openModal('Edit cohort', () => <CohortFormModal cohort={cohort} />, { wide: true })
              }
            >
              <Ic name="pencil" />
              Edit
            </button>
          )}

          {status === 'draft' && (
            <>
              <button
                type="button"
                className="btn btn-brand btn-sm"
                disabled={transitionBusy}
                onClick={handleOpenEnrolment}
              >
                {openMut.isPending ? 'Opening…' : 'Open enrolment'}
              </button>
              <button
                type="button"
                className="btn btn-line btn-sm"
                disabled={transitionBusy}
                onClick={() =>
                  openModal('Delete cohort', () => (
                    <ConfirmCohortActionModal
                      cohort={cohort}
                      action="delete"
                      onSuccess={() => navigate('/admin/cohorts', { replace: true })}
                    />
                  ))
                }
              >
                <Ic name="trash-2" />
                Delete
              </button>
            </>
          )}

          {status === 'open' && (
            <>
              <button
                type="button"
                className="btn btn-line btn-sm"
                disabled={transitionBusy}
                onClick={handleCloseEnrolment}
              >
                {closeMut.isPending ? 'Closing…' : 'Close enrolment'}
              </button>
              <button
                type="button"
                className="btn btn-brand btn-sm"
                disabled={transitionBusy}
                onClick={() =>
                  openModal('Start cohort', () => (
                    <ConfirmCohortActionModal cohort={cohort} action="start" />
                  ))
                }
              >
                Start cohort
              </button>
            </>
          )}

          {status === 'running' && (
            <button
              type="button"
              className="btn btn-brand btn-sm"
              onClick={() =>
                openModal('Complete cohort', () => (
                  <ConfirmCohortActionModal cohort={cohort} action="complete" />
                ))
              }
            >
              Complete cohort
            </button>
          )}
        </div>
      </div>

      <TabsBar
        tabs={[
          { id: 'overview', label: 'Overview' },
          {
            id: 'members',
            label: 'Members',
            count: typeof cohort.members_count === 'number' ? cohort.members_count : undefined,
          },
          {
            id: 'schedule',
            label: 'Schedule',
            count: typeof cohort.sessions_count === 'number' ? cohort.sessions_count : undefined,
          },
          {
            id: 'facs',
            label: 'Facilitators',
            count:
              typeof cohort.facilitators_count === 'number'
                ? cohort.facilitators_count
                : Array.isArray(cohort.facilitators)
                ? cohort.facilitators.length
                : undefined,
          },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === 'overview' && (
        <>
          <div className="kpis">
            <KpiCard
              label="Enrolled"
              value={taken}
              sub={cap > 0 ? `of ${cap} seats` : 'No capacity set'}
              icon="users"
            />
            <KpiCard
              label="Seats left"
              value={left}
              sub={displayStatus(cohort.status)}
              icon="layers"
              tone="accent"
            />
            <KpiCard
              label="Average progress"
              value={avgProgress}
              sub="Across the cohort"
              icon="trending-up"
            />
            <KpiCard
              label="Fee"
              value={feeNum !== null ? ngn(feeNum) : '—'}
              sub="Cohort course fee"
              icon="wallet"
              tone="accent"
            />
          </div>

          <div className="cols c2">
            <Card title="Schedule">
              <p>
                {formatWeekdays(cohort.weekly_days)}
                {startTimeLabel ? ` at ${startTimeLabel}` : ''}
                {durationLabel ? ` for ${durationLabel}` : ''}
              </p>
              <p className="muted" style={{ marginTop: 4 }}>
                {displayMode(rawModeOf(cohort))}
                {cohort.venue ? ` · ${cohort.venue}` : ''}
              </p>
              <p className="muted" style={{ marginTop: 4 }}>
                {formatDateRange(cohort.start_date, cohort.end_date, true)}
              </p>
            </Card>

            <Card title="Cohort community">
              <p>
                {cohort.whatsapp_link ? (
                  <a href={cohort.whatsapp_link} target="_blank" rel="noopener noreferrer">
                    {cohort.whatsapp_link}
                  </a>
                ) : (
                  <span className="muted">No WhatsApp link yet</span>
                )}
              </p>
              <p className="muted" style={{ marginTop: 4 }}>
                Shared with students after allocation.
              </p>
            </Card>
          </div>
        </>
      )}

      {tab === 'members' && <CohortMembersTab cohort={cohort} />}

      {tab === 'schedule' && <CohortScheduleTab cohort={cohort} />}

      {tab === 'facs' && <CohortFacilitatorsTab cohort={cohort} />}
    </>
  );
}

/* ===== Cohorts List Page ===== */

export function CohortsPage() {
  const { openModal } = useOverlay();
  const navigate = useNavigate();

  const [statusFilter, setStatusFilter] = useState('all');
  const [modeFilter, setModeFilter] = useState('');
  const [programmeFilter, setProgrammeFilter] = useState('');
  const [sort, setSort] = useState('-created_at');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [page, setPage] = useState(1);
  const perPage = 10;

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const progsQ = useProgrammeOptionsQuery(true);
  const listQ = useCohortsListQuery({
    page,
    per_page: perPage,
    q: debouncedQuery || undefined,
    status: statusFilter === 'all' ? undefined : statusFilter,
    mode: modeFilter || undefined,
    programme_id: programmeFilter || undefined,
    sort: sort || undefined,
  });

  const rows = listQ.data?.data || [];
  const meta = listQ.data?.meta;
  const totalPages = Math.max(1, meta?.last_page ?? 1);
  const totalRows = meta?.total ?? rows.length;
  const currentPage = meta?.current_page ?? page;

  const programmeOptions = useMemo(
    () => [
      { v: '', l: 'All programmes' },
      ...(progsQ.data?.data || []).map((p) => ({
        v: p.id,
        l: p.name || p.title || 'Programme',
      })),
    ],
    [progsQ.data],
  );

  return (
    <>
      <PageHeader
        title="Cohorts"
        sub="A cohort is a programme run for a group, with its own dates, facilitators and seats."
        actions={
          <button
            type="button"
            className="btn btn-brand btn-sm"
            onClick={() =>
              openModal('Create a cohort', () => <CohortFormModal />, { wide: true })
            }
          >
            <Ic name="plus" />
            New cohort
          </button>
        }
      />

      <ChipsBar
        chips={[
          { id: 'all', label: 'All' },
          { id: 'open', label: 'Open' },
          { id: 'running', label: 'Running' },
          { id: 'draft', label: 'Draft' },
          { id: 'completed', label: 'Completed' },
        ]}
        active={statusFilter}
        onChange={(s) => {
          setStatusFilter(s);
          setPage(1);
        }}
      />

      <div className="toolbar">
        <SearchBox
          value={query}
          onChange={(v) => {
            setQuery(v);
            setPage(1);
          }}
          placeholder="Search cohorts"
        />
        <div className="row" style={{ gap: 8 }}>
          <div style={{ minWidth: 180 }}>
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
          <div style={{ minWidth: 145 }}>
            <CustomDropdown
              value={modeFilter}
              options={[
                { v: '', l: 'All modes' },
                { v: 'in_person', l: 'In person' },
                { v: 'hybrid', l: 'Hybrid' },
                { v: 'online_live', l: 'Online live' },
              ]}
              onChange={(v) => {
                setModeFilter(v);
                setPage(1);
              }}
            />
          </div>
          <div style={{ minWidth: 155 }}>
            <CustomDropdown
              value={sort}
              options={[
                { v: '-created_at', l: 'Newest first' },
                { v: 'start_date', l: 'Start date (asc)' },
                { v: '-start_date', l: 'Start date (desc)' },
                { v: 'name', l: 'Name (A–Z)' },
                { v: '-capacity', l: 'Capacity (high–low)' },
              ]}
              onChange={(v) => {
                setSort(v);
                setPage(1);
              }}
            />
          </div>
          <span className="muted">
            {listQ.isLoading ? 'Loading…' : `${totalRows} cohort${totalRows === 1 ? '' : 's'}`}
          </span>
        </div>
      </div>

      {listQ.isError && (
        <div className="callout bad" style={{ marginBottom: 16 }}>
          <Ic name="circle-alert" />
          <span>{(listQ.error as Error)?.message || 'Unable to load cohorts.'}</span>
          <button
            type="button"
            className="btn btn-line btn-sm"
            style={{ marginLeft: 'auto' }}
            onClick={() => listQ.refetch()}
          >
            Retry
          </button>
        </div>
      )}

      <Card>
        {listQ.isLoading ? (
          <Loader label="Loading cohorts…" />
        ) : rows.length ? (
          <>
            <DataTable
              rows={rows}
              rowKey={(c) => c.id}
              onRowClick={(c) => navigate(`/admin/cohorts/${c.id}`)}
              emptyTitle="No cohorts match"
              emptyText="Try a different filter or create a new cohort."
              cols={[
                {
                  header: 'Cohort',
                  className: 'col-cohort',
                  render: (c) => (
                    <>
                      <b>{c.name}</b>
                      <small className="sub">{programmeNameOf(c)}</small>
                    </>
                  ),
                },
                {
                  header: 'Mode',
                  className: 'nowrap',
                  render: (c) => displayMode(rawModeOf(c)),
                },
                {
                  header: 'Dates',
                  className: 'nowrap',
                  render: (c) => formatDateRange(c.start_date, c.end_date),
                },
                {
                  header: 'Facilitator',
                  className: 'nowrap',
                  render: (c) => {
                    const names = facilitatorNamesOf(c);
                    return names || <span className="muted">Unassigned</span>;
                  },
                },
                {
                  header: 'Seats',
                  className: 'nowrap',
                  render: (c) => {
                    const cap = capacityOf(c);
                    const taken = seatsTakenOf(c);
                    const left = seatsLeftOf(c);
                    const pct = cap > 0 ? Math.min(100, (taken / cap) * 100) : 0;
                    return (
                      <div className="seatc">
                        <Bar pct={pct} tone={cap > 0 && left === 0 ? 'warn' : ''} />
                        <small>
                          {taken} of {cap}
                        </small>
                      </div>
                    );
                  },
                },
                {
                  header: 'Status',
                  className: 'nowrap',
                  render: (c) => <Pill status={displayStatus(c.status)} />,
                },
                {
                  header: '',
                  className: 'ra',
                  render: (c) =>
                    normalizeStatus(c.status) !== 'completed' ? (
                      <button
                        type="button"
                        className="btn btn-line btn-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          openModal('Edit cohort', () => <EditCohortModal cohortId={c.id} />, {
                            wide: true,
                          });
                        }}
                      >
                        <Ic name="pencil" />
                        Edit
                      </button>
                    ) : null,
                },
              ]}
            />
            <Pagination
              page={currentPage}
              totalPages={totalPages}
              totalRows={totalRows}
              perPage={meta?.per_page ?? perPage}
              onPageChange={setPage}
            />
          </>
        ) : (
          <EmptyState
            title="No cohorts found"
            text="Try adjusting your filters or create your first cohort."
            icon="layers"
          />
        )}
      </Card>
    </>
  );
}
