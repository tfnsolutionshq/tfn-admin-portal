import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import { useOverlay } from '@/app/providers/OverlayContext';
import { useToast } from '@/app/providers/ToastContext';
import { ApiError } from '@/core/api';
import type {
  AdmissionApplication,
  CohortOptionItem,
  ScholarshipApplication,
  ScholarshipTestSettings,
} from '@/core/api/admissions.types';
import { formatRoleLabel } from '@/core/api/auth.types';
import { COURSE_FEE, SCHOLS } from '@/data/constants';
import {
  useAllocateMutation,
  useAllocationQueueQuery,
  useAwaitingPaymentQuery,
  useAwardScholarshipMutation,
  useCohortOptionsQuery,
  useCollectCashMutation,
  useDeclineScholarshipMutation,
  useMarkTransferPaidMutation,
  useReassignCohortMutation,
  useRecordScholarshipScoreMutation,
  useRenewSeatHoldMutation,
  useScholarshipApplicationsQuery,
  useScholarshipDetailQuery,
  useScholarshipTestSettingsQuery,
  useSendPaymentReminderMutation,
  useSendScholarshipTestMutation,
  useStaffOptionsQuery,
  useUpdateScholarshipTestMutation,
  useWaitlistQuery,
} from '@/hooks/queries';
import { Ic } from '@/shared/components/Icon';
import { Av } from '@/shared/components/ui/Avatar';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { DataTable, Pagination, SearchBox } from '@/shared/components/ui/DataTable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { Loader } from '@/shared/components/ui/Loader';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ChipsBar, TabsBar } from '@/shared/components/ui/TabsBar';
import { covShort, fD, ngn } from '@/shared/utils/format';
import { NewCohortModal } from './CohortsPage';
import { safeDate } from './generalHelpers';
import { WAITLIST_PER_PAGE, WaitlistTab } from './WaitlistTab';

function applicantName(a: AdmissionApplication): string {
  return a.student?.name || a.applicant?.name || a.full_name || a.name || 'Applicant';
}

function applicantEmail(a: AdmissionApplication): string {
  return a.student?.email || a.applicant?.email || a.email || '';
}

function programmeIdOf(a: AdmissionApplication): string | undefined {
  if (a.programme_id) return a.programme_id;
  if (a.programme && typeof a.programme === 'object' && a.programme.id) return a.programme.id;
  return undefined;
}

function programmeNameOf(a: AdmissionApplication): string {
  if (typeof a.programme === 'string' && a.programme.trim()) return a.programme;
  if (a.programme && typeof a.programme === 'object') {
    return a.programme.name || a.programme.title || 'Programme';
  }
  return a.programme_name || 'Programme';
}

function preferredCohortIdOf(a: AdmissionApplication): string {
  if (a.preferred_cohort_id) return a.preferred_cohort_id;
  if (a.preferred_cohort && typeof a.preferred_cohort === 'object' && a.preferred_cohort.id) {
    return a.preferred_cohort.id;
  }
  if (a.cohort_id) return a.cohort_id;
  if (a.cohort && typeof a.cohort === 'object' && a.cohort.id) return a.cohort.id;
  return '';
}

function preferredCohortNameOf(a: AdmissionApplication): string {
  if (a.preferred_cohort_name) return a.preferred_cohort_name;
  if (typeof a.preferred_cohort === 'string' && a.preferred_cohort.trim()) return a.preferred_cohort;
  if (a.preferred_cohort && typeof a.preferred_cohort === 'object' && a.preferred_cohort.name) {
    return a.preferred_cohort.name;
  }
  if (typeof a.cohort === 'string' && a.cohort.trim()) return a.cohort;
  if (a.cohort && typeof a.cohort === 'object' && a.cohort.name) return a.cohort.name;
  return '';
}

function feeOf(a: AdmissionApplication): number {
  const candidates = [
    a.amount_due,
    a.course_fee,
    a.fee,
    a.programme && typeof a.programme === 'object' ? a.programme.fee ?? a.programme.price : undefined,
  ];
  for (const val of candidates) {
    if (typeof val === 'number' && !Number.isNaN(val) && val > 0) return val;
    if (typeof val === 'string' && val.trim() !== '' && !Number.isNaN(Number(val)) && Number(val) > 0) {
      return Number(val);
    }
  }
  return COURSE_FEE;
}

function holdMinutesLeft(a: AdmissionApplication): number {
  const numCandidates = [
    a.seat_hold_minutes_left,
    a.hold_minutes_left,
    a.minutes_left,
    a.seat_hold?.minutes_left,
  ];
  for (const n of numCandidates) {
    if (typeof n === 'number' && !Number.isNaN(n)) {
      return Math.max(0, Math.round(n));
    }
  }
  const raw =
    a.seat_hold_expires_at ||
    a.hold_expires_at ||
    a.seat_held_until ||
    a.hold_until ||
    a.held_until ||
    a.payment_window_expires_at ||
    a.payment_expires_at ||
    a.expires_at ||
    a.seat_hold?.expires_at;
  if (!raw) return 0;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return 0;
  return Math.max(0, Math.round((d.getTime() - Date.now()) / 60000));
}

function cohortSeatsLeft(c: CohortOptionItem): number {
  if (typeof c.seats_left === 'number') return c.seats_left;
  const total = c.seats_total ?? c.capacity ?? 0;
  const taken = c.seats_taken ?? c.enrolled_count ?? 0;
  return Math.max(0, total - taken);
}

/* ===== Scholarship helpers ===== */

function scholApplicantName(s: ScholarshipApplication): string {
  return (
    s.applicant?.name ||
    s.student?.name ||
    s.applicant_name ||
    s.full_name ||
    s.name ||
    'Applicant'
  );
}

function scholApplicantEmail(s: ScholarshipApplication): string {
  return s.applicant?.email || s.student?.email || s.email || '';
}

function scholApplicantPhone(s: ScholarshipApplication): string {
  return s.applicant?.phone || s.student?.phone || s.phone || '';
}

