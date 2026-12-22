import { useEffect, useMemo, useState } from 'react';
import { useOverlay } from '@/app/providers/OverlayContext';
import { useToast } from '@/app/providers/ToastContext';
import { ApiError } from '@/core/api';
import type {
  AssignStudentEnrolmentPayload,
  StudentEnrolmentItem,
  StudentItem,
} from '@/core/api/people.types';
import {
  useActivateStudentMutation,
  useAssignStudentEnrolmentMutation,
  useCohortsListQuery,
  useCreateStudentMutation,
  useDeactivateStudentMutation,
  useMoveCohortMemberMutation,
  useProgrammeOptionsQuery,
  useResetStudentPasswordMutation,
  useStudentDetailQuery,
  useStudentsListQuery,
} from '@/hooks/queries';
import { Ic } from '@/shared/components/Icon';
import { Av } from '@/shared/components/ui/Avatar';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { DataTable, Pagination, SearchBox } from '@/shared/components/ui/DataTable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { Loader } from '@/shared/components/ui/Loader';
import { Bar, Card } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ChipsBar } from '@/shared/components/ui/TabsBar';
import { ago, fD, ngn } from '@/shared/utils/format';
import { safeDate } from './generalHelpers';

/* ===== Normalization Helpers ===== */

const STUDENT_STATUS_LABELS: Record<string, string> = {
  active: 'Active',
  awaiting_allocation: 'Awaiting allocation',
  awaiting_payment: 'Awaiting payment',
  completed: 'Completed',
  deactivated: 'Deactivated',
  none: 'No enrolment',
};

function studentStatusKey(s: StudentItem): string {
  if (s.is_active === false) return 'deactivated';
  return (s.status || 'active').toLowerCase().replace(/[\s-]+/g, '_');
}

function displayStudentStatus(s: StudentItem): string {
  const key = studentStatusKey(s);
  return STUDENT_STATUS_LABELS[key] || s.status || 'Active';
}

function enrolmentsOf(s: StudentItem): StudentEnrolmentItem[] {
  if (Array.isArray(s.enrolments)) return s.enrolments;
  if (Array.isArray(s.enrollments)) return s.enrollments;
  return [];
}

function enrolmentProgName(e: StudentEnrolmentItem): string {
  if (typeof e.programme === 'string' && e.programme.trim()) return e.programme;
  if (e.programme && typeof e.programme === 'object') {
    return e.programme.name || e.programme.title || 'Programme';
  }
  return e.programme_name || 'Programme';
}

function enrolmentCohortName(e: StudentEnrolmentItem): string | null {
  if (typeof e.cohort === 'string' && e.cohort.trim()) return e.cohort;
  if (e.cohort && typeof e.cohort === 'object' && e.cohort.name) return e.cohort.name;
  return e.cohort_name || null;
}

function enrolmentCohortId(e: StudentEnrolmentItem): string | null {
  if (e.cohort_id) return e.cohort_id;
  if (e.cohort && typeof e.cohort === 'object' && e.cohort.id) return e.cohort.id;
  return null;
}

function studentProgrammesSummary(s: StudentItem): string {
  const enrols = enrolmentsOf(s);
  if (enrols.length) {
    const names = Array.from(new Set(enrols.map(enrolmentProgName).filter(Boolean)));
    if (names.length) return names.join(', ');
  }
  if (Array.isArray(s.programmes) && s.programmes.length) {
    const names = s.programmes
      .map((p) => (typeof p === 'string' ? p : p?.name || ''))
      .filter(Boolean);
    if (names.length) return names.join(', ');
  }
  return '—';
}

function studentCohortsSummary(s: StudentItem): string {
  const enrols = enrolmentsOf(s);
  if (enrols.length) {
    const names = Array.from(
      new Set(enrols.map(enrolmentCohortName).filter((n): n is string => Boolean(n))),
    );
    if (names.length) return names.join(', ');
  }
  if (Array.isArray(s.cohorts) && s.cohorts.length) {
    const names = s.cohorts
      .map((c) => (typeof c === 'string' ? c : c?.name || ''))
      .filter(Boolean);
    if (names.length) return names.join(', ');
  }
  return '—';
}

