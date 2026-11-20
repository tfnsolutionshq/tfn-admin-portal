import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useOverlay } from '@/app/providers/OverlayContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import { COURSE_FEE } from '@/data/constants';
import {
  attPct,
  enrolledCount,
  facOfCohort,
  getCohort,
  getProg,
  getStudent,
  progTitle,
  progressOf,
  rosterOf,
  seatsLeft,
} from '@/data/selectors';
import type { Cohort } from '@/data/types';
import { Ic } from '@/shared/components/Icon';
import { SessionCard } from '@/shared/components/SessionCard';
import { Av } from '@/shared/components/ui/Avatar';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { DataTable, SearchBox } from '@/shared/components/ui/DataTable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { KpiCard } from '@/shared/components/ui/KpiCard';
import { Bar, Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ChipsBar, TabsBar } from '@/shared/components/ui/TabsBar';
import { ago, fD, fDY, ngn, uid } from '@/shared/utils/format';

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function NewCohortModal({ defaultProg }: { defaultProg?: string }) {
  const { db, updateDb, logAct } = usePlatformData();
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const [name, setName] = useState('');
  const [prog, setProg] = useState(defaultProg || '');
  const [mode, setMode] = useState<'In person' | 'Hybrid' | 'Online'>('In person');
  const [startDate, setStartDate] = useState('');
  const [cap, setCap] = useState('24');
  const [fac, setFac] = useState('');
  const [status, setStatus] = useState<'Open' | 'Draft'>('Open');
  const [errs, setErrs] = useState<Record<string, string>>({});

  const progOptions = db.progs
    .filter((p) => p.status === 'Published' || p.status === 'In review')
    .map((p) => ({ v: p.id, l: p.name }));

  const handleCreate = () => {
    const nextErrs: Record<string, string> = {};
    if (!name.trim()) nextErrs.name = 'Enter a name';
    if (!prog) nextErrs.prog = 'Choose a programme';
    if (!startDate) nextErrs.startDate = 'Choose a start date';
    if (!cap || Number(cap) < 1) nextErrs.cap = 'Enter a capacity';
    setErrs(nextErrs);
    if (Object.keys(nextErrs).length) return;

    const st = new Date(`${startDate}T09:00:00`);
    const en = new Date(st.getTime() + 84 * 86400000);
    const newCohort: Cohort = {
      id: uid('c'),
      prog,
      name: name.trim(),
      mode,
      start: st,
      end: en,
      cap: Number(cap) || 24,
      status,
      facs: fac ? [{ id: fac, role: 'Lead' }] : [],
      days: [1, 3, 5],
      hour: 10,
      dur: 2.5,
      venue: 'TFN Hub, Awka',
      wa: '',
      seed: 0,
      stage: 0,
    };
    updateDb((draft) => {
      draft.cohorts.push(newCohort);
      draft.content[newCohort.id] = (getProg(draft, newCohort.prog)?.modules || []).map(
        (t, i) => ({
          id: `${newCohort.id}-m${i}`,
          title: t,
          week: i + 1,
          due: new Date(st.getTime() + (i + 1) * 7 * 86400000),
          published: true,
          items: [],
        })
      );
    });
    logAct('Tochukwu Anyanwu', `created ${newCohort.name}`, 'layers', 'cohort');
    closeOverlays();
    toast(`${newCohort.name} created`);
  };

  return (
    <>
      <div className="fgrid">
        <div className="fld">
          <label>Cohort name</label>
          <input
            className="inp"
            placeholder="e.g. Cloud and DevOps Cohort A"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          {errs.name && <span className="emsg">{errs.name}</span>}
        </div>
        <div className="fld">
          <label>Programme</label>
          <CustomDropdown
            value={prog}
            options={progOptions}
            onChange={setProg}
            placeholder="Choose one"
          />
          {errs.prog && <span className="emsg">{errs.prog}</span>}
        </div>
        <div className="fld">
          <label>Delivery mode</label>
          <CustomDropdown
            value={mode}
            options={[
              { v: 'In person', l: 'In person' },
              { v: 'Hybrid', l: 'Hybrid' },
              { v: 'Online', l: 'Online live' },
            ]}
            onChange={(v) => setMode(v as Cohort['mode'])}
          />
        </div>
        <div className="fld">
          <label>Start date</label>
          <input
            type="date"
            className="inp"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          {errs.startDate && <span className="emsg">{errs.startDate}</span>}
        </div>
        <div className="fld">
          <label>Capacity (seats)</label>
          <input
            type="number"
            className="inp"
            value={cap}
            onChange={(e) => setCap(e.target.value)}
          />
          {errs.cap && <span className="emsg">{errs.cap}</span>}
        </div>
        <div className="fld">
          <label>Lead facilitator</label>
          <CustomDropdown
            value={fac}
            options={db.facs
              .filter((f) => f.status === 'Active')
              .map((f) => ({ v: f.id, l: f.name }))}
            onChange={setFac}
            placeholder="Assign later"
          />
        </div>
        <div className="fld">
          <label>Enrolment</label>
          <CustomDropdown
            value={status}
            options={[
              { v: 'Open', l: 'Open for enrolment' },
              { v: 'Draft', l: 'Save as draft' },
            ]}
            onChange={(v) => setStatus(v as 'Open' | 'Draft')}
          />
        </div>
      </div>
      <div className="mf">
        <button type="button" className="btn btn-line" onClick={closeOverlays}>
          Cancel
        </button>
        <button type="button" className="btn btn-brand" onClick={handleCreate}>
          Create cohort
        </button>
      </div>
    </>
  );
}

