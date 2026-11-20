import { useState } from 'react';
import { useAuth } from '@/app/providers/AuthContext';
import { useOverlay } from '@/app/providers/OverlayContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import { cohortsOfFac, getCohort, getFac, getStudent, itemTitle, toGrade } from '@/data/selectors';
import { Av } from '@/shared/components/ui/Avatar';
import { DataTable } from '@/shared/components/ui/DataTable';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { TabsBar } from '@/shared/components/ui/TabsBar';
import { ago } from '@/shared/utils/format';

export function GradeDrawer({ subId }: { subId: string }) {
  const { db, updateDb, logAct } = usePlatformData();
  const { ids } = useAuth();
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const fac = getFac(db, ids.fac) || db.facs[0];
  const sub = db.subs.find((x) => x.id === subId);
  const stu = sub ? getStudent(db, sub.sid) : undefined;
  const [score, setScore] = useState(
    sub?.score !== null && sub?.score !== undefined ? String(sub.score) : ''
  );
  const [feedback, setFeedback] = useState(sub?.feedback || '');
  const [err, setErr] = useState('');

  if (!sub || !stu) return null;

  const handleSave = () => {
    const sc = Number(score);
    if (score === '' || Number.isNaN(sc) || sc < 0 || sc > 100) {
      setErr('Enter a score from 0 to 100');
      return;
    }
    updateDb((draft) => {
      const target = draft.subs.find((x) => x.id === subId);
      if (target) {
        target.score = sc;
        target.feedback = feedback;
        target.status = 'Graded';
      }
      const st = draft.students.find((x) => x.id === stu.id);
      if (st) st.points += 15;
    });
    logAct(
      fac.name,
      `graded ${stu.name}'s ${itemTitle(db, sub.item)} (${sc})`,
      'clipboard-check',
      'learning'
    );
    closeOverlays();
    toast(`Graded. ${stu.name} can see the result.`);
  };

  return (
    <>
      <div className="dh">
        <Av name={stu.name} size={48} />
        <div>
          <h3>{stu.name}</h3>
          <small>
            {getCohort(db, sub.cohort)?.name} · submitted {ago(sub.at)}
          </small>
        </div>
      </div>

      <div className="dsec">
        <h5>Work</h5>
        <p>
          <b>{itemTitle(db, sub.item)}</b>
        </p>
      </div>

      <div className="dsec">
        <h5>Student's submission</h5>
        <p>{sub.text}</p>
        {sub.link && (
          <p>
            <a href={sub.link} target="_blank" rel="noopener noreferrer">
              {sub.link}
            </a>
          </p>
        )}
      </div>

      <div className="dsec">
        <div className="fld">
          <label>Score out of {sub.max}</label>
          <input
            type="number"
            className="inp"
            placeholder="0 to 100"
            value={score}
            onChange={(e) => {
              setScore(e.target.value);
              setErr('');
            }}
          />
          {err && <span className="emsg">{err}</span>}
        </div>
        <div className="fld">
          <label>Feedback to the student</label>
          <textarea
            className="inp"
            rows={4}
            placeholder="What went well and what to improve"
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
          />
        </div>
      </div>

      <div className="row">
        <button type="button" className="btn btn-brand" onClick={handleSave}>
          Save grade
        </button>
        <button type="button" className="btn btn-line" onClick={closeOverlays}>
          Cancel
        </button>
      </div>
    </>
  );
}

function AdjustAttemptModal({ attemptId }: { attemptId: string }) {
  const { db, updateDb, logAct } = usePlatformData();
  const { ids } = useAuth();
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const fac = getFac(db, ids.fac) || db.facs[0];
  const attempt = db.attempts.find((a) => a.id === attemptId);
  const [score, setScore] = useState(attempt ? String(attempt.score) : '0');
  const [total, setTotal] = useState(attempt ? String(attempt.total) : '1');

  if (!attempt) return null;
  const stu = getStudent(db, attempt.sid);

  return (
    <>
      <div className="fgrid">
        <div className="fld">
          <label>Correct answers</label>
          <input
            type="number"
            className="inp"
            value={score}
            onChange={(e) => setScore(e.target.value)}
          />
        </div>
        <div className="fld">
          <label>Total questions</label>
          <input
            type="number"
            className="inp"
            value={total}
            onChange={(e) => setTotal(e.target.value)}
          />
        </div>
      </div>
      <div className="mf">
        <button type="button" className="btn btn-line" onClick={closeOverlays}>
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          onClick={() => {
            updateDb((draft) => {
              const target = draft.attempts.find((a) => a.id === attemptId);
              if (target) {
                target.score = Number(score) || 0;
                target.total = Number(total) || target.total;
              }
            });
            logAct(
              fac.name,
              `adjusted ${stu?.name || attempt.sid}'s quiz score`,
              'clipboard-list',
              'learning'
            );
            closeOverlays();
            toast('Score adjusted');
          }}
        >
          Save
        </button>
      </div>
    </>
  );
}

