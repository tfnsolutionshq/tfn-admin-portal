import { useState } from 'react';
import { useOverlay } from '@/app/providers/OverlayContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import {
  cohortsOfFac,
  enrolledCount,
  getCohort,
  getFac,
  getStudent,
  openCohorts,
  progTitle,
  progressOf,
  rosterOf,
  seatsLeft,
  stuStatus,
} from '@/data/selectors';
import { Ic } from '@/shared/components/Icon';
import { Av } from '@/shared/components/ui/Avatar';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { DataTable, Pagination, SearchBox } from '@/shared/components/ui/DataTable';
import { Bar, Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ChipsBar, TabsBar } from '@/shared/components/ui/TabsBar';
import { fD, ngn, uid } from '@/shared/utils/format';

function MoveStudentModal({ eid, currentCohortId }: { eid: string; currentCohortId: string }) {
  const { db, updateDb, logAct } = usePlatformData();
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const enrolment = db.enrols.find((x) => x.id === eid);
  const student = enrolment ? getStudent(db, enrolment.sid) : undefined;
  const targets = db.cohorts.filter(
    (c) =>
      c.id !== currentCohortId &&
      ['Open', 'Running'].includes(c.status) &&
      seatsLeft(db, c) > 0,
  );
  const [targetId, setTargetId] = useState(targets[0]?.id || '');

  if (!enrolment || !student) return null;

  const handleMove = () => {
    const targetCohort = getCohort(db, targetId);
    if (!targetCohort) return;
    updateDb((draft) => {
      const e = draft.enrols.find((x) => x.id === eid);
      if (e) e.cohort = targetCohort.id;
    });
    logAct('Tochukwu Anyanwu', `moved ${student.name} to ${targetCohort.name}`, 'layers', 'cohort');
    closeOverlays();
    toast(`${student.name} moved to ${targetCohort.name}`);
  };

  return (
    <>
      <div className="pc big">
        <Av name={student.name} size={44} />
        <span>
          <b>{student.name}</b>
          <small>Currently in {getCohort(db, currentCohortId)?.name}</small>
        </span>
      </div>
      <div className="fld">
        <label>Move to</label>
        <CustomDropdown
          value={targetId}
          options={targets.map((c) => ({
            v: c.id,
            l: c.name,
            r: `${seatsLeft(db, c)} seats left`,
          }))}
          onChange={setTargetId}
        />
      </div>
      <div className="mf">
        <button type="button" className="btn btn-line" onClick={closeOverlays}>
          Cancel
        </button>
        <button type="button" className="btn btn-brand" onClick={handleMove}>
          Move student
        </button>
      </div>
    </>
  );
}