function scholNameOf(s: ScholarshipApplication): string {
  if (typeof s.scholarship === 'string' && s.scholarship.trim()) return s.scholarship;
  if (s.scholarship && typeof s.scholarship === 'object') {
    if (s.scholarship.name || s.scholarship.title) {
      return s.scholarship.name || s.scholarship.title || 'Scholarship';
    }
    if (s.scholarship.code) {
      const match = SCHOLS.find((x) => x.id === s.scholarship && typeof s.scholarship === 'object' ? (s.scholarship as { code?: string }).code : '');
      if (match) return match.n;
    }
  }
  if (s.scholarship_name) return s.scholarship_name;
  if (s.scheme) {
    const match = SCHOLS.find((x) => x.id === s.scheme);
    if (match) return match.n;
    return s.scheme;
  }
  return 'Scholarship';
}

function scholCoverageOf(s: ScholarshipApplication): string {
  if (s.coverage) return s.coverage;
  if (s.scholarship && typeof s.scholarship === 'object') {
    if (s.scholarship.coverage) return s.scholarship.coverage;
    const pct =
      s.scholarship.coverage_pct ?? s.scholarship.discount_pct ?? s.scholarship.percentage;
    if (typeof pct === 'number') return `${pct}% tuition`;
  }
  const pct = s.coverage_pct ?? s.discount_pct;
  if (typeof pct === 'number') return `${pct}% tuition`;
  if (s.scheme) {
    const match = SCHOLS.find((x) => x.id === s.scheme);
    if (match) return covShort(match);
  }
  return '-';
}

function scholProgrammeOf(s: ScholarshipApplication): string {
  if (typeof s.programme === 'string' && s.programme.trim()) return s.programme;
  if (s.programme && typeof s.programme === 'object') {
    return s.programme.name || s.programme.title || 'Programme';
  }
  return s.programme_name || 'Programme';
}

function scholScoreOf(s: ScholarshipApplication): number | null {
  const raw = s.score ?? s.test_score;
  if (typeof raw === 'number' && !Number.isNaN(raw)) return Math.round(raw);
  return null;
}

function scholCodeOf(s: ScholarshipApplication): string | null {
  return s.code || s.promo_code || s.discount_code || null;
}

type NormalizedScholStatus =
  | 'pending'
  | 'awaiting_test'
  | 'test_passed'
  | 'test_failed'
  | 'awarded'
  | 'declined';

function normalizeScholStatus(status?: string): NormalizedScholStatus {
  const s = (status || 'awaiting_test').toLowerCase().replace(/[\s-]+/g, '_');
  if (s === 'pending' || s === 'new' || s === 'submitted') return 'pending';
  if (s === 'awaiting_test' || s === 'test_sent' || s === 'invited') return 'awaiting_test';
  if (s === 'test_passed' || s === 'passed' || s === 'qualified') return 'test_passed';
  if (s === 'test_failed' || s === 'failed') return 'test_failed';
  if (s === 'awarded' || s === 'approved') return 'awarded';
  if (s === 'declined' || s === 'rejected') return 'declined';
  return 'awaiting_test';
}

function displayScholStatus(status?: string): string {
  const key = normalizeScholStatus(status);
  const map: Record<NormalizedScholStatus, string> = {
    pending: 'Pending',
    awaiting_test: 'Awaiting test',
    test_passed: 'Test passed',
    test_failed: 'Declined',
    awarded: 'Awarded',
    declined: 'Declined',
  };
  return map[key] || status || 'Awaiting test';
}

function passMarkOf(settings?: ScholarshipTestSettings): number {
  return settings?.test_pass_mark ?? settings?.pass_mark ?? 70;
}

function testMinutesOf(settings?: ScholarshipTestSettings): number {
  return settings?.test_minutes ?? settings?.minutes ?? 20;
}

/* ===== Modals & Drawers ===== */

function CohortActionModal({
  app,
  mode,
}: {
  app: AdmissionApplication;
  mode: 'allocate' | 'reassign';
}) {
  const { openModal, closeOverlays } = useOverlay();
  const { toast } = useToast();

  const progId = programmeIdOf(app);
  const cohortsQ = useCohortOptionsQuery({ programme_id: progId, status: 'open' });
  const allocateMut = useAllocateMutation();
  const reassignMut = useReassignCohortMutation();

  const opts = cohortsQ.data?.data || [];
  const [cohortId, setCohortId] = useState(preferredCohortIdOf(app));
  const [errMsg, setErrMsg] = useState('');

  useEffect(() => {
    if (!cohortId && opts.length > 0) {
      setCohortId(opts[0].id);
    }
  }, [cohortId, opts]);

  const selectedCohort = opts.find((c) => c.id === cohortId);
  const isSubmitting = allocateMut.isPending || reassignMut.isPending;

  const handleSubmit = async () => {
    setErrMsg('');
    if (!cohortId) {
      setErrMsg('Please choose a cohort.');
      return;
    }
    if (selectedCohort && cohortSeatsLeft(selectedCohort) < 1) {
      setErrMsg('That cohort has no seats left.');
      return;
    }
    try {
      if (mode === 'allocate') {
        await allocateMut.mutateAsync({ applicationId: app.id, cohortId });
        toast(`${applicantName(app)} allocated to ${selectedCohort?.name || 'cohort'}`);
      } else {
        await reassignMut.mutateAsync({ applicationId: app.id, cohortId });
        toast(`Preferred cohort updated to ${selectedCohort?.name || 'selected cohort'}`);
      }
      closeOverlays();
    } catch (err) {
      if (err instanceof ApiError) {
        setErrMsg(err.errors.cohort_id?.[0] || err.message);
      } else {
        setErrMsg('Unable to update cohort right now. Please try again.');
      }
    }
  };

  return (
    <>
      <div className="pc big">
        <Av name={applicantName(app)} size={44} />
        <span>
          <b>{applicantName(app)}</b>
          <small>
            {mode === 'allocate' ? 'Paid for ' : ''}
            {programmeNameOf(app)}
          </small>
        </span>
      </div>

      {cohortsQ.isLoading ? (
        <Loader size="sm" label="Loading open cohorts…" />
      ) : cohortsQ.isError ? (
        <div className="callout bad">
          <Ic name="circle-alert" />
          <span>{(cohortsQ.error as Error)?.message || 'Unable to load open cohorts.'}</span>
        </div>
      ) : opts.length ? (
        <>
          {errMsg && (
            <div className="callout bad" style={{ marginBottom: 14 }}>
              <Ic name="circle-alert" />
              <span>{errMsg}</span>
            </div>
          )}
          <div className="fld">
            <label>{mode === 'allocate' ? 'Cohort' : 'Preferred cohort'}</label>
            <CustomDropdown
              value={cohortId}
              options={opts.map((c) => ({
                v: c.id,
                l: c.name,
                r: `${cohortSeatsLeft(c)} seats left`,
              }))}
              onChange={setCohortId}
              placeholder="Choose a cohort"
            />
          </div>
          {selectedCohort && (
            <div className="callout">
              <Ic name="info" />
              <span>
                {selectedCohort.name}
                {selectedCohort.mode ? ` · ${selectedCohort.mode}` : ''}
                {selectedCohort.start_date
                  ? ` · starts ${fD(safeDate(selectedCohort.start_date))}`
                  : ''}
                {` · ${cohortSeatsLeft(selectedCohort)} seats left`}
              </span>
            </div>
          )}
          <div className="mf">
            <button
              type="button"
              className="btn btn-line"
              onClick={closeOverlays}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-brand"
              onClick={handleSubmit}
              disabled={isSubmitting}
            >
              {isSubmitting
                ? mode === 'allocate'
                  ? 'Allocating…'
                  : 'Updating…'
                : mode === 'allocate'
                ? 'Allocate student'
                : 'Save cohort'}
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="callout warn">
            <Ic name="triangle-alert" />
            <span>
              There is no open cohort with seats for {programmeNameOf(app)}. Create one first.
            </span>
          </div>
          <div className="mf">
            <button type="button" className="btn btn-line" onClick={closeOverlays}>
              Close
            </button>
            <button
              type="button"
              className="btn btn-brand"
              onClick={() =>
                openModal('Create a cohort', () => <NewCohortModal defaultProg={progId} />)
              }
            >
              Create a cohort
            </button>
          </div>
        </>
      )}
    </>
  );
}

