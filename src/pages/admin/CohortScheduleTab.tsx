import { useEffect, useMemo, useState } from 'react';
import { useOverlay } from '@/app/providers/OverlayContext';
import { useToast } from '@/app/providers/ToastContext';
import { ApiError } from '@/core/api';
import type {
  CohortItem,
  CohortMemberItem,
  CohortSessionItem,
  CreateSessionPayload,
  SessionMode,
  UpdateSessionPayload,
} from '@/core/api/cohorts.types';
import {
  useCohortMembersQuery,
  useCohortSessionDetailQuery,
  useCohortSessionsQuery,
  useCreateSessionMutation,
  useDeleteSessionMutation,
  useRecordAttendanceMutation,
  useUpdateSessionMutation,
} from '@/hooks/queries';
import { Ic } from '@/shared/components/Icon';
import { Av } from '@/shared/components/ui/Avatar';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { Pagination, SearchBox } from '@/shared/components/ui/DataTable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { Loader } from '@/shared/components/ui/Loader';
import { Card } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ChipsBar } from '@/shared/components/ui/TabsBar';
import { fD, fDow, fT } from '@/shared/utils/format';

/* ===== Date & Formatting Helpers ===== */

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toIsoWithOffset(dateStr: string, timeStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0);
  const offsetMin = -dt.getTimezoneOffset();
  const sign = offsetMin >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMin);
  const offH = pad2(Math.floor(abs / 60));
  const offM = pad2(abs % 60);
  return `${dateStr}T${pad2(hh || 0)}:${pad2(mm || 0)}:00${sign}${offH}:${offM}`;
}

function splitIsoToLocal(iso?: string | null): { date: string; time: string } {
  if (!iso) return { date: '', time: '' };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: '', time: '' };
  return {
    date: `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`,
    time: `${pad2(d.getHours())}:${pad2(d.getMinutes())}`,
  };
}

function normalizeSessionMode(mode?: string | null): SessionMode {
  const m = (mode || 'in_person').toLowerCase().replace(/[\s-]+/g, '_');
  if (m === 'online' || m === 'online_live') return 'online';
  return 'in_person';
}

function hasSessionStarted(s: CohortSessionItem): boolean {
  const start = new Date(s.starts_at);
  if (Number.isNaN(start.getTime())) return false;
  return start.getTime() <= Date.now();
}

function hasSessionEnded(s: CohortSessionItem): boolean {
  const end = new Date(s.ends_at);
  if (Number.isNaN(end.getTime())) return false;
  return end.getTime() < Date.now();
}

function memberEnrolmentId(m: CohortMemberItem): string {
  return m.enrolment_id || m.id;
}

function memberName(m: CohortMemberItem): string {
  return m.student?.name || m.user?.name || m.name || 'Student';
}

function memberEmail(m: CohortMemberItem): string {
  return m.student?.email || m.user?.email || m.email || '';
}

/* ===== Modals ===== */