function StudentFormModal({ sid }: { sid?: string }) {
  const { db, updateDb, logAct } = usePlatformData();
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const withName = !sid;
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [prog, setProg] = useState('');
  const [cohortId, setCohortId] = useState('');
  const [errs, setErrs] = useState<Record<string, string>>({});

  const opts = prog ? openCohorts(db, prog) : [];

  const handleSubmit = () => {
    const nextErrs: Record<string, string> = {};
    if (withName && !name.trim()) nextErrs.name = 'Enter a name';
    if (withName && !email.trim()) nextErrs.email = 'Enter an email';
    if (!prog) nextErrs.prog = 'Choose a programme';
    setErrs(nextErrs);
    if (Object.keys(nextErrs).length) return;

    const cohort = cohortId ? getCohort(db, cohortId) : null;
    if (withName) {
      const newSid = `s${uid('x')}`;
      updateDb((draft) => {
        draft.students.push({
          id: newSid,
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || '-',
          gender: 'Female',
          state: 'Anambra',
          joined: new Date(),
          status: 'Active',
          points: 0,
          streak: 0,
          badges: [],
          leaderboard: true,
          talentOptIn: false,
          needsPassword: true,
        });
        draft.enrols.push({
          id: uid('e'),
          sid: newSid,
          prog,
          cohort: cohort ? cohort.id : null,
          status: cohort ? 'Active' : 'Paid',
          progress: 0,
          avg: 0,
          last: new Date(),
          paid: true,
        });
      });
      logAct(
        'Tochukwu Anyanwu',
        `created student ${name.trim()}${cohort ? ` in ${cohort.name}` : ''}`,
        'user-plus',
        'people'
      );
      closeOverlays();
      toast(`${name.trim()} created. Login details sent.`, 'mail');
    } else if (sid) {
      const student = getStudent(db, sid);
      updateDb((draft) => {
        draft.enrols.push({
          id: uid('e'),
          sid,
          prog,
          cohort: cohort ? cohort.id : null,
          status: cohort ? 'Active' : 'Paid',
          progress: 0,
          avg: 0,
          last: new Date(),
          paid: true,
        });
      });
      if (student) {
        logAct(
          'Tochukwu Anyanwu',
          `assigned ${student.name} to ${progTitle(db, prog)}${cohort ? ` (${cohort.name})` : ''}`,
          'user-plus',
          'people'
        );
      }
      closeOverlays();
      toast('Assigned');
    }
  };

  return (
    <>
      <div className="fgrid">
        {withName && (
          <>
            <div className="fld">
              <label>Full name</label>
              <input className="inp" value={name} onChange={(e) => setName(e.target.value)} />
              {errs.name && <span className="emsg">{errs.name}</span>}
            </div>
            <div className="fld">
              <label>Email address</label>
              <input
                type="email"
                className="inp"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              {errs.email && <span className="emsg">{errs.email}</span>}
            </div>
            <div className="fld">
              <label>Phone number</label>
              <input className="inp" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
          </>
        )}
        <div className="fld">
          <label>Programme</label>
          <CustomDropdown
            value={prog}
            options={db.progs
              .filter((p) => p.status === 'Published')
              .map((p) => ({ v: p.id, l: p.name }))}
            onChange={(v) => {
              setProg(v);
              setCohortId('');
            }}
          />
          {errs.prog && <span className="emsg">{errs.prog}</span>}
        </div>
        <div className="fld">
          <label>Cohort</label>
          <CustomDropdown
            value={cohortId}
            options={opts.map((c) => ({
              v: c.id,
              l: c.name,
              r: `${seatsLeft(db, c)} left`,
            }))}
            onChange={setCohortId}
            placeholder={
              prog ? (opts.length ? 'Assign later' : 'No open cohort') : 'Choose a programme first'
            }
          />
        </div>
      </div>
      <div className="mf">
        <button type="button" className="btn btn-line" onClick={closeOverlays}>
          Cancel
        </button>
        <button type="button" className="btn btn-brand" onClick={handleSubmit}>
          {withName ? 'Create student' : 'Assign'}
        </button>
      </div>
    </>
  );
}