function CashPaymentModal({ app }: { app: AdmissionApplication }) {
  const { user } = useAuth();
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const defaultFee = feeOf(app);
  const [amount, setAmount] = useState(defaultFee.toFixed(2));
  const [note, setNote] = useState('Paid at front desk');
  const [collectedBy, setCollectedBy] = useState(user?.id || '');
  const [errMsg, setErrMsg] = useState('');
  const [fieldErrs, setFieldErrs] = useState<Record<string, string[]>>({});

  const staffQ = useStaffOptionsQuery();
  const collectCashMut = useCollectCashMutation();
  const staffList = staffQ.data?.data || [];

  const handleSave = async () => {
    setErrMsg('');
    setFieldErrs({});

    const parsed = Number(amount);
    if (!amount.trim() || Number.isNaN(parsed) || parsed <= 0) {
      setFieldErrs({ amount: ['Enter a valid amount in Naira.'] });
      return;
    }

    try {
      await collectCashMut.mutateAsync({
        applicationId: app.id,
        payload: {
          amount: parsed.toFixed(2),
          note: note.trim() || undefined,
          collected_by: collectedBy || undefined,
        },
      });
      closeOverlays();
      toast(`${applicantName(app)} paid by cash — moved to the allocation queue`);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrMsg(err.message);
        setFieldErrs(err.errors);
      } else {
        setErrMsg('Unable to record cash payment. Please try again.');
      }
    }
  };

  return (
    <>
      <div className="pc big">
        <Av name={applicantName(app)} size={44} />
        <span>
          <b>{applicantName(app)}</b>
          <small>{programmeNameOf(app)}</small>
        </span>
      </div>

      {errMsg && (
        <div className="callout bad" style={{ marginBottom: 14 }}>
          <Ic name="circle-alert" />
          <span>{errMsg}</span>
        </div>
      )}

      <dl className="kvl">
        <div>
          <dt>Course fee</dt>
          <dd>{ngn(defaultFee)}</dd>
        </div>
        <div>
          <dt>Amount to collect</dt>
          <dd>
            <b>{ngn(Number(amount) || 0)}</b>
          </dd>
        </div>
      </dl>

      <div className="fld">
        <label htmlFor="cash-amt">Amount received (NGN)</label>
        <input
          id="cash-amt"
          type="number"
          step="0.01"
          min="0"
          className="inp"
          value={amount}
          onChange={(ev) => setAmount(ev.target.value)}
          disabled={collectCashMut.isPending}
        />
        {fieldErrs.amount?.[0] && <span className="emsg">{fieldErrs.amount[0]}</span>}
      </div>

      <div className="fld">
        <label>Collected by</label>
        <CustomDropdown
          value={collectedBy}
          options={
            staffList.length
              ? staffList.map((u) => ({
                  v: u.id,
                  l: u.name,
                  r: u.role || (u.roles?.length ? formatRoleLabel(u.roles) : undefined),
                }))
              : user
              ? [{ v: user.id, l: user.name, r: formatRoleLabel(user.roles) }]
              : []
          }
          onChange={setCollectedBy}
          placeholder={staffQ.isLoading ? 'Loading staff…' : 'Select staff member'}
        />
        {fieldErrs.collected_by?.[0] && <span className="emsg">{fieldErrs.collected_by[0]}</span>}
      </div>

      <div className="fld">
        <label htmlFor="cash-note">Note (optional)</label>
        <input
          id="cash-note"
          className="inp"
          placeholder="e.g. Paid at front desk"
          value={note}
          onChange={(ev) => setNote(ev.target.value)}
          disabled={collectCashMut.isPending}
        />
        {fieldErrs.note?.[0] && <span className="emsg">{fieldErrs.note[0]}</span>}
      </div>

      <div className="callout">
        <Ic name="info" />
        <span>
          Confirming here marks the fee as paid immediately — no bank reconciliation needed for
          cash.
        </span>
      </div>

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          onClick={closeOverlays}
          disabled={collectCashMut.isPending}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          onClick={handleSave}
          disabled={collectCashMut.isPending}
        >
          {collectCashMut.isPending ? 'Recording…' : 'Confirm cash received'}
        </button>
      </div>
    </>
  );
}