export function FacGradingPage() {
  const { db } = usePlatformData();
  const { ids } = useAuth();
  const { openDrawer, openModal } = useOverlay();
  const [tab, setTab] = useState('queue');

  const fid = ids.fac;
  const cids = new Set(cohortsOfFac(db, fid).map((c) => c.id));
  const pending = toGrade(db, fid);
  const graded = db.subs
    .filter((s) => s.status === 'Graded' && cids.has(s.cohort))
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, 12);
  const attempts = db.attempts
    .filter((a) => cids.has(a.cohort))
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, 30);

  return (
    <>
      <PageHeader
        title="Grading queue"
        sub="Review submissions and give feedback. Students see grades straight away."
      />

      <TabsBar
        tabs={[
          { id: 'queue', label: 'To grade', count: pending.length },
          { id: 'attempts', label: 'Quiz attempts', count: attempts.length },
          { id: 'done', label: 'Recently graded', count: graded.length },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === 'queue' && (
        <Card>
          <DataTable
            rows={pending}
            rowKey={(s) => s.id}
            onRowClick={(s) => openDrawer('Grade submission', () => <GradeDrawer subId={s.id} />)}
            emptyTitle="Nothing to grade"
            emptyText="New submissions appear here."
            emptyIcon="circle-check"
            cols={[
              {
                header: 'Student',
                render: (s) => {
                  const stu = getStudent(db, s.sid);
                  return (
                    <div className="pc">
                      <Av name={stu?.name || s.sid} size={30} />
                      <span>
                        <b>{stu?.name || s.sid}</b>
                        <small>{getCohort(db, s.cohort)?.name || s.cohort}</small>
                      </span>
                    </div>
                  );
                },
              },
              { header: 'Work', render: (s) => itemTitle(db, s.item) },
              { header: 'Submitted', render: (s) => ago(s.at) },
              {
                header: '',
                className: 'ra',
                render: (s) => (
                  <button
                    type="button"
                    className="btn btn-brand btn-sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      openDrawer('Grade submission', () => <GradeDrawer subId={s.id} />);
                    }}
                  >
                    Grade
                  </button>
                ),
              },
            ]}
          />
        </Card>
      )}

      {tab === 'attempts' && (
        <Card title="Quiz attempts">
          <DataTable
            rows={attempts}
            rowKey={(a) => a.id}
            emptyTitle="No quiz attempts yet"
            emptyText="Attempts appear here as students complete quizzes."
            cols={[
              {
                header: 'Student',
                render: (a) => {
                  const stu = getStudent(db, a.sid);
                  return (
                    <div className="pc">
                      <Av name={stu?.name || a.sid} size={30} />
                      <span>
                        <b>{stu?.name || a.sid}</b>
                        <small>{getCohort(db, a.cohort)?.name || a.cohort}</small>
                      </span>
                    </div>
                  );
                },
              },
              { header: 'Quiz', render: (a) => itemTitle(db, a.qz) },
              {
                header: 'Score',
                render: (a) => (
                  <>
                    <b>{Math.round((a.score / a.total) * 100)}%</b>
                    <small className="sub">
                      {a.score} of {a.total}
                    </small>
                  </>
                ),
              },
              { header: 'Taken', render: (a) => ago(a.at) },
              {
                header: '',
                className: 'ra',
                render: (a) => (
                  <button
                    type="button"
                    className="btn btn-line btn-sm"
                    onClick={() =>
                      openModal('Adjust quiz score', () => <AdjustAttemptModal attemptId={a.id} />)
                    }
                  >
                    Adjust score
                  </button>
                ),
              },
            ]}
          />
        </Card>
      )}

      {tab === 'done' && (
        <Card>
          <DataTable
            rows={graded}
            rowKey={(s) => s.id}
            cols={[
              { header: 'Student', render: (s) => getStudent(db, s.sid)?.name || s.sid },
              { header: 'Work', render: (s) => itemTitle(db, s.item) },
              { header: 'Score', render: (s) => <b>{s.score}</b> },
              { header: 'Feedback', render: (s) => (s.feedback || '').slice(0, 60) },
            ]}
          />
        </Card>
      )}
    </>
  );
}
