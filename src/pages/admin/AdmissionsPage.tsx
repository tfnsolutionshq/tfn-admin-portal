import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useOverlay } from '@/app/providers/OverlayContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import { COURSE_FEE, SCHOLS } from '@/data/constants';
import {
  getCohort,
  getStudent,
  openCohorts,
  progTitle,
  queueOf,
  seatsLeft,
} from '@/data/selectors';
import type { Enrolment } from '@/data/types';
import { Ic } from '@/shared/components/Icon';
import { Av } from '@/shared/components/ui/Avatar';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { DataTable } from '@/shared/components/ui/DataTable';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { TabsBar } from '@/shared/components/ui/TabsBar';
import { covShort, fD, ngn } from '@/shared/utils/format';
import { NewCohortModal } from './CohortsPage';

function AllocateModal({ eid }: { eid: string }) {
  const { db, updateDb, logAct } = usePlatformData();
  const { openModal, closeOverlays } = useOverlay();
  const { toast } = useToast();

  const e = db.enrols.find((x) => x.id === eid);
  const s = e ? getStudent(db, e.sid) : undefined;
  const opts = e ? openCohorts(db, e.prog) : [];
  const [cohortId, setCohortId] = useState(opts[0]?.id || '');

  if (!e || !s) return null;
  const selectedCohort = cohortId ? getCohort(db, cohortId) : undefined;
  const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const handleAllocate = () => {
    const c = getCohort(db, cohortId);
    if (!c) {
      toast('Choose a cohort', 'circle-alert');
      return;
    }
    if (seatsLeft(db, c) < 1) {
      toast('That cohort is full', 'circle-alert');
      return;
    }
    updateDb((draft) => {
      const targetE = draft.enrols.find((x) => x.id === eid);
      const targetS = draft.students.find((x) => x.id === e.sid);
      if (targetE) {
        targetE.cohort = c.id;
        targetE.status = 'Active';
        targetE.last = new Date();
      }
      if (targetS) targetS.status = 'Active';
    });
    logAct('Tochukwu Anyanwu', `allocated ${s.name} to ${c.name}`, 'user-check', 'admissions');
    closeOverlays();
    toast(`${s.name} allocated to ${c.name}`);
  };

  return (
    <>
      <div className="pc big">
        <Av name={s.name} size={44} />
        <span>
          <b>{s.name}</b>
          <small>Paid for {progTitle(db, e.prog)}</small>
        </span>
      </div>

      {opts.length ? (
        <>
          <div className="fld">
            <label>Cohort</label>
            <CustomDropdown
              value={cohortId}
              options={opts.map((c) => ({
                v: c.id,
                l: c.name,
                r: `${seatsLeft(db, c)} seats left`,
              }))}
              onChange={setCohortId}
            />
          </div>
          {selectedCohort && (
            <div className="callout">
              <Ic name="info" />
              <span>
                {selectedCohort.name} · {selectedCohort.mode} · starts {fD(selectedCohort.start)} ·{' '}
                {selectedCohort.days.map((d) => DOW[d]).join(', ')}
              </span>
            </div>
          )}
          <div className="mf">
            <button type="button" className="btn btn-line" onClick={closeOverlays}>
              Cancel
            </button>
            <button type="button" className="btn btn-brand" onClick={handleAllocate}>
              Allocate student
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="callout warn">
            <Ic name="triangle-alert" />
            <span>
              There is no open cohort with seats for this programme. Create one first.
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
                openModal('Create a cohort', () => <NewCohortModal defaultProg={e.prog} />)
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

function CashPaymentModal({ eid }: { eid: string }) {
  const { db, updateDb, logAct } = usePlatformData();
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const e = db.enrols.find((x) => x.id === eid);
  const s = e ? getStudent(db, e.sid) : undefined;
  const [collectedBy, setCollectedBy] = useState('Tochukwu Anyanwu');

  if (!e || !s) return null;

  const handleSave = () => {
    updateDb((draft) => {
      const targetE = draft.enrols.find((x) => x.id === eid);
      if (targetE) {
        targetE.status = 'Paid';
        targetE.paid = true;
        targetE.hold = undefined;
      }
      draft.payments.unshift({
        id: `PAY-${3910 + draft.payments.length}`,
        sid: e.sid,
        prog: e.prog,
        amount: COURSE_FEE,
        discount: 0,
        code: '',
        method: 'Cash',
        status: 'Confirmed',
        at: new Date(),
        ref: `CASH-${Math.floor(1000 + Math.random() * 8999)}`,
      });
    });
    logAct(
      collectedBy.trim() || 'Front desk',
      `collected cash payment from ${s.name} (${ngn(COURSE_FEE)})`,
      'banknote',
      'payment'
    );
    closeOverlays();
    toast(`${s.name} paid by cash — moved to the allocation queue`);
  };

  return (
    <>
      <div className="pc big">
        <Av name={s.name} size={44} />
        <span>
          <b>{s.name}</b>
          <small>{progTitle(db, e.prog)}</small>
        </span>
      </div>
      <dl className="kvl">
        <div>
          <dt>Course fee</dt>
          <dd>{ngn(COURSE_FEE)}</dd>
        </div>
        <div>
          <dt>Amount to collect</dt>
          <dd>
            <b>{ngn(COURSE_FEE)}</b>
          </dd>
        </div>
      </dl>
      <div className="fld">
        <label>Collected by</label>
        <input
          className="inp"
          value={collectedBy}
          onChange={(ev) => setCollectedBy(ev.target.value)}
        />
      </div>
      <div className="callout">
        <Ic name="info" />
        <span>
          Confirming here marks the fee as paid immediately — no bank reconciliation needed for
          cash.
        </span>
      </div>
      <div className="mf">
        <button type="button" className="btn btn-line" onClick={closeOverlays}>
          Cancel
        </button>
        <button type="button" className="btn btn-brand" onClick={handleSave}>
          Confirm cash received
        </button>
      </div>
    </>
  );
}

function ScholTestModal() {
  const { scholTest, updateScholTest, logAct } = usePlatformData();
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const [pass, setPass] = useState(String(scholTest.pass));
  const [minutes, setMinutes] = useState(String(scholTest.minutes));

  const handleSave = () => {
    updateScholTest((prev) => ({
      ...prev,
      pass: Number(pass) || prev.pass,
      minutes: Number(minutes) || prev.minutes,
    }));
    logAct('Tochukwu Anyanwu', 'updated the scholarship aptitude test', 'clipboard-list', 'admissions');
    closeOverlays();
    toast('Test settings saved');
  };

  return (
    <>
      <div className="fgrid">
        <div className="fld">
          <label>Pass mark (%)</label>
          <input
            type="number"
            className="inp"
            value={pass}
            onChange={(e) => setPass(e.target.value)}
          />
        </div>
        <div className="fld">
          <label>Time limit (minutes)</label>
          <input
            type="number"
            className="inp"
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
          />
        </div>
      </div>
      <div className="callout">
        <Ic name="info" />
        <span>
          {scholTest.questions.length} questions are loaded. Question editing uses the same question
          bank as facilitator quizzes; adjust pass mark and timing here for every scholarship
          applicant.
        </span>
      </div>
      <ol className="mods-e" style={{ marginTop: 12 }}>
        {scholTest.questions.map((q, i) => (
          <li key={i}>
            <span className="mi">{i + 1}</span>
            <span style={{ flex: 1 }}>{q.q}</span>
          </li>
        ))}
      </ol>
      <div className="mf">
        <button type="button" className="btn btn-line" onClick={closeOverlays}>
          Cancel
        </button>
        <button type="button" className="btn btn-brand" onClick={handleSave}>
          Save
        </button>
      </div>
    </>
  );
}

function RecordScoreModal({ awardId }: { awardId: string }) {
  const { db, scholTest, updateDb, logAct } = usePlatformData();
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const award = db.awards.find((a) => a.id === awardId);
  const [score, setScore] = useState('');
  const [err, setErr] = useState('');

  if (!award) return null;
  const scheme = SCHOLS.find((s) => s.id === award.scheme);

  const handleSave = () => {
    const sc = Number(score);
    if (score === '' || Number.isNaN(sc) || sc < 0 || sc > 100) {
      setErr('Enter a score from 0 to 100');
      return;
    }
    const passed = sc >= scholTest.pass;
    updateDb((draft) => {
      const target = draft.awards.find((a) => a.id === awardId);
      if (target) {
        target.score = sc;
        target.status = passed ? 'Test passed' : 'Declined';
      }
    });
    logAct(
      'Ijeoma Okoye',
      `recorded a test score of ${sc}% for ${award.applicant} (${passed ? 'test passed' : 'declined'})`,
      'clipboard-check',
      'admissions'
    );
    closeOverlays();
    toast(passed ? `${award.applicant} passed the test` : `${award.applicant} did not meet the pass mark`);
  };

  return (
    <>
      <div className="pc big">
        <Av name={award.applicant} size={44} />
        <span>
          <b>{award.applicant}</b>
          <small>{scheme?.n}</small>
        </span>
      </div>
      <div className="fld">
        <label>Score out of 100 (pass mark is {scholTest.pass}%)</label>
        <input
          type="number"
          className="inp"
          value={score}
          onChange={(e) => setScore(e.target.value)}
        />
        {err && <span className="emsg">{err}</span>}
      </div>
      <div className="mf">
        <button type="button" className="btn btn-line" onClick={closeOverlays}>
          Cancel
        </button>
        <button type="button" className="btn btn-brand" onClick={handleSave}>
          Save score
        </button>
      </div>
    </>
  );
}

export function AdmissionsPage() {
  const { db, scholTest, updateDb, logAct } = usePlatformData();
  const { openModal } = useOverlay();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab') || 'queue';

  const q = queueOf(db);
  const pend = db.enrols.filter((e) => e.status === 'Awaiting payment');

  const stuCell = (e: Enrolment) => {
    const s = getStudent(db, e.sid);
    if (!s) return null;
    return (
      <div className="pc">
        <Av name={s.name} size={32} />
        <span>
          <b>{s.name}</b>
          <small>{s.email}</small>
        </span>
      </div>
    );
  };

  const handleAward = (awardId: string) => {
    const a = db.awards.find((x) => x.id === awardId);
    if (!a) return;
    const scheme = SCHOLS.find((s) => s.id === a.scheme)!;
    const code = `SCH-${a.scheme.toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

    updateDb((draft) => {
      const target = draft.awards.find((x) => x.id === awardId);
      if (target) {
        target.status = 'Awarded';
        target.code = scheme.pct === 100 ? null : code;
      }
      if (scheme.pct < 100) {
        draft.discounts.unshift({
          code,
          label: `${scheme.pct}% ${scheme.n} (${a.applicant})`,
          pct: scheme.pct,
          flat: 0,
          uses: 0,
          limit: 1,
          expires: null,
          status: 'Active',
          type: 'scholarship',
          scholarship: a.scheme,
          owner: a.email || null,
        });
      }
    });
    logAct('Ijeoma Okoye', `awarded ${scheme.n} (${covShort(scheme)}) to ${a.applicant}`, 'award', 'admissions');
    toast(
      scheme.pct === 100
        ? `100% scholarship awarded to ${a.applicant}`
        : `Code ${code} (${scheme.pct}% off) issued to ${a.applicant}`
    );
  };

  const handleDeclineAward = (awardId: string) => {
    const a = db.awards.find((x) => x.id === awardId);
    if (!a) return;
    updateDb((draft) => {
      const target = draft.awards.find((x) => x.id === awardId);
      if (target) target.status = 'Declined';
    });
    logAct('Ijeoma Okoye', `declined scholarship for ${a.applicant}`, 'award', 'admissions');
    toast('Scholarship declined');
  };

  return (
    <>
      <PageHeader
        title="Admissions and allocation"
        sub="Review applicants, confirm cohorts and manage seats."
      />

      <TabsBar
        tabs={[
          { id: 'queue', label: 'Awaiting allocation', count: q.length },
          { id: 'pay', label: 'Awaiting payment', count: pend.length },
          {
            id: 'sch',
            label: 'Scholarships',
            count: db.awards.filter((a) => ['Test passed', 'Awaiting test'].includes(a.status)).length,
          },
        ]}
        active={tab}
        onChange={(t) => setSearchParams({ tab: t })}
      />

      {tab === 'queue' && (
        <Card title="Paid students waiting for a cohort">
          <DataTable
            rows={q}
            rowKey={(e) => e.id}
            emptyTitle="Nobody is waiting"
            emptyText="Paid students appear here until they are allocated to a cohort."
            emptyIcon="circle-check"
            cols={[
              { header: 'Student', render: stuCell },
              { header: 'Programme', render: (e) => progTitle(db, e.prog) },
              {
                header: 'Paid',
                render: (e) => {
                  const pay = db.payments.find((p) => p.sid === e.sid && p.status === 'Confirmed');
                  return pay ? fD(pay.at) : 'Recently';
                },
              },
              {
                header: 'Open cohorts',
                render: (e) => {
                  const o = openCohorts(db, e.prog);
                  return o.length ? (
                    <span className="pl ok">{o.length} open</span>
                  ) : (
                    <span className="pl warn">None open</span>
                  );
                },
              },
              {
                header: '',
                className: 'ra',
                render: (e) => (
                  <button
                    type="button"
                    className="btn btn-brand btn-sm"
                    onClick={() =>
                      openModal('Allocate to a cohort', () => <AllocateModal eid={e.id} />)
                    }
                  >
                    Allocate
                  </button>
                ),
              },
            ]}
          />
        </Card>
      )}

      {tab === 'pay' && (
        <Card title="Applicants who have not paid yet">
          <DataTable
            rows={pend}
            rowKey={(e) => e.id}
            emptyTitle="No unpaid applicants"
            cols={[
              { header: 'Applicant', render: stuCell },
              { header: 'Programme', render: (e) => progTitle(db, e.prog) },
              {
                header: 'Seat hold',
                render: (e) =>
                  e.hold ? (
                    <span className="pl warn">
                      <Ic name="timer" />
                      {Math.max(0, Math.round((e.hold.getTime() - Date.now()) / 60000))} min left
                    </span>
                  ) : (
                    '-'
                  ),
              },
              {
                header: '',
                className: 'ra',
                render: (e) => (
                  <div className="row" style={{ justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      className="btn btn-line btn-sm"
                      onClick={() => toast('Payment reminder sent')}
                    >
                      Send reminder
                    </button>
                    <button
                      type="button"
                      className="btn btn-line btn-sm"
                      onClick={() =>
                        openModal('Collect cash payment', () => <CashPaymentModal eid={e.id} />)
                      }
                    >
                      <Ic name="banknote" />
                      Collect cash
                    </button>
                    <button
                      type="button"
                      className="btn btn-line btn-sm"
                      onClick={() => {
                        const s = getStudent(db, e.sid);
                        updateDb((draft) => {
                          const target = draft.enrols.find((x) => x.id === e.id);
                          if (target) {
                            target.status = 'Paid';
                            target.paid = true;
                          }
                          draft.payments.unshift({
                            id: `PAY-${3910 + draft.payments.length}`,
                            sid: e.sid,
                            prog: e.prog,
                            amount: COURSE_FEE,
                            discount: 0,
                            code: '',
                            method: 'Bank transfer',
                            status: 'Confirmed',
                            at: new Date(),
                            ref: `TFN-${e.id.slice(-5).toUpperCase()}`,
                          });
                        });
                        if (s) logAct('Bayo Alabi', `marked ${s.name} as paid`, 'banknote', 'payment');
                        toast('Marked as paid');
                      }}
                    >
                      Mark paid (transfer)
                    </button>
                  </div>
                ),
              },
            ]}
          />
        </Card>
      )}

      {tab === 'sch' && (
        <>
          <Card
            title="Aptitude test"
            right={
              <button
                type="button"
                className="btn btn-line btn-sm"
                onClick={() =>
                  openModal('Edit the scholarship aptitude test', () => <ScholTestModal />, {
                    wide: true,
                  })
                }
              >
                <Ic name="pencil" />
                Edit test
              </button>
            }
          >
            <p className="muted" style={{ marginBottom: 12 }}>
              This is the one test every scholarship applicant sits. Admissions sends it from an
              applicant's inbox request; a passing score here is what unlocks the Award button
              below.
            </p>
            <div className="row">
              <span className="pl info">{scholTest.questions.length} questions</span>
              <span className="pl info">Pass mark {scholTest.pass}%</span>
              <span className="pl info">{scholTest.minutes} minutes</span>
            </div>
          </Card>

          <Card title="Scholarship pipeline">
            <DataTable
              rows={db.awards}
              rowKey={(r) => r.id}
              cols={[
                {
                  header: 'Applicant',
                  render: (r) => (
                    <>
                      <b>{r.applicant}</b>
                      <small className="sub">{r.email}</small>
                    </>
                  ),
                },
                {
                  header: 'Scholarship',
                  render: (r) => SCHOLS.find((s) => s.id === r.scheme)?.n || r.scheme,
                },
                {
                  header: 'Coverage',
                  render: (r) => {
                    const sc = SCHOLS.find((s) => s.id === r.scheme);
                    return sc ? covShort(sc) : '-';
                  },
                },
                { header: 'Programme', render: (r) => progTitle(db, r.prog) },
                {
                  header: 'Test',
                  render: (r) => (r.score !== null ? `${r.score}%` : '-'),
                },
                { header: 'Status', render: (r) => <Pill status={r.status} /> },
                {
                  header: '',
                  className: 'ra',
                  render: (r) => {
                    if (r.status === 'Awaiting test') {
                      return (
                        <button
                          type="button"
                          className="btn btn-brand btn-sm"
                          onClick={() =>
                            openModal('Record aptitude test score', () => (
                              <RecordScoreModal awardId={r.id} />
                            ))
                          }
                        >
                          Record score
                        </button>
                      );
                    }
                    if (r.status === 'Test passed') {
                      return (
                        <div className="row" style={{ justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            className="btn btn-brand btn-sm"
                            onClick={() => handleAward(r.id)}
                          >
                            Award
                          </button>
                          <button
                            type="button"
                            className="btn btn-line btn-sm"
                            onClick={() => handleDeclineAward(r.id)}
                          >
                            Decline
                          </button>
                        </div>
                      );
                    }
                    if (r.status === 'Awarded') {
                      return r.code ? (
                        <span className="pl ok">
                          <Ic name="tag" />
                          {r.code}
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
          </Card>
        </>
      )}
    </>
  );
}