function ScholTestModal({ initial }: { initial?: ScholarshipTestSettings }) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const updateMut = useUpdateScholarshipTestMutation();

  const [pass, setPass] = useState(String(passMarkOf(initial)));
  const [minutes, setMinutes] = useState(String(testMinutesOf(initial)));
  const [errMsg, setErrMsg] = useState('');
  const [fieldErrs, setFieldErrs] = useState<Record<string, string[]>>({});

  const questions = initial?.questions || [];

  const handleSave = async () => {
    setErrMsg('');
    setFieldErrs({});

    const pNum = Number(pass);
    const mNum = Number(minutes);
    const nextErrs: Record<string, string[]> = {};
    if (!pass.trim() || Number.isNaN(pNum) || pNum < 1 || pNum > 100) {
      nextErrs.test_pass_mark = ['Enter a pass mark between 1 and 100.'];
    }
    if (!minutes.trim() || Number.isNaN(mNum) || mNum < 1 || mNum > 300) {
      nextErrs.test_minutes = ['Enter a time limit between 1 and 300 minutes.'];
    }
    if (Object.keys(nextErrs).length) {
      setFieldErrs(nextErrs);
      return;
    }

    try {
      await updateMut.mutateAsync({
        test_pass_mark: Math.round(pNum),
        test_minutes: Math.round(mNum),
      });
      closeOverlays();
      toast('Aptitude test settings saved');
    } catch (err) {
      if (err instanceof ApiError) {
        setErrMsg(err.message);
        setFieldErrs(err.errors);
      } else {
        setErrMsg('Unable to update test settings. Please try again.');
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

      <div className="fgrid">
        <div className="fld">
          <label htmlFor="st-pass">Pass mark (%)</label>
          <input
            id="st-pass"
            type="number"
            min="1"
            max="100"
            className="inp"
            value={pass}
            onChange={(e) => setPass(e.target.value)}
            disabled={updateMut.isPending}
          />
          {fieldErrs.test_pass_mark?.[0] && (
            <span className="emsg">{fieldErrs.test_pass_mark[0]}</span>
          )}
        </div>
        <div className="fld">
          <label htmlFor="st-mins">Time limit (minutes)</label>
          <input
            id="st-mins"
            type="number"
            min="1"
            max="300"
            className="inp"
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
            disabled={updateMut.isPending}
          />
          {fieldErrs.test_minutes?.[0] && (
            <span className="emsg">{fieldErrs.test_minutes[0]}</span>
          )}
        </div>
      </div>

      <div className="callout">
        <Ic name="info" />
        <span>
          Adjust pass mark and timing here for every scholarship applicant sitting the aptitude
          test.
        </span>
      </div>

      {questions.length > 0 && (
        <ol className="mods-e" style={{ marginTop: 12 }}>
          {questions.map((q, i) => (
            <li key={q.id ?? i}>
              <span className="mi">{i + 1}</span>
              <span style={{ flex: 1 }}>{q.question || q.q || ''}</span>
            </li>
          ))}
        </ol>
      )}

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          onClick={closeOverlays}
          disabled={updateMut.isPending}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          onClick={handleSave}
          disabled={updateMut.isPending}
        >
          {updateMut.isPending ? 'Saving…' : 'Save'}
        </button>
      </div>
    </>
  );
}

function RecordScoreModal({
  app,
  passMark,
}: {
  app: ScholarshipApplication;
  passMark: number;
}) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const scoreMut = useRecordScholarshipScoreMutation();

  const [score, setScore] = useState(
    scholScoreOf(app) !== null ? String(scholScoreOf(app)) : '',
  );
  const [err, setErr] = useState('');

  const handleSave = async () => {
    setErr('');
    const sc = Number(score);
    if (score.trim() === '' || Number.isNaN(sc) || sc < 0 || sc > 100) {
      setErr('Enter a score from 0 to 100');
      return;
    }

    try {
      await scoreMut.mutateAsync({ id: app.id, score: Math.round(sc) });
      const passed = Math.round(sc) >= passMark;
      closeOverlays();
      toast(
        passed
          ? `${scholApplicantName(app)} scored ${Math.round(sc)}% — test passed`
          : `${scholApplicantName(app)} scored ${Math.round(sc)}% — below ${passMark}% pass mark`,
      );
    } catch (e) {
      if (e instanceof ApiError) {
        setErr(e.errors.score?.[0] || e.message);
      } else {
        setErr('Unable to record test score. Please try again.');
      }
    }
  };

  return (
    <>
      <div className="pc big">
        <Av name={scholApplicantName(app)} size={44} />
        <span>
          <b>{scholApplicantName(app)}</b>
          <small>
            {scholNameOf(app)} · {scholProgrammeOf(app)}
          </small>
        </span>
      </div>
      <div className="fld">
        <label htmlFor="sch-score">Score out of 100 (pass mark is {passMark}%)</label>
        <input
          id="sch-score"
          type="number"
          min="0"
          max="100"
          className="inp"
          value={score}
          onChange={(e) => setScore(e.target.value)}
          disabled={scoreMut.isPending}
        />
        {err && <span className="emsg">{err}</span>}
      </div>
      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          onClick={closeOverlays}
          disabled={scoreMut.isPending}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          onClick={handleSave}
          disabled={scoreMut.isPending}
        >
          {scoreMut.isPending ? 'Saving…' : 'Save score'}
        </button>
      </div>
    </>
  );
}

function AwardOrDeclineModal({
  app,
  mode,
}: {
  app: ScholarshipApplication;
  mode: 'award' | 'decline';
}) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const awardMut = useAwardScholarshipMutation();
  const declineMut = useDeclineScholarshipMutation();

  const [note, setNote] = useState(
    mode === 'award' ? 'Strong test result' : 'Did not meet eligibility',
  );
  const [errMsg, setErrMsg] = useState('');

  const isBusy = awardMut.isPending || declineMut.isPending;

  const handleSubmit = async () => {
    setErrMsg('');
    try {
      if (mode === 'award') {
        await awardMut.mutateAsync({ id: app.id, note: note.trim() || undefined });
        toast(`Scholarship awarded to ${scholApplicantName(app)}`);
      } else {
        await declineMut.mutateAsync({ id: app.id, note: note.trim() || undefined });
        toast(`Scholarship declined for ${scholApplicantName(app)}`);
      }
      closeOverlays();
    } catch (e) {
      if (e instanceof ApiError) {
        setErrMsg(e.errors.note?.[0] || e.message);
      } else {
        setErrMsg('Unable to complete action right now. Please try again.');
      }
    }
  };

  return (
    <>
      <div className="pc big">
        <Av name={scholApplicantName(app)} size={44} />
        <span>
          <b>{scholApplicantName(app)}</b>
          <small>
            {scholNameOf(app)} ({scholCoverageOf(app)}) · {scholProgrammeOf(app)}
          </small>
        </span>
      </div>

      {errMsg && (
        <div className="callout bad" style={{ marginBottom: 14 }}>
          <Ic name="circle-alert" />
          <span>{errMsg}</span>
        </div>
      )}

      <div className="fld">
        <label htmlFor="sch-note">Note {mode === 'decline' ? '(reason)' : '(optional)'}</label>
        <textarea
          id="sch-note"
          rows={3}
          className="inp"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          disabled={isBusy}
        />
      </div>

      <div className="mf">
        <button type="button" className="btn btn-line" onClick={closeOverlays} disabled={isBusy}>
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          onClick={handleSubmit}
          disabled={isBusy}
        >
          {isBusy
            ? mode === 'award'
              ? 'Awarding…'
              : 'Declining…'
            : mode === 'award'
            ? 'Confirm award'
            : 'Confirm decline'}
        </button>
      </div>
    </>
  );
}