function StudentDetailDrawer({ sid }: { sid: string }) {
  const { db, updateDb, logAct } = usePlatformData();
  const { openModal } = useOverlay();
  const { toast } = useToast();

  const s = getStudent(db, sid);
  if (!s) return null;

  const enrols = db.enrols.filter((e) => e.sid === s.id);
  const pays = db.payments.filter((p) => p.sid === s.id);
  const certs = db.certs.filter((c) => c.sid === s.id);
  const status = stuStatus(db, s);

  return (
    <>
      <div className="dh">
        <Av name={s.name} size={52} />
        <div>
          <h3>{s.name}</h3>
          <small>
            {s.email} · {s.phone}
          </small>
        </div>
        <Pill status={status} />
      </div>

      <div className="dsec">
        <h5>Enrolments</h5>
        {enrols.map((e) => {
          const pct = e.cohort
            ? e.sid === 's1'
              ? progressOf(db, e.sid, e.cohort)
              : e.progress
            : 0;
          return (
            <div key={e.id} className="enr">
              <div>
                <b>{progTitle(db, e.prog)}</b>
                <small>
                  {e.cohort ? getCohort(db, e.cohort)?.name : 'No cohort yet'} ·{' '}
                  <Pill status={e.status} />
                </small>
              </div>
              {e.cohort && (
                <div className="seatc">
                  <Bar pct={pct} />
                  <small>{pct}%</small>
                </div>
              )}
              {e.cohort && (
                <button
                  type="button"
                  className="btn btn-line btn-sm"
                  onClick={() =>
                    openModal('Move student to another cohort', () => (
                      <MoveStudentModal eid={e.id} currentCohortId={e.cohort!} />
                    ))
                  }
                >
                  Move
                </button>
              )}
            </div>
          );
        })}
      </div>

      <div className="dsec">
        <h5>Payments</h5>
        {pays.length ? (
          pays.map((p) => (
            <div key={p.id} className="enr">
              <div>
                <b>{ngn(p.amount)}</b>
                <small>
                  {p.id} · {p.method} · {fD(p.at)}
                </small>
              </div>
              <Pill status={p.status} />
            </div>
          ))
        ) : (
          <p className="muted">No payments yet.</p>
        )}
      </div>

      <div className="dsec">
        <h5>Certificates</h5>
        {certs.length ? (
          certs.map((c) => (
            <div key={c.no} className="enr">
              <div>
                <b>{c.no}</b>
                <small>
                  {progTitle(db, c.prog)} · {fD(c.issued)}
                </small>
              </div>
              <Pill status={c.status} />
            </div>
          ))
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
              openModal('Assign to a programme', () => <StudentFormModal sid={s.id} />)
            }
          >
            <Ic name="plus" />
            Assign to programme
          </button>
          <button
            type="button"
            className="btn btn-line btn-sm"
            onClick={() => {
              updateDb((draft) => {
                const target = draft.students.find((x) => x.id === s.id);
                if (target) target.needsPassword = true;
              });
              logAct('Tochukwu Anyanwu', `reset the password for ${s.name}`, 'key-round', 'people');
              toast(`A reset link was sent to ${s.email}`, 'mail');
            }}
          >
            <Ic name="key-round" />
            Reset password
          </button>
          <button
            type="button"
            className={`btn btn-sm ${s.status === 'Deactivated' ? 'btn-brand' : 'btn-line'}`}
            onClick={() => {
              const next = s.status === 'Deactivated' ? 'Active' : 'Deactivated';
              updateDb((draft) => {
                const target = draft.students.find((x) => x.id === s.id);
                if (target) target.status = next;
              });
              logAct(
                'Tochukwu Anyanwu',
                `${next === 'Active' ? 'activated' : 'deactivated'} ${s.name}`,
                'user-check',
                'people'
              );
              toast(`${s.name} ${next.toLowerCase()}`);
            }}
          >
            {s.status === 'Deactivated' ? 'Activate account' : 'Deactivate account'}
          </button>
        </div>
      </div>
    </>
  );
}

function AssignFacCohortModal({ fid }: { fid: string }) {
  const { db, updateDb, logAct } = usePlatformData();
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const fac = getFac(db, fid);
  const avail = db.cohorts.filter((c) => !c.facs.some((x) => x.id === fid));
  const [cohortId, setCohortId] = useState('');
  const [role, setRole] = useState('Co-facilitator');
  const [err, setErr] = useState('');

  if (!fac) return null;

  const handleAssign = () => {
    if (!cohortId) {
      setErr('Choose a cohort');
      return;
    }
    const c = getCohort(db, cohortId);
    if (!c) return;
    updateDb((draft) => {
      const target = draft.cohorts.find((x) => x.id === c.id);
      if (target) target.facs.push({ id: fid, role });
    });
    logAct('Tochukwu Anyanwu', `assigned ${fac.name} to ${c.name}`, 'user-plus', 'cohort');
    closeOverlays();
    toast(`Assigned to ${c.name}`);
  };

  return (
    <>
      <div className="fld">
        <label>Cohort</label>
        <CustomDropdown
          value={cohortId}
          options={avail.map((c) => ({ v: c.id, l: c.name, r: c.status }))}
          onChange={(v) => {
            setCohortId(v);
            setErr('');
          }}
        />
        {err && <span className="emsg">{err}</span>}
      </div>
      <div className="fld">
        <label>Role</label>
        <CustomDropdown
          value={role}
          options={['Lead', 'Co-facilitator', 'Assistant', 'Mentor'].map((r) => ({ v: r, l: r }))}
          onChange={setRole}
        />
      </div>
      <div className="mf">
        <button type="button" className="btn btn-line" onClick={closeOverlays}>
          Cancel
        </button>
        <button type="button" className="btn btn-brand" onClick={handleAssign}>
          Assign
        </button>
      </div>
    </>
  );
}

function FacDetailDrawer({ fid }: { fid: string }) {
  const { db, updateDb, logAct } = usePlatformData();
  const { openModal } = useOverlay();
  const { toast } = useToast();

  const f = getFac(db, fid);
  if (!f) return null;

  const cs = cohortsOfFac(db, f.id);

  return (
    <>
      <div className="dh">
        <Av name={f.name} size={52} />
        <div>
          <h3>{f.name}</h3>
          <small>
            {f.email} · {f.phone}
          </small>
        </div>
        <Pill status={f.status} />
      </div>

      <div className="dsec">
        <h5>Expertise</h5>
        <div className="tagl">
          {f.skills.map((sk) => (
            <span key={sk} className="tg">
              {sk}
            </span>
          ))}
        </div>
      </div>

      <div className="dsec">
        <h5>Assigned cohorts</h5>
        {cs.length ? (
          cs.map((c) => (
            <div key={c.id} className="enr">
              <div>
                <b>{c.name}</b>
                <small>
                  {c.facs.find((x) => x.id === f.id)?.role} · {c.mode} ·{' '}
                  {db.sessions.filter((s) => s.cohort === c.id && !s.past).length} upcoming sessions
                </small>
              </div>
              <span className="pl mute">{enrolledCount(db, c)} students</span>
            </div>
          ))
        ) : (
          <p className="muted">No cohorts assigned yet.</p>
        )}
      </div>

      <div className="dsec">
        <h5>Members in their cohorts</h5>
        {cs.length ? (
          cs.map((c) => {
            const roster = rosterOf(db, c.id);
            const total = enrolledCount(db, c);
            return (
              <p key={c.id} className="mem">
                <b>{c.name}:</b>{' '}
                {roster
                  .slice(0, 8)
                  .map((e) => e.s.name)
                  .join(', ')}
                {total > 8 ? ` and ${total - 8} more` : ''}
              </p>
            );
          })
        ) : (
          <p className="muted">-</p>
        )}
      </div>

      <div className="dsec">
        <h5>Actions</h5>
        <div className="row">
          <button
            type="button"
            className="btn btn-line btn-sm"
            onClick={() => openModal('Assign to a cohort', () => <AssignFacCohortModal fid={f.id} />)}
          >
            <Ic name="plus" />
            Assign to a cohort
          </button>
          <button
            type="button"
            className={`btn btn-sm ${f.status === 'Active' ? 'btn-line' : 'btn-brand'}`}
            onClick={() => {
              const next = f.status === 'Active' ? 'Deactivated' : 'Active';
              updateDb((draft) => {
                const target = draft.facs.find((x) => x.id === f.id);
                if (target) target.status = next;
                if (next === 'Deactivated') {
                  draft.cohorts.forEach((c) => {
                    c.facs = c.facs.filter((x) => x.id !== f.id);
                  });
                }
              });
              logAct(
                'Tochukwu Anyanwu',
                `${next === 'Active' ? 'activated' : 'deactivated'} facilitator ${f.name}`,
                'user-check',
                'people'
              );
              toast(
                next === 'Active'
                  ? `${f.name} activated`
                  : `${f.name} deactivated. Their cohorts are now unassigned.`
              );
            }}
          >
            {f.status === 'Active' ? 'Deactivate' : 'Activate'}
          </button>
        </div>
      </div>
    </>
  );
}

function InviteFacModal() {
  const { updateDb, logAct } = usePlatformData();
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [skills, setSkills] = useState('');
  const [errs, setErrs] = useState<{ name?: string; email?: string }>({});

  const handleSave = () => {
    const nextErrs: { name?: string; email?: string } = {};
    if (!name.trim()) nextErrs.name = 'Enter a name';
    if (!email.trim()) nextErrs.email = 'Enter an email';
    setErrs(nextErrs);
    if (Object.keys(nextErrs).length) return;

    updateDb((draft) => {
      draft.facs.push({
        id: uid('f'),
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || '-',
        status: 'Active',
        skills: (skills || 'General')
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean),
      });
    });
    logAct('Tochukwu Anyanwu', `invited facilitator ${name.trim()}`, 'user-plus', 'people');
    closeOverlays();
    toast('Invitation sent', 'mail');
  };

  return (
    <>
      <div className="fgrid">
        <div className="fld">
          <label>Full name</label>
          <input className="inp" value={name} onChange={(e) => setName(e.target.value)} />
          {errs.name && <span className="emsg">{errs.name}</span>}
        </div>
        <div className="fld">
          <label>Email address</label>
          <input
            type="email"
            className="inp"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {errs.email && <span className="emsg">{errs.email}</span>}
        </div>
        <div className="fld">
          <label>Phone number</label>
          <input className="inp" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div className="fld">
          <label>Expertise</label>
          <input
            className="inp"
            placeholder="e.g. Cloud, DevOps"
            value={skills}
            onChange={(e) => setSkills(e.target.value)}
          />
        </div>
      </div>
      <p className="muted small" style={{ marginTop: 10 }}>
        They receive an invitation to set up their account and see their cohorts.
      </p>
      <div className="mf">
        <button type="button" className="btn btn-line" onClick={closeOverlays}>
          Cancel
        </button>
        <button type="button" className="btn btn-brand" onClick={handleSave}>
          Send invitation
        </button>
      </div>
    </>
  );
}