/** Must match the website's application form: the backend accepts only these exact values. */
const EDUCATION_LEVELS = [
  'Primary or secondary school student',
  'SSCE holder',
  'ND or HND',
  'University student',
  'University graduate',
  'Postgraduate',
  'Other',
];

const CURRENT_STATUSES = [
  'In school or university',
  'Graduate, looking for work',
  'Working full-time',
  'Self-employed or running a business',
  'Something else',
];

function chooseOneOptions(values: string[]) {
  return [{ v: '', l: 'Choose one' }, ...values.map((v) => ({ v, l: v }))];
}

function isUnder18(dob: string): boolean {
  if (!dob) return false;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return false;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const mDiff = now.getMonth() - birth.getMonth();
  if (mDiff < 0 || (mDiff === 0 && now.getDate() < birth.getDate())) age -= 1;
  return age < 18;
}

/* ===== Modals ===== */

export function CreateStudentModal() {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const createMut = useCreateStudentMutation();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [errMsg, setErrMsg] = useState('');
  const [fieldErrs, setFieldErrs] = useState<Record<string, string[]>>({});

  const handleSubmit = async () => {
    setErrMsg('');
    setFieldErrs({});

    const nextErrs: Record<string, string[]> = {};
    if (!name.trim()) nextErrs.name = ['Enter the student’s full name.'];
    if (!email.trim()) nextErrs.email = ['Enter an email address.'];
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrs.email = ['Enter a valid email address.'];
    }
    if (Object.keys(nextErrs).length) {
      setFieldErrs(nextErrs);
      return;
    }

    try {
      await createMut.mutateAsync({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
      });
      closeOverlays();
      toast(`${name.trim()} created — invite email sent`, 'mail');
    } catch (err) {
      if (err instanceof ApiError) {
        setErrMsg(err.message);
        setFieldErrs(err.errors);
      } else {
        setErrMsg('Unable to create student right now.');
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
          <label htmlFor="stu-name">Full name</label>
          <input
            id="stu-name"
            className="inp"
            placeholder="e.g. Adaeze Okonkwo"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={createMut.isPending}
            autoFocus
          />
          {fieldErrs.name?.[0] && <span className="emsg">{fieldErrs.name[0]}</span>}
        </div>

        <div className="fld">
          <label htmlFor="stu-email">Email address</label>
          <input
            id="stu-email"
            type="email"
            className="inp"
            placeholder="e.g. adaeze@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={createMut.isPending}
          />
          {fieldErrs.email?.[0] && <span className="emsg">{fieldErrs.email[0]}</span>}
        </div>

        <div className="fld">
          <label htmlFor="stu-phone">Phone number</label>
          <input
            id="stu-phone"
            className="inp"
            placeholder="e.g. 08031234567"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            disabled={createMut.isPending}
          />
          {fieldErrs.phone?.[0] && <span className="emsg">{fieldErrs.phone[0]}</span>}
        </div>
      </div>

      <div className="callout" style={{ marginTop: 12 }}>
        <Ic name="mail" />
        <span>
          Creating a student sends them an email invite with login instructions. You can assign
          them to a programme and cohort immediately after from their profile drawer.
        </span>
      </div>

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          onClick={closeOverlays}
          disabled={createMut.isPending}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          onClick={handleSubmit}
          disabled={createMut.isPending}
        >
          {createMut.isPending ? 'Creating…' : 'Create student'}
        </button>
      </div>
    </>
  );
}

function AssignStudentEnrolmentModal({ student }: { student: StudentItem }) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const progsQ = useProgrammeOptionsQuery(true);
  const [programmeId, setProgrammeId] = useState('');
  const [cohortId, setCohortId] = useState('');
  const [showExtra, setShowExtra] = useState(false);

  const [startingPoint, setStartingPoint] = useState('Beginner');
  const [gender, setGender] = useState('');
  const [dob, setDob] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [phone, setPhone] = useState(student.phone || '');
  const [whatsapp, setWhatsapp] = useState(student.phone || '');
  const [stateVal, setStateVal] = useState('');
  const [address, setAddress] = useState('');
  const [educationLevel, setEducationLevel] = useState('');
  const [currentStatus, setCurrentStatus] = useState('');
  const [heardAbout, setHeardAbout] = useState('');
  const [environment, setEnvironment] = useState('inperson');
  const [consent, setConsent] = useState(true);

  const [errMsg, setErrMsg] = useState('');
  const [fieldErrs, setFieldErrs] = useState<Record<string, string[]>>({});

  const cohortsQ = useCohortsListQuery(
    { per_page: 100, programme_id: programmeId || undefined, sort: 'name' },
    Boolean(programmeId),
  );
  const assignMut = useAssignStudentEnrolmentMutation();

  const progOptions = useMemo(
    () => (progsQ.data?.data || []).map((p) => ({ v: p.id, l: p.name || p.title || 'Programme' })),
    [progsQ.data],
  );

  const cohortOptions = useMemo(
    () => [
      { v: '', l: 'Assign cohort later', r: undefined as string | undefined },
      ...(cohortsQ.data?.data || [])
        .filter((c) => {
          const st = (c.status || '').toLowerCase();
          return st === 'open' || st === 'running';
        })
        .map((c) => {
          const cap = c.capacity ?? c.seats_total ?? 0;
          const left =
            typeof c.seats_left === 'number'
              ? c.seats_left
              : Math.max(0, cap - (c.seats_taken ?? c.enrolled_count ?? 0));
          return { v: c.id, l: c.name, r: `${left} seats left` };
        }),
    ],
    [cohortsQ.data],
  );

  const minor = isUnder18(dob);

  const handleSubmit = async () => {
    setErrMsg('');
    setFieldErrs({});
    if (!programmeId) {
      setFieldErrs({ programme_id: ['Choose a programme.'] });
      return;
    }

    const payload: AssignStudentEnrolmentPayload = {
      programme_id: programmeId,
      cohort_id: cohortId || null,
      consent,
    };

    if (showExtra) {
      if (startingPoint) payload.starting_point = startingPoint;
      if (gender) payload.gender = gender;
      if (dob) payload.dob = dob;
      if (guardianName.trim()) payload.guardian_name = guardianName.trim();
      if (guardianPhone.trim()) payload.guardian_phone = guardianPhone.trim();
      if (phone.trim()) payload.phone = phone.trim();
      if (whatsapp.trim()) payload.whatsapp = whatsapp.trim();
      if (stateVal.trim()) payload.state = stateVal.trim();
      if (address.trim()) payload.address = address.trim();
      if (educationLevel.trim()) payload.education_level = educationLevel.trim();
      if (currentStatus.trim()) payload.current_status = currentStatus.trim();
      if (heardAbout.trim()) payload.heard_about = heardAbout.trim();
      if (environment) payload.environment = environment;
    }

    try {
      await assignMut.mutateAsync({ studentId: student.id, payload });
      closeOverlays();
      toast(`Assigned ${student.name} to programme`);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrMsg(err.message);
        setFieldErrs(err.errors);
        // Auto-expand applicant details if backend 422 requires any of those fields
        const extraKeys = [
          'starting_point',
          'gender',
          'dob',
          'guardian_name',
          'guardian_phone',
          'phone',
          'whatsapp',
          'state',
          'address',
          'education_level',
          'current_status',
          'environment',
          'consent',
        ];
        if (extraKeys.some((k) => k in err.errors)) {
          setShowExtra(true);
        }
      } else {
        setErrMsg('Unable to assign student right now.');
      }
    }
  };

  return (
    <>
      <div className="pc big">
        <Av name={student.name} size={42} />
        <span>
          <b>{student.name}</b>
          <small>{student.email}</small>
        </span>
      </div>

      {errMsg && (
        <div className="callout bad" style={{ marginBottom: 14 }}>
          <Ic name="circle-alert" />
          <span>{errMsg}</span>
        </div>
      )}

      <div className="fgrid">
        <div className="fld">
          <label>Programme</label>
          <CustomDropdown
            value={programmeId}
            options={progOptions}
            onChange={(v) => {
              setProgrammeId(v);
              setCohortId('');
            }}
            placeholder={progsQ.isLoading ? 'Loading programmes…' : 'Choose a programme'}
          />
          {fieldErrs.programme_id?.[0] && (
            <span className="emsg">{fieldErrs.programme_id[0]}</span>
          )}
        </div>

        <div className="fld">
          <label>Cohort</label>
          <CustomDropdown
            value={cohortId}
            options={cohortOptions}
            onChange={setCohortId}
            placeholder={
              !programmeId
                ? 'Choose a programme first'
                : cohortsQ.isLoading
                ? 'Loading cohorts…'
                : 'Assign cohort later'
            }
          />
          {fieldErrs.cohort_id?.[0] && <span className="emsg">{fieldErrs.cohort_id[0]}</span>}
        </div>
      </div>

      <div className="swrow" style={{ marginTop: 12 }}>
        <div>
          <b>Include applicant profile details</b>
          <small className="sub">
            Only needed if this student has no previous application on file.
          </small>
        </div>
        <button
          type="button"
          className={`swt ${showExtra ? 'on' : ''}`}
          aria-pressed={showExtra}
          onClick={() => setShowExtra((v) => !v)}
        />
      </div>

      {showExtra && (
        <div className="fgrid" style={{ marginTop: 12 }}>
          <div className="fld">
            <label>Starting point</label>
            <CustomDropdown
              value={startingPoint}
              options={[
                { v: 'Beginner', l: 'Beginner' },
                { v: 'Advanced', l: 'Advanced' },
                { v: 'Single course', l: 'Single course' },
              ]}
              onChange={setStartingPoint}
            />
            {fieldErrs.starting_point?.[0] && (
              <span className="emsg">{fieldErrs.starting_point[0]}</span>
            )}
          </div>

          <div className="fld">
            <label>Learning environment</label>
            <CustomDropdown
              value={environment}
              options={[
                { v: 'inperson', l: 'In person' },
                { v: 'online', l: 'Online' },
                { v: 'hybrid', l: 'Hybrid' },
              ]}
              onChange={setEnvironment}
            />
            {fieldErrs.environment?.[0] && (
              <span className="emsg">{fieldErrs.environment[0]}</span>
            )}
          </div>

          <div className="fld">
            <label>Gender</label>
            <CustomDropdown
              value={gender}
              options={[
                { v: '', l: 'Select gender' },
                { v: 'Female', l: 'Female' },
                { v: 'Male', l: 'Male' },
              ]}
              onChange={setGender}
            />
            {fieldErrs.gender?.[0] && <span className="emsg">{fieldErrs.gender[0]}</span>}
          </div>

          <div className="fld">
            <label htmlFor="enr-dob">Date of birth</label>
            <input
              id="enr-dob"
              type="date"
              className="inp"
              value={dob}
              onChange={(e) => setDob(e.target.value)}
            />
            {fieldErrs.dob?.[0] && <span className="emsg">{fieldErrs.dob[0]}</span>}
          </div>

          {(minor || fieldErrs.guardian_name || fieldErrs.guardian_phone) && (
            <>
              <div className="fld">
                <label htmlFor="enr-gname">Guardian name (under 18)</label>
                <input
                  id="enr-gname"
                  className="inp"
                  value={guardianName}
                  onChange={(e) => setGuardianName(e.target.value)}
                />
                {fieldErrs.guardian_name?.[0] && (
                  <span className="emsg">{fieldErrs.guardian_name[0]}</span>
                )}
              </div>
              <div className="fld">
                <label htmlFor="enr-gphone">Guardian phone</label>
                <input
                  id="enr-gphone"
                  className="inp"
                  value={guardianPhone}
                  onChange={(e) => setGuardianPhone(e.target.value)}
                />
                {fieldErrs.guardian_phone?.[0] && (
                  <span className="emsg">{fieldErrs.guardian_phone[0]}</span>
                )}
              </div>
            </>
          )}

          <div className="fld">
            <label htmlFor="enr-phone">Phone</label>
            <input
              id="enr-phone"
              className="inp"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            {fieldErrs.phone?.[0] && <span className="emsg">{fieldErrs.phone[0]}</span>}
          </div>

          <div className="fld">
            <label htmlFor="enr-wa">WhatsApp</label>
            <input
              id="enr-wa"
              className="inp"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
            />
            {fieldErrs.whatsapp?.[0] && <span className="emsg">{fieldErrs.whatsapp[0]}</span>}
          </div>

          <div className="fld">
            <label htmlFor="enr-state">State</label>
            <input
              id="enr-state"
              className="inp"
              placeholder="e.g. Lagos, Anambra"
              value={stateVal}
              onChange={(e) => setStateVal(e.target.value)}
            />
            {fieldErrs.state?.[0] && <span className="emsg">{fieldErrs.state[0]}</span>}
          </div>

          <div className="fld">
            <label htmlFor="enr-addr">Address</label>
            <input
              id="enr-addr"
              className="inp"
              placeholder="Street address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
            {fieldErrs.address?.[0] && <span className="emsg">{fieldErrs.address[0]}</span>}
          </div>

          <div className="fld">
            <label>Education level</label>
            <CustomDropdown
              value={educationLevel}
              options={chooseOneOptions(EDUCATION_LEVELS)}
              onChange={setEducationLevel}
            />
            {fieldErrs.education_level?.[0] && (
              <span className="emsg">{fieldErrs.education_level[0]}</span>
            )}
          </div>

          <div className="fld">
            <label>Current status</label>
            <CustomDropdown
              value={currentStatus}
              options={chooseOneOptions(CURRENT_STATUSES)}
              onChange={setCurrentStatus}
            />
            {fieldErrs.current_status?.[0] && (
              <span className="emsg">{fieldErrs.current_status[0]}</span>
            )}
          </div>

          <div className="fld">
            <label htmlFor="enr-heard">How they heard about us (optional)</label>
            <input
              id="enr-heard"
              className="inp"
              value={heardAbout}
              onChange={(e) => setHeardAbout(e.target.value)}
            />
          </div>

          <div className="fld" style={{ justifyContent: 'end' }}>
            <label className="small" style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => {
                  setConsent(e.target.checked);
                  if (e.target.checked && fieldErrs.consent) {
                    setFieldErrs((prev) => {
                      const next = { ...prev };
                      delete next.consent;
                      return next;
                    });
                  }
                }}
              />
              Consent confirmed
            </label>
            {!consent && fieldErrs.consent?.[0] && (
              <span className="emsg">{fieldErrs.consent[0]}</span>
            )}
          </div>
        </div>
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
        <button
          type="button"
          className="btn btn-brand"
          onClick={handleSubmit}
          disabled={assignMut.isPending}
        >
          {assignMut.isPending ? 'Assigning…' : 'Assign'}
        </button>
      </div>
    </>
  );
}