function SessionFormModal({
  cohort,
  session,
}: {
  cohort: CohortItem;
  session?: CohortSessionItem;
}) {
  const isEdit = Boolean(session);
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const createMut = useCreateSessionMutation();
  const updateMut = useUpdateSessionMutation();

  const initial = useMemo(() => {
    const startParts = splitIsoToLocal(session?.starts_at);
    const endParts = splitIsoToLocal(session?.ends_at);
    const defaultMode: SessionMode =
      cohort.mode === 'online_live' ? 'online' : 'in_person';
    return {
      title: session?.title || '',
      date: startParts.date || '',
      startTime: startParts.time || (cohort.start_time ? cohort.start_time.slice(0, 5) : '10:00'),
      endTime: endParts.time || '12:00',
      mode: session ? normalizeSessionMode(session.mode) : defaultMode,
      location: session ? session.location || '' : cohort.venue || '',
      link: session?.link || '',
    };
  }, [cohort, session]);

  const [title, setTitle] = useState(initial.title);
  const [date, setDate] = useState(initial.date);
  const [startTime, setStartTime] = useState(initial.startTime);
  const [endTime, setEndTime] = useState(initial.endTime);
  const [mode, setMode] = useState<SessionMode>(initial.mode);
  const [location, setLocation] = useState(initial.location);
  const [link, setLink] = useState(initial.link);

  const [errMsg, setErrMsg] = useState('');
  const [fieldErrs, setFieldErrs] = useState<Record<string, string[]>>({});

  const isBusy = createMut.isPending || updateMut.isPending;

  const handleSubmit = async () => {
    setErrMsg('');
    setFieldErrs({});

    const nextErrs: Record<string, string[]> = {};
    if (!title.trim()) nextErrs.title = ['Enter a session title.'];
    if (!date) nextErrs.starts_at = ['Choose a session date.'];
    if (!startTime) nextErrs.starts_at = ['Enter a start time.'];
    if (!endTime) nextErrs.ends_at = ['Enter an end time.'];
    if (startTime && endTime && endTime <= startTime) {
      nextErrs.ends_at = ['End time must be after the start time.'];
    }
    if (mode === 'online' && link.trim() && !/^https?:\/\/.+/i.test(link.trim())) {
      nextErrs.link = ['Enter a valid meeting URL starting with http:// or https://.'];
    }

    if (Object.keys(nextErrs).length) {
      setFieldErrs(nextErrs);
      return;
    }

    const startsAt = toIsoWithOffset(date, startTime);
    const endsAt = toIsoWithOffset(date, endTime);
    const locVal = mode === 'in_person' ? location.trim() || null : null;
    const linkVal = mode === 'online' ? link.trim() || null : null;

    try {
      if (isEdit && session) {
        const diff: UpdateSessionPayload = {};
        if (title.trim() !== initial.title) diff.title = title.trim();
        if (date !== initial.date || startTime !== initial.startTime) diff.starts_at = startsAt;
        if (date !== initial.date || endTime !== initial.endTime) diff.ends_at = endsAt;
        if (mode !== initial.mode) diff.mode = mode;
        if (mode !== initial.mode || location.trim() !== initial.location) diff.location = locVal;
        if (mode !== initial.mode || link.trim() !== initial.link) diff.link = linkVal;

        if (Object.keys(diff).length === 0) {
          closeOverlays();
          toast('No changes to save');
          return;
        }

        await updateMut.mutateAsync({
          cohortId: cohort.id,
          sessionId: session.id,
          payload: diff,
        });
        closeOverlays();
        toast('Session updated');
      } else {
        const payload: CreateSessionPayload = {
          title: title.trim(),
          starts_at: startsAt,
          ends_at: endsAt,
          mode,
          location: locVal,
          link: linkVal,
        };
        await createMut.mutateAsync({ cohortId: cohort.id, payload });
        closeOverlays();
        toast('Session scheduled');
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setErrMsg(err.message);
        setFieldErrs(err.errors);
      } else {
        setErrMsg(
          isEdit
            ? 'Unable to update session. Please try again.'
            : 'Unable to schedule session. Please try again.',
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

      <div className="fld">
        <label htmlFor="sess-title">Session title</label>
        <input
          id="sess-title"
          className="inp"
          placeholder="e.g. Week 1: Introduction"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={isBusy}
        />
        {fieldErrs.title?.[0] && <span className="emsg">{fieldErrs.title[0]}</span>}
      </div>

      <div className="fgrid">
        <div className="fld">
          <label htmlFor="sess-date">Date</label>
          <input
            id="sess-date"
            type="date"
            className="inp"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            disabled={isBusy}
          />
          {fieldErrs.starts_at?.[0] && <span className="emsg">{fieldErrs.starts_at[0]}</span>}
        </div>

        <div className="fld">
          <label>Session mode</label>
          <CustomDropdown
            value={mode}
            options={[
              { v: 'in_person', l: 'In person' },
              { v: 'online', l: 'Online' },
            ]}
            onChange={(v) => setMode(v as SessionMode)}
          />
          {fieldErrs.mode?.[0] && <span className="emsg">{fieldErrs.mode[0]}</span>}
        </div>

        <div className="fld">
          <label htmlFor="sess-start">Start time</label>
          <input
            id="sess-start"
            type="time"
            className="inp"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            disabled={isBusy}
          />
        </div>

        <div className="fld">
          <label htmlFor="sess-end">End time</label>
          <input
            id="sess-end"
            type="time"
            className="inp"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            disabled={isBusy}
          />
          {fieldErrs.ends_at?.[0] && <span className="emsg">{fieldErrs.ends_at[0]}</span>}
        </div>
      </div>

      {mode === 'in_person' ? (
        <div className="fld" style={{ marginTop: 12 }}>
          <label htmlFor="sess-loc">Location</label>
          <input
            id="sess-loc"
            className="inp"
            placeholder="e.g. TFN Hub training room"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            disabled={isBusy}
          />
          {fieldErrs.location?.[0] && <span className="emsg">{fieldErrs.location[0]}</span>}
        </div>
      ) : (
        <div className="fld" style={{ marginTop: 12 }}>
          <label htmlFor="sess-link">Meeting link</label>
          <input
            id="sess-link"
            type="url"
            className="inp"
            placeholder="https://meet.google.com/..."
            value={link}
            onChange={(e) => setLink(e.target.value)}
            disabled={isBusy}
          />
          {fieldErrs.link?.[0] && <span className="emsg">{fieldErrs.link[0]}</span>}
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
              : 'Scheduling…'
            : isEdit
            ? 'Save changes'
            : 'Schedule session'}
        </button>
      </div>
    </>
  );
}

function EditSessionModal({ cohort, sessionId }: { cohort: CohortItem; sessionId: string }) {
  const detailQ = useCohortSessionDetailQuery(cohort.id, sessionId);

  if (detailQ.isLoading) {
    return <Loader label="Loading session details…" />;
  }

  if (detailQ.isError || !detailQ.data) {
    return (
      <div className="callout bad">
        <Ic name="circle-alert" />
        <span>{(detailQ.error as Error)?.message || 'Unable to load session details.'}</span>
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

  return <SessionFormModal cohort={cohort} session={detailQ.data} />;
}

function RecordAttendanceModal({
  cohort,
  session,
}: {
  cohort: CohortItem;
  session: CohortSessionItem;
}) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const detailQ = useCohortSessionDetailQuery(cohort.id, session.id);
  const membersQ = useCohortMembersQuery(cohort.id, { page: 1, per_page: 100 });
  const recordMut = useRecordAttendanceMutation();

  const members = useMemo(() => membersQ.data?.data || [], [membersQ.data]);
  const [marks, setMarks] = useState<Record<string, boolean>>({});
  const [initialized, setInitialized] = useState(false);
  const [errMsg, setErrMsg] = useState('');

  useEffect(() => {
    if (initialized || detailQ.isLoading || membersQ.isLoading) return;
    const existingList = detailQ.data?.attendance || detailQ.data?.attendances || [];
    const existingMap: Record<string, boolean> = {};
    for (const rec of existingList) {
      if (rec.enrolment_id) {
        existingMap[rec.enrolment_id] = Boolean(rec.present);
      }
    }
    const next: Record<string, boolean> = {};
    for (const m of members) {
      const eid = memberEnrolmentId(m);
      next[eid] = eid in existingMap ? existingMap[eid] : false;
    }
    setMarks(next);
    setInitialized(true);
  }, [initialized, detailQ.isLoading, detailQ.data, membersQ.isLoading, members]);

  const isLoading = detailQ.isLoading || membersQ.isLoading;
  const presentCount = members.filter((m) => marks[memberEnrolmentId(m)]).length;

  const setAll = (present: boolean) => {
    const next: Record<string, boolean> = {};
    for (const m of members) {
      next[memberEnrolmentId(m)] = present;
    }
    setMarks(next);
  };

  const handleSave = async () => {
    setErrMsg('');
    const attendance = members.map((m) => {
      const eid = memberEnrolmentId(m);
      return { enrolment_id: eid, present: Boolean(marks[eid]) };
    });
    try {
      await recordMut.mutateAsync({
        cohortId: cohort.id,
        sessionId: session.id,
        payload: { attendance },
      });
      closeOverlays();
      toast(`Attendance saved (${presentCount} of ${members.length} present)`);
    } catch (err) {
      setErrMsg(err instanceof ApiError ? err.message : 'Unable to save attendance.');
    }
  };

  const startDate = new Date(session.starts_at);
  const endDate = new Date(session.ends_at);

  return (
    <>
      <div style={{ marginBottom: 14 }}>
        <b>{session.title}</b>
        <div className="muted small">
          {!Number.isNaN(startDate.getTime()) ? `${fD(startDate)} · ${fT(startDate)}` : ''}
          {!Number.isNaN(endDate.getTime()) ? ` to ${fT(endDate)}` : ''}
        </div>
      </div>

      {errMsg && (
        <div className="callout bad" style={{ marginBottom: 14 }}>
          <Ic name="circle-alert" />
          <span>{errMsg}</span>
        </div>
      )}

      {(detailQ.isError || membersQ.isError) && (
        <div className="callout bad" style={{ marginBottom: 14 }}>
          <Ic name="circle-alert" />
          <span>Unable to load attendance roster.</span>
          <button
            type="button"
            className="btn btn-line btn-sm"
            style={{ marginLeft: 'auto' }}
            onClick={() => {
              detailQ.refetch();
              membersQ.refetch();
            }}
          >
            Retry
          </button>
        </div>
      )}

      {isLoading ? (
        <Loader label="Loading attendance roster…" />
      ) : members.length === 0 ? (
        <EmptyState
          title="No enrolled learners"
          text="Allocate learners to this cohort before recording attendance."
          icon="users"
        />
      ) : (
        <>
          <div className="toolbar" style={{ marginBottom: 8 }}>
            <span className="muted small">
              <b>{presentCount}</b> of <b>{members.length}</b> present
            </span>
            <div className="row" style={{ gap: 6 }}>
              <button
                type="button"
                className="btn btn-line btn-sm"
                disabled={recordMut.isPending}
                onClick={() => setAll(true)}
              >
                Mark all present
              </button>
              <button
                type="button"
                className="btn btn-line btn-sm"
                disabled={recordMut.isPending}
                onClick={() => setAll(false)}
              >
                Mark all absent
              </button>
            </div>
          </div>

          <ul className="atl">
            {members.map((m) => {
              const eid = memberEnrolmentId(m);
              const name = memberName(m);
              const email = memberEmail(m);
              const isPresent = Boolean(marks[eid]);
              return (
                <li key={eid}>
                  <Av name={name} size={32} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <b style={{ display: 'block' }}>{name}</b>
                    {email && <small className="muted">{email}</small>}
                  </div>
                  <div className="segm" role="group" aria-label={`Attendance for ${name}`}>
                    <button
                      type="button"
                      className={isPresent ? 'on ok' : ''}
                      disabled={recordMut.isPending}
                      onClick={() => setMarks((prev) => ({ ...prev, [eid]: true }))}
                    >
                      Present
                    </button>
                    <button
                      type="button"
                      className={!isPresent ? 'on bad' : ''}
                      disabled={recordMut.isPending}
                      onClick={() => setMarks((prev) => ({ ...prev, [eid]: false }))}
                    >
                      Absent
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          onClick={closeOverlays}
          disabled={recordMut.isPending}
        >
          Cancel
        </button>
        {members.length > 0 && !isLoading && (
          <button
            type="button"
            className="btn btn-brand"
            onClick={handleSave}
            disabled={recordMut.isPending}
          >
            {recordMut.isPending ? 'Saving…' : 'Save attendance'}
          </button>
        )}
      </div>
    </>
  );
}

function ConfirmDeleteSessionModal({
  cohortId,
  session,
}: {
  cohortId: string;
  session: CohortSessionItem;
}) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const deleteMut = useDeleteSessionMutation();
  const [errMsg, setErrMsg] = useState('');

  const handleDelete = async () => {
    setErrMsg('');
    try {
      await deleteMut.mutateAsync({ cohortId, sessionId: session.id });
      closeOverlays();
      toast(`"${session.title}" deleted`);
    } catch (err) {
      setErrMsg(err instanceof ApiError ? err.message : 'Unable to delete session.');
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

      <div className="callout bad">
        <Ic name="circle-alert" />
        <span>
          Deleting <b>{session.title}</b> permanently removes this session and any recorded
          attendance.
        </span>
      </div>

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          onClick={closeOverlays}
          disabled={deleteMut.isPending}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          onClick={handleDelete}
          disabled={deleteMut.isPending}
        >
          {deleteMut.isPending ? 'Deleting…' : 'Delete session'}
        </button>
      </div>
    </>
  );
}

/* ===== Schedule Tab Component ===== */

export function CohortScheduleTab({ cohort }: { cohort: CohortItem }) {
  const { openModal } = useOverlay();

  const [modeFilter, setModeFilter] = useState('all');
  const [sort, setSort] = useState('starts_at');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [page, setPage] = useState(1);
  const perPage = 10;

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const sessionsQ = useCohortSessionsQuery(cohort.id, {
    page,
    per_page: perPage,
    q: debouncedQuery || undefined,
    mode: modeFilter === 'all' ? undefined : modeFilter,
    from: fromDate || undefined,
    to: toDate || undefined,
    sort,
  });

  const rows = sessionsQ.data?.data || [];
  const meta = sessionsQ.data?.meta;
  const totalPages = Math.max(1, meta?.last_page ?? 1);
  const totalRows = meta?.total ?? rows.length;
  const currentPage = meta?.current_page ?? page;
  const cohortCompleted = (cohort.status || '').toLowerCase() === 'completed';

  return (
    <Card
      title="Sessions"
      right={
        !cohortCompleted ? (
          <button
            type="button"
            className="btn btn-brand btn-sm"
            onClick={() =>
              openModal('Schedule a session', () => <SessionFormModal cohort={cohort} />)
            }
          >
            <Ic name="plus" />
            New session
          </button>
        ) : undefined
      }
    >
      <ChipsBar
        chips={[
          { id: 'all', label: 'All modes' },
          { id: 'in_person', label: 'In person' },
          { id: 'online', label: 'Online' },
        ]}
        active={modeFilter}
        onChange={(m) => {
          setModeFilter(m);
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
          placeholder="Search sessions"
        />
        <div className="row" style={{ gap: 8 }}>
          <input
            type="date"
            className="inp sm"
            style={{ width: 145 }}
            aria-label="From date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
          />
          <input
            type="date"
            className="inp sm"
            style={{ width: 145 }}
            aria-label="To date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
          />
          <div style={{ minWidth: 145 }}>
            <CustomDropdown
              value={sort}
              options={[
                { v: 'starts_at', l: 'Earliest first' },
                { v: '-starts_at', l: 'Latest first' },
                { v: 'title', l: 'Title (A–Z)' },
              ]}
              onChange={(v) => {
                setSort(v);
                setPage(1);
              }}
            />
          </div>
          <span className="muted">
            {sessionsQ.isLoading
              ? 'Loading…'
              : `${totalRows} session${totalRows === 1 ? '' : 's'}`}
          </span>
        </div>
      </div>

      {sessionsQ.isError && (
        <div className="callout bad" style={{ marginBottom: 14 }}>
          <Ic name="circle-alert" />
          <span>{(sessionsQ.error as Error)?.message || 'Unable to load sessions.'}</span>
          <button
            type="button"
            className="btn btn-line btn-sm"
            style={{ marginLeft: 'auto' }}
            onClick={() => sessionsQ.refetch()}
          >
            Retry
          </button>
        </div>
      )}

      {sessionsQ.isLoading ? (
        <Loader label="Loading sessions…" />
      ) : rows.length ? (
        <>
          {rows.map((s) => {
            const start = new Date(s.starts_at);
            const end = new Date(s.ends_at);
            const validStart = !Number.isNaN(start.getTime());
            const validEnd = !Number.isNaN(end.getTime());
            const online = normalizeSessionMode(s.mode) === 'online';
            const started = hasSessionStarted(s);
            const past = hasSessionEnded(s);

            return (
              <div key={s.id} className={`sess ${past ? 'past' : ''}`}>
                <div className="sess-d">
                  <b>{validStart ? start.getDate() : '—'}</b>
                  <small>{validStart ? fDow(start) : ''}</small>
                </div>
                <div className="sess-b">
                  <b>{s.title}</b>
                  <small>
                    {validStart ? `${fD(start)} · ${fT(start)}` : 'Date not set'}
                    {validEnd ? ` to ${fT(end)}` : ''}
                  </small>
                  <span className="sess-m">
                    <Ic name={online ? 'video' : 'map-pin'} />
                    {online
                      ? s.link
                        ? 'Online · Meeting link set'
                        : 'Online'
                      : `In person${s.location ? ` · ${s.location}` : ''}`}
                    {typeof s.present_count === 'number' && (
                      <>
                        {' · '}
                        <Pill status="Present" text={`${s.present_count} present`} />
                      </>
                    )}
                  </span>
                </div>
                <div className="sess-a">
                  {online && !past && s.link && (
                    <a
                      className="btn btn-brand btn-sm"
                      href={s.link}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Ic name="video" />
                      Join
                    </a>
                  )}
                  {started && (
                    <button
                      type="button"
                      className="btn btn-brand btn-sm"
                      onClick={() =>
                        openModal('Record attendance', () => (
                          <RecordAttendanceModal cohort={cohort} session={s} />
                        ))
                      }
                    >
                      <Ic name="clipboard-check" />
                      Attendance
                    </button>
                  )}
                  {!cohortCompleted && (
                    <>
                      <button
                        type="button"
                        className="btn btn-line btn-sm"
                        onClick={() =>
                          openModal('Edit session', () => (
                            <EditSessionModal cohort={cohort} sessionId={s.id} />
                          ))
                        }
                      >
                        <Ic name="pencil" />
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-line btn-sm"
                        onClick={() =>
                          openModal('Delete session', () => (
                            <ConfirmDeleteSessionModal cohortId={cohort.id} session={s} />
                          ))
                        }
                      >
                        <Ic name="trash-2" />
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}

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
            debouncedQuery || modeFilter !== 'all' || fromDate || toDate
              ? 'No sessions match'
              : 'No sessions yet'
          }
          text={
            debouncedQuery || modeFilter !== 'all' || fromDate || toDate
              ? 'Try clearing your search or filters.'
              : 'Schedule sessions for this cohort so learners and facilitators can track classes and attendance.'
          }
          icon="calendar-days"
        />
      )}
    </Card>
  );
}