function ScholarshipDetailDrawer({
  appId,
  passMark,
}: {
  appId: string;
  passMark: number;
}) {
  const { openModal } = useOverlay();
  const { toast } = useToast();
  const detailQ = useScholarshipDetailQuery(appId);
  const sendTestMut = useSendScholarshipTestMutation();

  if (detailQ.isLoading) {
    return <Loader label="Loading scholarship application…" />;
  }

  if (detailQ.isError || !detailQ.data) {
    return (
      <div className="callout bad">
        <Ic name="circle-alert" />
        <span>
          {(detailQ.error as Error)?.message || 'Unable to load scholarship application.'}
        </span>
      </div>
    );
  }

  const s = detailQ.data;
  const st = normalizeScholStatus(s.status);
  const score = scholScoreOf(s);
  const code = scholCodeOf(s);
  const email = scholApplicantEmail(s);
  const phone = scholApplicantPhone(s);
  const detailsObj = s.details || null;
  const detailEntries = detailsObj
    ? Object.entries(detailsObj).filter(
        ([, v]) => v !== null && v !== undefined && v !== '' && typeof v !== 'object',
      )
    : [];

  return (
    <>
      <div className="dh">
        <Av name={scholApplicantName(s)} size={42} />
        <div>
          <h3>{scholApplicantName(s)}</h3>
          <small>
            {scholNameOf(s)} · {scholProgrammeOf(s)}
          </small>
        </div>
        <Pill status={displayScholStatus(s.status)} />
      </div>

      <div className="dsec">
        <h5>Applicant</h5>
        <p>
          <b>{scholApplicantName(s)}</b>
          {email && (
            <>
              <br />
              <a href={`mailto:${email}`}>{email}</a>
            </>
          )}
          {phone && (
            <>
              <br />
              {phone}
            </>
          )}
        </p>
      </div>

      <div className="dsec">
        <h5>Scholarship &amp; test</h5>
        <div className="kvl">
          <div>
            <dt>Scheme</dt>
            <dd>{scholNameOf(s)}</dd>
          </div>
          <div>
            <dt>Coverage</dt>
            <dd>{scholCoverageOf(s)}</dd>
          </div>
          <div>
            <dt>Programme</dt>
            <dd>{scholProgrammeOf(s)}</dd>
          </div>
          <div>
            <dt>Test score</dt>
            <dd>{score !== null ? `${score}% (pass mark ${passMark}%)` : 'Not recorded'}</dd>
          </div>
          {code && (
            <div>
              <dt>Issued code</dt>
              <dd>{code}</dd>
            </div>
          )}
        </div>
      </div>

      {s.motivation && (
        <div className="dsec">
          <h5>Motivation</h5>
          <p>{s.motivation}</p>
        </div>
      )}

      {detailEntries.length > 0 && (
        <div className="dsec">
          <h5>Submitted details</h5>
          <div className="kvl">
            {detailEntries.map(([k, v]) => (
              <div key={k}>
                <dt>{k.replace(/[_-]+/g, ' ')}</dt>
                <dd>{String(v)}</dd>
              </div>
            ))}
          </div>
        </div>
      )}

      {s.note && (
        <div className="dsec">
          <h5>Decision note</h5>
          <p>{s.note}</p>
        </div>
      )}

      <div className="dsec">
        <h5>Actions</h5>
        <div className="row">
          {(st === 'pending' || st === 'awaiting_test') && (
            <button
              type="button"
              className="btn btn-line btn-sm"
              disabled={sendTestMut.isPending}
              onClick={async () => {
                try {
                  await sendTestMut.mutateAsync(s.id);
                  toast(`Aptitude test sent to ${scholApplicantName(s)}`);
                } catch (e) {
                  toast(
                    e instanceof ApiError ? e.message : 'Unable to send aptitude test',
                    'circle-alert',
                  );
                }
              }}
            >
              {sendTestMut.isPending
                ? 'Sending…'
                : st === 'awaiting_test'
                ? 'Resend test'
                : 'Send test'}
            </button>
          )}
          {(st === 'awaiting_test' || st === 'pending') && (
            <button
              type="button"
              className="btn btn-brand btn-sm"
              onClick={() =>
                openModal('Record aptitude test score', () => (
                  <RecordScoreModal app={s} passMark={passMark} />
                ))
              }
            >
              Record score
            </button>
          )}
          {st === 'test_passed' && (
            <button
              type="button"
              className="btn btn-brand btn-sm"
              onClick={() =>
                openModal('Award scholarship', () => <AwardOrDeclineModal app={s} mode="award" />)
              }
            >
              Award
            </button>
          )}
          {st !== 'awarded' && st !== 'declined' && (
            <button
              type="button"
              className="btn btn-line btn-sm"
              onClick={() =>
                openModal('Decline scholarship', () => (
                  <AwardOrDeclineModal app={s} mode="decline" />
                ))
              }
            >
              Decline
            </button>
          )}
        </div>
      </div>
    </>
  );
}

/* ===== Main Page ===== */