function MoveStudentCohortModal({
  student,
  enrolment,
}: {
  student: StudentItem;
  enrolment: StudentEnrolmentItem;
}) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const currentCohortId = enrolmentCohortId(enrolment) || '';
  const currentCohortName = enrolmentCohortName(enrolment) || 'current cohort';
  const enrolmentId = enrolment.enrolment_id || enrolment.id;

  const cohortsQ = useCohortsListQuery({ per_page: 100, sort: 'name' });
  const moveMut = useMoveCohortMemberMutation();

  const targets = useMemo(
    () =>
      (cohortsQ.data?.data || []).filter((c) => {
        if (c.id === currentCohortId) return false;
        const st = (c.status || '').toLowerCase();
        return st === 'open' || st === 'running';
      }),
    [cohortsQ.data, currentCohortId],
  );

  const [targetId, setTargetId] = useState('');
  const [errMsg, setErrMsg] = useState('');

  useEffect(() => {
    if (!targetId && targets.length > 0) {
      setTargetId(targets[0].id);
    }
  }, [targetId, targets]);

  const handleMove = async () => {
    setErrMsg('');
    if (!targetId) {
      setErrMsg('Choose a destination cohort.');
      return;
    }
    try {
      await moveMut.mutateAsync({
        cohortId: currentCohortId,
        enrolmentId,
        targetCohortId: targetId,
      });
      const dest = targets.find((c) => c.id === targetId);
      closeOverlays();
      toast(dest ? `${student.name} moved to ${dest.name}` : 'Student moved');
    } catch (err) {
      setErrMsg(err instanceof ApiError ? err.message : 'Unable to move student.');
    }
  };

  return (
    <>
      <div className="pc big">
        <Av name={student.name} size={42} />
        <span>
          <b>{student.name}</b>
          <small>Currently in {currentCohortName}</small>
        </span>
      </div>

      {errMsg && (
        <div className="callout bad" style={{ marginBottom: 14 }}>
          <Ic name="circle-alert" />
          <span>{errMsg}</span>
        </div>
      )}

      {cohortsQ.isLoading ? (
        <Loader label="Loading target cohorts…" />
      ) : targets.length === 0 ? (
        <div className="callout">
          <Ic name="info" />
          <span>No other open or running cohorts are available.</span>
        </div>
      ) : (
        <div className="fld">
          <label>Move to cohort</label>
          <CustomDropdown
            value={targetId}
            options={targets.map((c) => {
              const cap = c.capacity ?? c.seats_total ?? 0;
              const left =
                typeof c.seats_left === 'number'
                  ? c.seats_left
                  : Math.max(0, cap - (c.seats_taken ?? c.enrolled_count ?? 0));
              return { v: c.id, l: c.name, r: `${left} seats left` };
            })}
            onChange={setTargetId}
          />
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
        {targets.length > 0 && (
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

function ConfirmDeactivateStudentModal({ student }: { student: StudentItem }) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const deactivateMut = useDeactivateStudentMutation();
  const [errMsg, setErrMsg] = useState('');

  const handleConfirm = async () => {
    setErrMsg('');
    try {
      await deactivateMut.mutateAsync(student.id);
      closeOverlays();
      toast(`${student.name} deactivated`);
    } catch (err) {
      setErrMsg(err instanceof ApiError ? err.message : 'Unable to deactivate student.');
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

      <div className="callout warn">
        <Ic name="circle-alert" />
        <span>
          Deactivating <b>{student.name}</b> revokes their portal login until reactivated. Their
          enrolment and payment records remain intact.
        </span>
      </div>

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          onClick={closeOverlays}
          disabled={deactivateMut.isPending}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          onClick={handleConfirm}
          disabled={deactivateMut.isPending}
        >
          {deactivateMut.isPending ? 'Deactivating…' : 'Deactivate account'}
        </button>
      </div>
    </>
  );
}

/* ===== Student Detail Drawer ===== */

function StudentDetailDrawer({ studentId }: { studentId: string }) {
  const { openModal } = useOverlay();
  const { toast } = useToast();

  const detailQ = useStudentDetailQuery(studentId);
  const resetPwMut = useResetStudentPasswordMutation();
  const activateMut = useActivateStudentMutation();

  if (detailQ.isLoading) {
    return <Loader label="Loading student profile…" />;
  }

  if (detailQ.isError) {
    return (
      <div className="callout bad">
        <Ic name="circle-alert" />
        <span>{(detailQ.error as Error)?.message || 'Unable to load student profile.'}</span>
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

  const s = detailQ.data;
  if (!s) return null;

  const enrols = enrolmentsOf(s);
  const pays = Array.isArray(s.payments) ? s.payments : [];
  const certs = Array.isArray(s.certificates) ? s.certificates : [];
  const deactivated = studentStatusKey(s) === 'deactivated';

  const handleResetPassword = async () => {
    try {
      await resetPwMut.mutateAsync(s.id);
      toast(`Password reset link sent to ${s.email}`, 'mail');
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to send password reset',
        'circle-alert',
      );
    }
  };

  const handleActivate = async () => {
    try {
      await activateMut.mutateAsync(s.id);
      toast(`${s.name} activated`);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to activate student', 'circle-alert');
    }
  };

  return (
    <>
      <div className="dh">
        <Av name={s.name} size={52} />
        <div>
          <h3>{s.name}</h3>
          <small>
            {s.email}
            {s.phone ? ` · ${s.phone}` : ''}
          </small>
        </div>
        <Pill status={displayStudentStatus(s)} />
      </div>

      <div className="dsec">
        <h5>Account</h5>
        <dl className="kvl">
          {s.created_at && (
            <div>
              <dt>Joined</dt>
              <dd>{fD(safeDate(s.created_at))}</dd>
            </div>
          )}
          <div>
            <dt>Last login</dt>
            <dd>{s.last_login_at ? ago(safeDate(s.last_login_at)) : 'Never'}</dd>
          </div>
        </dl>
      </div>

      <div className="dsec">
        <h5>Enrolments</h5>
        {enrols.length ? (
          enrols.map((e) => {
            const cohortName = enrolmentCohortName(e);
            const cohortId = enrolmentCohortId(e);
            const pct = e.progress ?? e.progress_pct;
            const statusLabel = e.status
              ? e.status.replace(/[_-]+/g, ' ').replace(/^\w/, (c) => c.toUpperCase())
              : 'Active';
            return (
              <div key={e.id} className="enr">
                <div>
                  <b>{enrolmentProgName(e)}</b>
                  <small>
                    {cohortName || 'No cohort yet'} · <Pill status={statusLabel} />
                  </small>
                </div>
                {typeof pct === 'number' && !Number.isNaN(pct) && (
                  <div className="seatc">
                    <Bar pct={Math.round(pct)} />
                    <small>{Math.round(pct)}%</small>
                  </div>
                )}
                {cohortId && (
                  <button
                    type="button"
                    className="btn btn-line btn-sm"
                    onClick={() =>
                      openModal('Move student to another cohort', () => (
                        <MoveStudentCohortModal student={s} enrolment={e} />
                      ))
                    }
                  >
                    Move
                  </button>
                )}
              </div>
            );
          })
        ) : (
          <p className="muted">No enrolments yet.</p>
        )}
      </div>

      <div className="dsec">
        <h5>Payments</h5>
        {pays.length ? (
          pays.map((p) => (
            <div key={p.id} className="enr">
              <div>
                <b>{p.amount !== undefined ? ngn(Number(p.amount) || 0) : '—'}</b>
                <small>
                  {p.reference || p.id}
                  {p.method ? ` · ${p.method}` : ''}
                  {p.paid_at || p.created_at ? ` · ${fD(safeDate(p.paid_at || p.created_at))}` : ''}
                </small>
              </div>
              {p.status && (
                <Pill
                  status={p.status.replace(/[_-]+/g, ' ').replace(/^\w/, (c) => c.toUpperCase())}
                />
              )}
            </div>
          ))
        ) : (
          <p className="muted">No payments yet.</p>
        )}
      </div>

      <div className="dsec">
        <h5>Certificates</h5>
        {certs.length ? (
          certs.map((c, idx) => {
            const progName =
              typeof c.programme === 'string'
                ? c.programme
                : c.programme?.name || c.programme_name || '';
            return (
              <div key={c.id || c.certificate_number || idx} className="enr">
                <div>
                  <b>{c.certificate_number || c.number || 'Certificate'}</b>
                  <small>
                    {progName}
                    {c.issued_at || c.created_at
                      ? ` · ${fD(safeDate(c.issued_at || c.created_at))}`
                      : ''}
                  </small>
                </div>
                {c.status && (
                  <Pill
                    status={c.status.replace(/[_-]+/g, ' ').replace(/^\w/, (ch) => ch.toUpperCase())}
                  />
                )}
              </div>
            );
          })
        ) : (
          <p className="muted">None yet.</p>
        )}
      </div>

      <div className="dsec">
        <h5>Actions</h5>
        <div className="row">
          <button
            type="button"
            className="btn btn-line btn-sm"
            onClick={() =>
              openModal(
                'Assign to a programme',
                () => <AssignStudentEnrolmentModal student={s} />,
                { wide: true },
              )
            }
          >
            <Ic name="plus" />
            Assign to programme
          </button>

          <button
            type="button"
            className="btn btn-line btn-sm"
            disabled={resetPwMut.isPending}
            onClick={handleResetPassword}
          >
            <Ic name="key-round" />
            {resetPwMut.isPending ? 'Sending…' : 'Reset password'}
          </button>

          {deactivated ? (
            <button
              type="button"
              className="btn btn-brand btn-sm"
              disabled={activateMut.isPending}
              onClick={handleActivate}
            >
              {activateMut.isPending ? 'Activating…' : 'Activate account'}
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-line btn-sm"
              onClick={() =>
                openModal('Deactivate student', () => (
                  <ConfirmDeactivateStudentModal student={s} />
                ))
              }
            >
              Deactivate account
            </button>
          )}
        </div>
      </div>
    </>
  );
}

/* ===== Main Students Tab ===== */

export function StudentsTab() {
  const { openDrawer } = useOverlay();

  const [statusFilter, setStatusFilter] = useState('all');
  const [programmeFilter, setProgrammeFilter] = useState('');
  const [cohortFilter, setCohortFilter] = useState('');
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
  const cohortsQ = useCohortsListQuery({
    per_page: 100,
    programme_id: programmeFilter || undefined,
    sort: 'name',
  });

  const listQ = useStudentsListQuery({
    page,
    per_page: perPage,
    q: debouncedQuery || undefined,
    status: statusFilter === 'all' ? undefined : statusFilter,
    programme_id: programmeFilter || undefined,
    cohort_id: cohortFilter || undefined,
    sort,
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

  const cohortOptions = useMemo(
    () => [
      { v: '', l: 'All cohorts' },
      ...(cohortsQ.data?.data || []).map((c) => ({
        v: c.id,
        l: c.name,
      })),
    ],
    [cohortsQ.data],
  );

  return (
    <>
      <ChipsBar
        chips={[
          { id: 'all', label: 'All' },
          { id: 'active', label: 'Active' },
          { id: 'awaiting_allocation', label: 'Awaiting allocation' },
          { id: 'awaiting_payment', label: 'Awaiting payment' },
          { id: 'completed', label: 'Completed' },
          { id: 'deactivated', label: 'Deactivated' },
          { id: 'none', label: 'No enrolment' },
        ]}
        active={statusFilter}
        onChange={(f) => {
          setStatusFilter(f);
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
          placeholder="Search students"
        />
        <div className="row" style={{ gap: 8 }}>
          <div style={{ minWidth: 175 }}>
            <CustomDropdown
              value={programmeFilter}
              options={programmeOptions}
              onChange={(v) => {
                setProgrammeFilter(v);
                setCohortFilter('');
                setPage(1);
              }}
              placeholder="All programmes"
            />
          </div>
          <div style={{ minWidth: 165 }}>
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
          <div style={{ minWidth: 150 }}>
            <CustomDropdown
              value={sort}
              options={[
                { v: '-created_at', l: 'Newest first' },
                { v: 'name', l: 'Name (A–Z)' },
                { v: '-name', l: 'Name (Z–A)' },
                { v: '-last_login_at', l: 'Recent login' },
              ]}
              onChange={(v) => {
                setSort(v);
                setPage(1);
              }}
            />
          </div>
          <span className="muted">
            {listQ.isLoading ? 'Loading…' : `${totalRows} student${totalRows === 1 ? '' : 's'}`}
          </span>
        </div>
      </div>

      {listQ.isError && (
        <div className="callout bad" style={{ marginBottom: 16 }}>
          <Ic name="circle-alert" />
          <span>{(listQ.error as Error)?.message || 'Unable to load students.'}</span>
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
          <Loader label="Loading students…" />
        ) : rows.length ? (
          <>
            <DataTable
              rows={rows}
              rowKey={(s) => s.id}
              onRowClick={(s) =>
                openDrawer('Student', () => <StudentDetailDrawer studentId={s.id} />)
              }
              emptyTitle="No students match"
              emptyText="Try a different filter or search."
              cols={[
                {
                  header: 'Student',
                  render: (s) => (
                    <div className="pc">
                      <Av name={s.name} size={32} />
                      <span>
                        <b>{s.name}</b>
                        <small>{s.email}</small>
                      </span>
                    </div>
                  ),
                },
                {
                  header: 'Programme',
                  render: (s) => studentProgrammesSummary(s),
                },
                {
                  header: 'Cohort',
                  render: (s) => studentCohortsSummary(s),
                },
                {
                  header: 'Status',
                  className: 'nowrap',
                  render: (s) => <Pill status={displayStudentStatus(s)} />,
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
            title="No students found"
            text="Try adjusting your filters or create a new student."
            icon="users"
          />
        )}
      </Card>
    </>
  );
}