function InviteStaffModal() {
  const { updateDb } = usePlatformData();
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Admissions officer');
  const [errs, setErrs] = useState<{ name?: string; email?: string }>({});

  const handleSave = () => {
    const nextErrs: { name?: string; email?: string } = {};
    if (!name.trim()) nextErrs.name = 'Enter a name';
    if (!email.trim()) nextErrs.email = 'Enter an email';
    setErrs(nextErrs);
    if (Object.keys(nextErrs).length) return;

    updateDb((draft) => {
      draft.staff.push({
        id: uid('u'),
        name: name.trim(),
        role,
        email: email.trim(),
        status: 'Active',
      });
    });
    closeOverlays();
    toast('Staff invited', 'mail');
  };

  return (
    <>
      <div className="fgrid">
        <div className="fld">
          <label>Full name</label>
          <input className="inp" value={name} onChange={(e) => setName(e.target.value)} />
          {errs.name && <span className="emsg">{errs.name}</span>}
        </div>
        <div className="fld">
          <label>Email address</label>
          <input
            type="email"
            className="inp"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {errs.email && <span className="emsg">{errs.email}</span>}
        </div>
        <div className="fld">
          <label>Role</label>
          <CustomDropdown
            value={role}
            options={[
              'Admissions officer',
              'Finance officer',
              'Content editor',
              'Hub manager',
              'Support agent',
            ].map((r) => ({ v: r, l: r }))}
            onChange={setRole}
          />
        </div>
      </div>
      <div className="mf">
        <button type="button" className="btn btn-line" onClick={closeOverlays}>
          Cancel
        </button>
        <button type="button" className="btn btn-brand" onClick={handleSave}>
          Send invitation
        </button>
      </div>
    </>
  );
}