export function AdmissionsPage() {
  const { openModal, openDrawer } = useOverlay();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab') || 'queue';

  const [queueQuery, setQueueQuery] = useState('');
  const [debouncedQueueQ, setDebouncedQueueQ] = useState('');
  const [queuePage, setQueuePage] = useState(1);

  const [payQuery, setPayQuery] = useState('');
  const [debouncedPayQ, setDebouncedPayQ] = useState('');
  const [payPage, setPayPage] = useState(1);

  const [schQuery, setSchQuery] = useState('');
  const [debouncedSchQ, setDebouncedSchQ] = useState('');
  const [schStatus, setSchStatus] = useState('all');
  const [schPage, setSchPage] = useState(1);

  const [busyAction, setBusyAction] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQueueQ(queueQuery.trim()), 300);
    return () => clearTimeout(t);
  }, [queueQuery]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedPayQ(payQuery.trim()), 300);
    return () => clearTimeout(t);
  }, [payQuery]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSchQ(schQuery.trim()), 300);
    return () => clearTimeout(t);
  }, [schQuery]);

  const perPage = 10;

  const queueQ = useAllocationQueueQuery({
    page: queuePage,
    per_page: perPage,
    q: debouncedQueueQ || undefined,
    sort: '-created_at',
  });

  const awaitingPayQ = useAwaitingPaymentQuery({
    page: payPage,
    per_page: perPage,
    q: debouncedPayQ || undefined,
    sort: '-created_at',
  });

  const scholListQ = useScholarshipApplicationsQuery({
    page: schPage,
    per_page: perPage,
    q: debouncedSchQ || undefined,
    status: schStatus === 'all' ? undefined : schStatus,
    sort: '-created_at',
  });

  const scholTestQ = useScholarshipTestSettingsQuery();
  const waitlistQ = useWaitlistQuery({ page: 1, per_page: WAITLIST_PER_PAGE, q: undefined });

  const remindMut = useSendPaymentReminderMutation();
  const renewHoldMut = useRenewSeatHoldMutation();
  const markTransferMut = useMarkTransferPaidMutation();
  const sendScholTestMut = useSendScholarshipTestMutation();

  const queueRows = queueQ.data?.data || [];
  const queueMeta = queueQ.data?.meta;
  const queueTotal = queueMeta?.total ?? queueRows.length;

  const payRows = awaitingPayQ.data?.data || [];
  const payMeta = awaitingPayQ.data?.meta;
  const payTotal = payMeta?.total ?? payRows.length;

  const schRows = scholListQ.data?.data || [];
  const schMeta = scholListQ.data?.meta;
  const schTotal = schMeta?.total ?? schRows.length;

  const passMark = passMarkOf(scholTestQ.data);
  const testMins = testMinutesOf(scholTestQ.data);
  const questionsCount =
    scholTestQ.data?.questions_count ?? scholTestQ.data?.questions?.length ?? null;

  const appCell = (a: AdmissionApplication) => (
    <div className="pc">
      <Av name={applicantName(a)} size={32} />
      <span>
        <b>{applicantName(a)}</b>
        {applicantEmail(a) && <small>{applicantEmail(a)}</small>}
      </span>
    </div>
  );

  const handleRemind = async (a: AdmissionApplication) => {
    const key = `remind:${a.id}`;
    setBusyAction(key);
    try {
      await remindMut.mutateAsync(a.id);
      toast(`Payment reminder sent to ${applicantName(a)}`);
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to send payment reminder',
        'circle-alert',
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleRenewHold = async (a: AdmissionApplication) => {
    const key = `renew:${a.id}`;
    setBusyAction(key);
    try {
      await renewHoldMut.mutateAsync(a.id);
      toast(`Seat hold renewed for ${applicantName(a)}`);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to renew seat hold', 'circle-alert');
    } finally {
      setBusyAction(null);
    }
  };

  const handleMarkTransferPaid = async (a: AdmissionApplication) => {
    const key = `transfer:${a.id}`;
    setBusyAction(key);
    try {
      await markTransferMut.mutateAsync(a.id);
      toast(`${applicantName(a)} marked as paid — moved to allocation queue`);
    } catch (err) {
      if (err instanceof ApiError) {
        toast(err.message, 'triangle-alert');
      } else {
        toast('Unable to mark transfer as paid', 'circle-alert');
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleSendScholTest = async (s: ScholarshipApplication) => {
    const key = `sch-test:${s.id}`;
    setBusyAction(key);
    try {
      await sendScholTestMut.mutateAsync(s.id);
      toast(`Aptitude test sent to ${scholApplicantName(s)}`);
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to send aptitude test',
        'circle-alert',
      );
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Admissions and allocation"
        sub="Review applicants, confirm cohorts and manage seats."
      />

      <TabsBar
        tabs={[
          { id: 'queue', label: 'Awaiting allocation', count: queueQ.isLoading ? undefined : queueTotal },
          { id: 'pay', label: 'Awaiting payment', count: awaitingPayQ.isLoading ? undefined : payTotal },
          {
            id: 'sch',
            label: 'Scholarships',
            count: scholListQ.isLoading ? undefined : schTotal,
          },
          {
            id: 'wait',
            label: 'Waitlist',
            count: waitlistQ.data?.meta?.total ?? waitlistQ.data?.data?.length,
          },
        ]}
        active={tab}
        onChange={(t) => setSearchParams({ tab: t })}
      />

      {tab === 'queue' && (
        <>
          <div className="toolbar">
            <SearchBox
              value={queueQuery}
              onChange={(v) => {
                setQueueQuery(v);
                setQueuePage(1);
              }}
              placeholder="Search paid students"
            />
            <span className="muted">
              {queueQ.isLoading ? 'Loading…' : `${queueTotal} waiting`}
            </span>
          </div>

          {queueQ.isError && (
            <div className="callout bad" style={{ marginBottom: 16 }}>
              <Ic name="circle-alert" />
              <span>{(queueQ.error as Error)?.message || 'Unable to load allocation queue.'}</span>
              <button
                type="button"
                className="btn btn-line btn-sm"
                style={{ marginLeft: 'auto' }}
                onClick={() => queueQ.refetch()}
              >
                Retry
              </button>
            </div>
          )}

          <Card title="Paid students waiting for a cohort">
            {queueQ.isLoading ? (
              <Loader label="Loading allocation queue…" />
            ) : queueRows.length ? (
              <>
                <DataTable
                  rows={queueRows}
                  rowKey={(a) => a.id}
                  emptyTitle="Nobody is waiting"
                  emptyText="Paid students appear here until they are allocated to a cohort."
                  emptyIcon="circle-check"
                  cols={[
                    { header: 'Student', className: 'col-user', render: appCell },
                    {
                      header: 'Programme',
                      className: 'nowrap',
                      render: (a) => programmeNameOf(a),
                    },
                    {
                      header: 'Paid',
                      className: 'nowrap',
                      render: (a) =>
                        a.paid_at
                          ? fD(safeDate(a.paid_at))
                          : a.created_at
                          ? fD(safeDate(a.created_at))
                          : 'Recently',
                    },
                    {
                      header: 'Preferred cohort',
                      className: 'nowrap',
                      render: (a) => {
                        const pref = preferredCohortNameOf(a);
                        if (pref) return pref;
                        if (typeof a.open_cohorts_count === 'number') {
                          return a.open_cohorts_count > 0 ? (
                            <span className="pl ok">{a.open_cohorts_count} open</span>
                          ) : (
                            <span className="pl warn">None open</span>
                          );
                        }
                        return <span className="muted">Not set</span>;
                      },
                    },
                    {
                      header: '',
                      className: 'ra',
                      render: (a) => (
                        <button
                          type="button"
                          className="btn btn-brand btn-sm"
                          onClick={() =>
                            openModal('Allocate to a cohort', () => (
                              <CohortActionModal app={a} mode="allocate" />
                            ))
                          }
                        >
                          Allocate
                        </button>
                      ),
                    },
                  ]}
                />
                <Pagination
                  page={queueMeta?.current_page ?? queuePage}
                  totalPages={Math.max(1, queueMeta?.last_page ?? 1)}
                  totalRows={queueTotal}
                  perPage={queueMeta?.per_page ?? perPage}
                  onPageChange={setQueuePage}
                />
              </>
            ) : (
              <EmptyState
                title="Nobody is waiting"
                text="Paid students appear here until they are allocated to a cohort."
                icon="circle-check"
              />
            )}
          </Card>
        </>
      )}

      {tab === 'pay' && (
        <>
          <div className="toolbar">
            <SearchBox
              value={payQuery}
              onChange={(v) => {
                setPayQuery(v);
                setPayPage(1);
              }}
              placeholder="Search unpaid applicants"
            />
            <span className="muted">
              {awaitingPayQ.isLoading ? 'Loading…' : `${payTotal} awaiting payment`}
            </span>
          </div>

          {awaitingPayQ.isError && (
            <div className="callout bad" style={{ marginBottom: 16 }}>
              <Ic name="circle-alert" />
              <span>
                {(awaitingPayQ.error as Error)?.message || 'Unable to load unpaid applicants.'}
              </span>
              <button
                type="button"
                className="btn btn-line btn-sm"
                style={{ marginLeft: 'auto' }}
                onClick={() => awaitingPayQ.refetch()}
              >
                Retry
              </button>
            </div>
          )}

          <Card title="Applicants who have not paid yet">
            {awaitingPayQ.isLoading ? (
              <Loader label="Loading awaiting payment…" />
            ) : payRows.length ? (
              <>
                <DataTable
                  rows={payRows}
                  rowKey={(a) => a.id}
                  emptyTitle="No unpaid applicants"
                  cols={[
                    { header: 'Applicant', className: 'col-user', render: appCell },
                    {
                      header: 'Programme',
                      className: 'nowrap',
                      render: (a) => (
                        <>
                          <div>{programmeNameOf(a)}</div>
                          {preferredCohortNameOf(a) && (
                            <small className="sub">{preferredCohortNameOf(a)}</small>
                          )}
                        </>
                      ),
                    },
                    {
                      header: 'Seat hold',
                      className: 'nowrap',
                      render: (a) => {
                        const mins = holdMinutesLeft(a);
                        return (
                          <span className="pl warn">
                            <Ic name="timer" />
                            {mins} min left
                          </span>
                        );
                      },
                    },
                    {
                      header: '',
                      className: 'ra',
                      render: (a) => {
                        const mins = holdMinutesLeft(a);
                        const isExpired = mins <= 0;
                        const isReminding = busyAction === `remind:${a.id}`;
                        const isRenewing = busyAction === `renew:${a.id}`;
                        const isMarking = busyAction === `transfer:${a.id}`;
                        const rowBusy = isReminding || isRenewing || isMarking;
                        return (
                          <div className="row" style={{ justifyContent: 'flex-end' }}>
                            {isExpired && (
                              <button
                                type="button"
                                className="btn btn-line btn-sm"
                                disabled={rowBusy}
                                onClick={() => handleRenewHold(a)}
                              >
                                <Ic name="timer" />
                                {isRenewing ? 'Renewing…' : 'Renew hold'}
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn btn-line btn-sm"
                              disabled={rowBusy}
                              onClick={() => handleRemind(a)}
                            >
                              {isReminding ? 'Sending…' : 'Send reminder'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-line btn-sm"
                              disabled={rowBusy}
                              onClick={() =>
                                openModal('Collect cash payment', () => (
                                  <CashPaymentModal app={a} />
                                ))
                              }
                            >
                              <Ic name="banknote" />
                              Collect cash
                            </button>
                            <button
                              type="button"
                              className="btn btn-line btn-sm"
                              disabled={rowBusy}
                              onClick={() => handleMarkTransferPaid(a)}
                            >
                              {isMarking ? 'Marking…' : 'Mark paid (transfer)'}
                            </button>
                          </div>
                        );
                      },
                    },
                  ]}
                />
                <Pagination
                  page={payMeta?.current_page ?? payPage}
                  totalPages={Math.max(1, payMeta?.last_page ?? 1)}
                  totalRows={payTotal}
                  perPage={payMeta?.per_page ?? perPage}
                  onPageChange={setPayPage}
                />
              </>
            ) : (
              <EmptyState
                title="No unpaid applicants"
                text="Applicants with pending payment windows appear here."
                icon="circle-check"
              />
            )}
          </Card>
        </>
      )}

      {tab === 'wait' && <WaitlistTab />}

      {tab === 'sch' && (
        <>
          <Card
            title="Aptitude test"
            right={
              <button
                type="button"
                className="btn btn-line btn-sm"
                onClick={() =>
                  openModal(
                    'Edit the scholarship aptitude test',
                    () => <ScholTestModal initial={scholTestQ.data} />,
                    { wide: true },
                  )
                }
              >
                <Ic name="pencil" />
                Edit test
              </button>
            }
          >
            <p className="muted" style={{ marginBottom: 12 }}>
              This is the one test every scholarship applicant sits. Admissions sends it from an
              applicant's inbox request or row action; a passing score here unlocks the Award
              button below.
            </p>
            <div className="row">
              {questionsCount !== null && (
                <span className="pl info">{questionsCount} questions</span>
              )}
              <span className="pl info">Pass mark {passMark}%</span>
              <span className="pl info">{testMins} minutes</span>
            </div>
          </Card>

          <ChipsBar
            chips={[
              { id: 'all', label: 'All' },
              { id: 'awaiting_test', label: 'Awaiting test' },
              { id: 'test_passed', label: 'Test passed' },
              { id: 'awarded', label: 'Awarded' },
              { id: 'declined', label: 'Declined' },
            ]}
            active={schStatus}
            onChange={(next) => {
              setSchStatus(next);
              setSchPage(1);
            }}
          />

          <div className="toolbar">
            <SearchBox
              value={schQuery}
              onChange={(v) => {
                setSchQuery(v);
                setSchPage(1);
              }}
              placeholder="Search scholarship applicants"
            />
            <span className="muted">
              {scholListQ.isLoading
                ? 'Loading…'
                : `${schTotal} application${schTotal === 1 ? '' : 's'}`}
            </span>
          </div>

          {scholListQ.isError && (
            <div className="callout bad" style={{ marginBottom: 16 }}>
              <Ic name="circle-alert" />
              <span>
                {(scholListQ.error as Error)?.message ||
                  'Unable to load scholarship applications.'}
              </span>
              <button
                type="button"
                className="btn btn-line btn-sm"
                style={{ marginLeft: 'auto' }}
                onClick={() => scholListQ.refetch()}
              >
                Retry
              </button>
            </div>
          )}

          <Card title="Scholarship pipeline">
            {scholListQ.isLoading ? (
              <Loader label="Loading scholarship applications…" />
            ) : schRows.length ? (
              <>
                <DataTable
                  rows={schRows}
                  rowKey={(r) => r.id}
                  onRowClick={(r) =>
                    openDrawer('Scholarship application', () => (
                      <ScholarshipDetailDrawer appId={r.id} passMark={passMark} />
                    ))
                  }
                  cols={[
                    {
                      header: 'Applicant',
                      className: 'col-user',
                      render: (r) => (
                        <>
                          <b>{scholApplicantName(r)}</b>
                          {scholApplicantEmail(r) && (
                            <small className="sub">{scholApplicantEmail(r)}</small>
                          )}
                        </>
                      ),
                    },
                    {
                      header: 'Scholarship',
                      className: 'nowrap',
                      render: (r) => scholNameOf(r),
                    },
                    {
                      header: 'Coverage',
                      className: 'nowrap',
                      render: (r) => scholCoverageOf(r),
                    },
                    {
                      header: 'Programme',
                      className: 'nowrap',
                      render: (r) => scholProgrammeOf(r),
                    },
                    {
                      header: 'Test',
                      className: 'nowrap',
                      render: (r) => {
                        const sc = scholScoreOf(r);
                        return sc !== null ? `${sc}%` : '-';
                      },
                    },
                    {
                      header: 'Status',
                      className: 'nowrap',
                      render: (r) => <Pill status={displayScholStatus(r.status)} />,
                    },
                    {
                      header: '',
                      className: 'ra',
                      render: (r) => {
                        const st = normalizeScholStatus(r.status);
                        const code = scholCodeOf(r);
                        const isSendingTest = busyAction === `sch-test:${r.id}`;

                        if (st === 'pending') {
                          return (
                            <div
                              className="row"
                              style={{ justifyContent: 'flex-end' }}
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                className="btn btn-brand btn-sm"
                                disabled={isSendingTest}
                                onClick={() => handleSendScholTest(r)}
                              >
                                {isSendingTest ? 'Sending…' : 'Send test'}
                              </button>
                              <button
                                type="button"
                                className="btn btn-line btn-sm"
                                onClick={() =>
                                  openModal('Decline scholarship', () => (
                                    <AwardOrDeclineModal app={r} mode="decline" />
                                  ))
                                }
                              >
                                Decline
                              </button>
                            </div>
                          );
                        }

                        if (st === 'awaiting_test') {
                          return (
                            <div
                              className="row"
                              style={{ justifyContent: 'flex-end' }}
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                className="btn btn-brand btn-sm"
                                onClick={() =>
                                  openModal('Record aptitude test score', () => (
                                    <RecordScoreModal app={r} passMark={passMark} />
                                  ))
                                }
                              >
                                Record score
                              </button>
                            </div>
                          );
                        }

                        if (st === 'test_passed') {
                          return (
                            <div
                              className="row"
                              style={{ justifyContent: 'flex-end' }}
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                className="btn btn-brand btn-sm"
                                onClick={() =>
                                  openModal('Award scholarship', () => (
                                    <AwardOrDeclineModal app={r} mode="award" />
                                  ))
                                }
                              >
                                Award
                              </button>
                              <button
                                type="button"
                                className="btn btn-line btn-sm"
                                onClick={() =>
                                  openModal('Decline scholarship', () => (
                                    <AwardOrDeclineModal app={r} mode="decline" />
                                  ))
                                }
                              >
                                Decline
                              </button>
                            </div>
                          );
                        }

                        if (st === 'awarded') {
                          return code ? (
                            <span className="pl ok">
                              <Ic name="tag" />
                              {code}
                            </span>
                          ) : (
                            <span className="pl ok">Auto-admitted</span>
                          );
                        }

                        return null;
                      },
                    },
                  ]}
                />
                <Pagination
                  page={schMeta?.current_page ?? schPage}
                  totalPages={Math.max(1, schMeta?.last_page ?? 1)}
                  totalRows={schTotal}
                  perPage={schMeta?.per_page ?? perPage}
                  onPageChange={setSchPage}
                />
              </>
            ) : (
              <EmptyState
                title="No scholarship applications"
                text="Scholarship applications and test scores appear here."
                icon="award"
              />
            )}
          </Card>
        </>
      )}
    </>
  );
}