export function MoveStudentModal({ eid, currentCohortId }: { eid: string; currentCohortId: string }) {
  const { db, updateDb, logAct } = usePlatformData();
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const enrolment = db.enrols.find((x) => x.id === eid);
  const student = enrolment ? getStudent(db, enrolment.sid) : undefined;
  const targets = db.cohorts.filter(
    (c) => c.id !== currentCohortId && ['Open', 'Running'].includes(c.status) && seatsLeft(db, c) > 0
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

function AssignFacModal({ cohortId }: { cohortId: string }) {
  const { db, updateDb, logAct } = usePlatformData();
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const cohort = getCohort(db, cohortId);
  const availableFacs = db.facs.filter(
    (f) => f.status === 'Active' && !cohort?.facs.some((x) => x.id === f.id)
  );
  const [facId, setFacId] = useState(availableFacs[0]?.id || '');
  const [role, setRole] = useState('Co-facilitator');

  const handleAssign = () => {
    const fac = db.facs.find((f) => f.id === facId);
    if (!cohort || !fac) return;
    updateDb((draft) => {
      const target = draft.cohorts.find((c) => c.id === cohortId);
      if (target && !target.facs.some((f) => f.id === facId)) {
        target.facs.push({ id: facId, role });
      }
    });
    logAct('Tochukwu Anyanwu', `assigned ${fac.name} to ${cohort.name}`, 'user-check', 'cohort');
    closeOverlays();
    toast('Facilitator assigned');
  };

  return (
    <>
      <div className="fld">
        <label>Facilitator</label>
        <CustomDropdown
          value={facId}
          options={availableFacs.map((f) => ({ v: f.id, l: f.name, r: f.skills[0] }))}
          onChange={setFacId}
          placeholder="Choose a facilitator"
        />
      </div>
      <div className="fld">
        <label>Role</label>
        <CustomDropdown
          value={role}
          options={[
            { v: 'Lead', l: 'Lead' },
            { v: 'Co-facilitator', l: 'Co-facilitator' },
            { v: 'Assistant', l: 'Assistant' },
            { v: 'Mentor', l: 'Mentor' },
          ]}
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

export function CohortDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { db, updateDb, logAct } = usePlatformData();
  const { openModal } = useOverlay();
  const { toast } = useToast();
  const [tab, setTab] = useState('overview');

  const cohort = id ? getCohort(db, id) : undefined;
  if (!cohort) {
    return <EmptyState title="Cohort not found" icon="layers" />;
  }

  const roster = rosterOf(db, cohort.id);
  const sess = db.sessions.filter((s) => s.cohort === cohort.id);
  const facs = facOfCohort(db, cohort);
  const avgProgress = roster.length
    ? Math.round(
        roster.reduce(
          (a, e) => a + (e.sid === 's1' ? progressOf(db, 's1', cohort.id) : e.progress),
          0
        ) / roster.length
      )
    : 0;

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
            {progTitle(db, cohort.prog)} · {cohort.mode} · <Pill status={cohort.status} />
          </p>
        </div>
        <div className="pha">
          <Link className="btn btn-line btn-sm" to={`/admin/classrooms/${cohort.id}`}>
            <Ic name="message-square" />
            Open classroom
          </Link>
          <button
            type="button"
            className="btn btn-line btn-sm"
            onClick={() => {
              if (cohort.status === 'Running') {
                toast('A running cohort cannot be closed', 'circle-alert');
                return;
              }
              const nextStatus = cohort.status === 'Open' ? 'Draft' : 'Open';
              updateDb((draft) => {
                const target = draft.cohorts.find((c) => c.id === cohort.id);
                if (target) target.status = nextStatus;
              });
              logAct(
                'Tochukwu Anyanwu',
                `${nextStatus === 'Open' ? 'opened' : 'closed'} enrolment for ${cohort.name}`,
                'layers',
                'cohort'
              );
              toast(`Enrolment ${nextStatus === 'Open' ? 'opened' : 'closed'}`);
            }}
          >
            {cohort.status === 'Open' ? 'Close enrolment' : 'Open enrolment'}
          </button>
        </div>
      </div>

      <TabsBar
        tabs={[
          { id: 'overview', label: 'Overview' },
          { id: 'members', label: 'Members', count: roster.length },
          { id: 'schedule', label: 'Schedule', count: sess.length },
          { id: 'facs', label: 'Facilitators', count: facs.length },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === 'overview' && (
        <>
          <div className="kpis">
            <KpiCard
              label="Enrolled"
              value={enrolledCount(db, cohort)}
              sub={`of ${cohort.cap} seats`}
              icon="users"
            />
            <KpiCard
              label="Seats left"
              value={seatsLeft(db, cohort)}
              sub={cohort.status}
              icon="layers"
              tone="accent"
            />
            <KpiCard
              label="Average progress"
              value={`${avgProgress}%`}
              sub="Across the cohort"
              icon="trending-up"
            />
            <KpiCard
              label="Fee"
              value={ngn(COURSE_FEE)}
              sub="Standard course fee"
              icon="wallet"
              tone="accent"
            />
          </div>

          <div className="cols c2">
            <Card title="Schedule">
              <p>
                {cohort.days.map((d) => DOW[d]).join(', ')} at{' '}
                {String(cohort.hour).padStart(2, '0')}:00 for {cohort.dur} hours
              </p>
              <p className="muted">
                {cohort.mode} · {cohort.venue}
              </p>
              <p className="muted">
                {fDY(cohort.start)} to {fDY(cohort.end)}
              </p>
            </Card>

            <Card title="Cohort community">
              <p>
                {cohort.wa ? (
                  <a href={cohort.wa} target="_blank" rel="noopener noreferrer">
                    {cohort.wa}
                  </a>
                ) : (
                  <span className="muted">No WhatsApp link yet</span>
                )}
              </p>
              <p className="muted">Shared with students after allocation.</p>
            </Card>
          </div>
        </>
      )}

      {tab === 'members' && (
        <Card title="Members">
          <DataTable
            rows={roster}
            rowKey={(e) => e.id}
            emptyTitle="No members yet"
            emptyText="Allocate paid students to fill this cohort."
            cols={[
              {
                header: 'Student',
                render: (e) => (
                  <div className="pc">
                    <Av name={e.s.name} size={30} />
                    <span>
                      <b>{e.s.name}</b>
                      <small>{e.s.email}</small>
                    </span>
                  </div>
                ),
              },
              {
                header: 'Progress',
                render: (e) => {
                  const p = e.sid === 's1' ? progressOf(db, 's1', cohort.id) : e.progress;
                  return (
                    <div className="seatc">
                      <Bar pct={p} />
                      <small>{p}%</small>
                    </div>
                  );
                },
              },
              {
                header: 'Attendance',
                render: (e) => {
                  const pct = attPct(db, e.sid, cohort.id);
                  return pct ? `${pct}%` : '-';
                },
              },
              { header: 'Last active', render: (e) => ago(e.last) },
              {
                header: '',
                className: 'ra',
                render: (e) => (
                  <button
                    type="button"
                    className="btn btn-line btn-sm"
                    onClick={() =>
                      openModal('Move student to another cohort', () => (
                        <MoveStudentModal eid={e.id} currentCohortId={cohort.id} />
                      ))
                    }
                  >
                    Move
                  </button>
                ),
              },
            ]}
          />
        </Card>
      )}

      {tab === 'schedule' && (
        <Card title="Sessions">
          {sess.length ? (
            sess.map((s) => <SessionCard key={s.id} session={s} />)
          ) : (
            <EmptyState
              title="No sessions yet"
              text="Sessions appear once the cohort is scheduled."
              icon="calendar-days"
            />
          )}
        </Card>
      )}

      {tab === 'facs' && (
        <Card
          title="Facilitators"
          right={
            <button
              type="button"
              className="btn btn-brand btn-sm"
              onClick={() =>
                openModal('Assign a facilitator', () => <AssignFacModal cohortId={cohort.id} />)
              }
            >
              <Ic name="plus" />
              Assign facilitator
            </button>
          }
        >
          <DataTable
            rows={facs}
            rowKey={(f) => f.id}
            emptyTitle="No facilitator assigned"
            emptyText="Assign a facilitator to run this cohort."
            cols={[
              {
                header: 'Name',
                render: (f) => (
                  <div className="pc">
                    <Av name={f.name} size={30} />
                    <span>
                      <b>{f.name}</b>
                      <small>{f.email}</small>
                    </span>
                  </div>
                ),
              },
              { header: 'Role', render: (f) => f.role },
              {
                header: '',
                className: 'ra',
                render: (f) => (
                  <button
                    type="button"
                    className="btn btn-line btn-sm"
                    onClick={() => {
                      updateDb((draft) => {
                        const target = draft.cohorts.find((c) => c.id === cohort.id);
                        if (target) target.facs = target.facs.filter((x) => x.id !== f.id);
                      });
                      toast('Facilitator removed from cohort');
                    }}
                  >
                    Remove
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

export function CohortsPage() {
  const { db } = usePlatformData();
  const { openModal } = useOverlay();
  const navigate = useNavigate();

  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();
  const rows = db.cohorts
    .filter((c) => filter === 'all' || c.status === filter)
    .filter((c) => !q || `${c.name} ${progTitle(db, c.prog)}`.toLowerCase().includes(q));

  return (
    <>
      <PageHeader
        title="Cohorts"
        sub="A cohort is a programme run for a group, with its own dates, facilitators and seats."
        actions={
          <button
            type="button"
            className="btn btn-brand btn-sm"
            onClick={() => openModal('Create a cohort', () => <NewCohortModal />)}
          >
            <Ic name="plus" />
            New cohort
          </button>
        }
      />

      <ChipsBar
        chips={[
          { id: 'all', label: 'All', count: db.cohorts.length },
          ...(['Running', 'Open', 'Draft'] as const).map((s) => ({
            id: s,
            label: s,
            count: db.cohorts.filter((c) => c.status === s).length,
          })),
        ]}
        active={filter}
        onChange={setFilter}
      />

      <div className="toolbar">
        <SearchBox value={query} onChange={setQuery} placeholder="Search cohorts" />
      </div>

      <Card>
        <DataTable
          rows={rows}
          rowKey={(c) => c.id}
          onRowClick={(c) => navigate(`/admin/cohorts/${c.id}`)}
          cols={[
            {
              header: 'Cohort',
              className: 'col-cohort',
              render: (c) => (
                <>
                  <b>{c.name}</b>
                  <small className="sub">{progTitle(db, c.prog)}</small>
                </>
              ),
            },
            { header: 'Mode', className: 'nowrap', render: (c) => c.mode },
            { header: 'Dates', className: 'nowrap', render: (c) => `${fD(c.start)} to ${fD(c.end)}` },
            {
              header: 'Facilitator',
              className: 'nowrap',
              render: (c) => facOfCohort(db, c).map((f) => f.name).join(', ') || 'Unassigned',
            },
            {
              header: 'Seats',
              className: 'nowrap',
              render: (c) => (
                <div className="seatc">
                  <Bar
                    pct={(enrolledCount(db, c) / c.cap) * 100}
                    tone={seatsLeft(db, c) === 0 ? 'warn' : ''}
                  />
                  <small>
                    {enrolledCount(db, c)} of {c.cap}
                  </small>
                </div>
              ),
            },
            { header: 'Status', className: 'nowrap', render: (c) => <Pill status={c.status} /> },
          ]}
        />
      </Card>
    </>
  );
}