export function PeoplePage() {
  const { db, updateDb } = usePlatformData();
  const { openDrawer, openModal } = useOverlay();

  const [tab, setTab] = useState('stu');
  const [stuFilter, setStuFilter] = useState('all');
  const [stuQuery, setStuQuery] = useState('');
  const [stuPage, setStuPage] = useState(1);

  const countStatus = (k: string) =>
    db.students.filter((s) => k === 'all' || stuStatus(db, s) === k).length;

  const q = stuQuery.trim().toLowerCase();
  const filteredStudents = db.students
    .filter((s) => stuFilter === 'all' || stuStatus(db, s) === stuFilter)
    .filter((s) => !q || `${s.name} ${s.email}`.toLowerCase().includes(q));

  const perPage = 12;
  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / perPage));
  const safePage = Math.min(stuPage, totalPages);
  const pageStudents = filteredStudents.slice((safePage - 1) * perPage, safePage * perPage);

  return (
    <>
      <PageHeader
        title="People"
        sub="Manage students, facilitators and staff."
        actions={
          <button
            type="button"
            className="btn btn-brand btn-sm"
            onClick={() => {
              if (tab === 'stu') openModal('New student', () => <StudentFormModal />);
              else if (tab === 'fac') openModal('Invite a facilitator', () => <InviteFacModal />);
              else openModal('Invite staff', () => <InviteStaffModal />);
            }}
          >
            <Ic name="plus" />
            {tab === 'stu' ? 'New student' : tab === 'fac' ? 'Invite facilitator' : 'Invite staff'}
          </button>
        }
      />

      <TabsBar
        tabs={[
          { id: 'stu', label: 'Students', count: db.students.length },
          { id: 'fac', label: 'Facilitators', count: db.facs.length },
          { id: 'staff', label: 'Staff', count: db.staff.length },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === 'stu' && (
        <>
          <ChipsBar
            chips={[
              { id: 'all', label: 'All', count: countStatus('all') },
              ...(
                [
                  'Active',
                  'Awaiting allocation',
                  'Awaiting payment',
                  'Completed',
                  'Deactivated',
                ] as const
              ).map((k) => ({ id: k, label: k, count: countStatus(k) })),
            ]}
            active={stuFilter}
            onChange={(f) => {
              setStuFilter(f);
              setStuPage(1);
            }}
          />
          <div className="toolbar">
            <SearchBox
              value={stuQuery}
              onChange={(v) => {
                setStuQuery(v);
                setStuPage(1);
              }}
              placeholder="Search students"
            />
          </div>
          <Card>
            <DataTable
              rows={pageStudents}
              rowKey={(s) => s.id}
              onRowClick={(s) =>
                openDrawer('Student', () => <StudentDetailDrawer sid={s.id} />)
              }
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
                  render: (s) =>
                    db.enrols
                      .filter((e) => e.sid === s.id && e.status !== 'Withdrawn')
                      .map((e) => progTitle(db, e.prog))
                      .join(', ') || '-',
                },
                {
                  header: 'Cohort',
                  render: (s) =>
                    db.enrols
                      .filter((e) => e.sid === s.id && e.cohort)
                      .map((e) => getCohort(db, e.cohort!)?.name)
                      .filter(Boolean)
                      .join(', ') || '-',
                },
                { header: 'Status', render: (s) => <Pill status={stuStatus(db, s)} /> },
              ]}
            />
            <Pagination
              page={safePage}
              totalPages={totalPages}
              totalRows={filteredStudents.length}
              perPage={perPage}
              onPageChange={setStuPage}
            />
          </Card>
        </>
      )}

      {tab === 'fac' && (
        <Card>
          <DataTable
            rows={db.facs}
            rowKey={(f) => f.id}
            onRowClick={(f) => openDrawer('Facilitator', () => <FacDetailDrawer fid={f.id} />)}
            cols={[
              {
                header: 'Facilitator',
                render: (f) => (
                  <div className="pc">
                    <Av name={f.name} size={32} />
                    <span>
                      <b>{f.name}</b>
                      <small>{f.email}</small>
                    </span>
                  </div>
                ),
              },
              { header: 'Expertise', render: (f) => f.skills.join(', ') },
              { header: 'Cohorts', render: (f) => cohortsOfFac(db, f.id).length },
              {
                header: 'Students',
                render: (f) =>
                  cohortsOfFac(db, f.id).reduce((a, c) => a + enrolledCount(db, c), 0),
              },
              { header: 'Status', render: (f) => <Pill status={f.status} /> },
            ]}
          />
        </Card>
      )}

      {tab === 'staff' && (
        <Card>
          <DataTable
            rows={db.staff}
            rowKey={(u) => u.id}
            cols={[
              {
                header: 'Name',
                render: (u) => (
                  <div className="pc">
                    <Av name={u.name} size={32} />
                    <span>
                      <b>{u.name}</b>
                      <small>{u.email}</small>
                    </span>
                  </div>
                ),
              },
              { header: 'Role', render: (u) => u.role },
              { header: 'Status', render: (u) => <Pill status={u.status} /> },
              {
                header: '',
                className: 'ra',
                render: (u) =>
                  u.id === 'u1' ? null : (
                    <button
                      type="button"
                      className="btn btn-line btn-sm"
                      onClick={() => {
                        const next = u.status === 'Deactivated' ? 'Active' : 'Deactivated';
                        updateDb((draft) => {
                          const target = draft.staff.find((x) => x.id === u.id);
                          if (target) target.status = next;
                        });
                      }}
                    >
                      {u.status === 'Active' ? 'Deactivate' : 'Activate'}
                    </button>
                  ),
              },
            ]}
          />
        </Card>
      )}
    </>
  );
}
