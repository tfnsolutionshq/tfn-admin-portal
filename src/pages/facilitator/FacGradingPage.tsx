import { useState } from 'react';
import { useAuth } from '@/app/providers/AuthContext';
import { useOverlay } from '@/app/providers/OverlayContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import { cohortsOfFac, getCohort, getStudent, toGrade } from '@/data/selectors';
import { Ic } from '@/shared/components/Icon';
import { Av } from '@/shared/components/ui/Avatar';
import { DataTable } from '@/shared/components/ui/DataTable';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { TabsBar } from '@/shared/components/ui/TabsBar';
import { ago } from '@/shared/utils/format';

function GradeDrawer({ subId }: { subId: string }) {
  const { db, updateDb, logAct } = usePlatformData();
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const sub = db.subs.find((x) => x.id === subId);
  const stu = sub ? getStudent(db, sub.sid) : undefined;
  const [score, setScore] = useState(sub?.score !== null && sub?.score !== undefined ? String(sub.score) : '80');
  const [feedback, setFeedback] = useState(sub?.feedback || '');
  const [err, setErr] = useState('');

  if (!sub || !stu) return null;

  const handleSave = () => {
    const sc = Number(score);
    if (score === '' || Number.isNaN(sc) || sc < 0 || sc > sub.max) {
      setErr(`Enter a score from 0 to ${sub.max}`);
      return;
    }
    updateDb((draft) => {
      const target = draft.subs.find((x) => x.id === subId);
      if (target) {
        target.score = sc;
        target.feedback = feedback;
        target.status = 'Graded';
      }
    });
    logAct('Emeka Nwosu', `graded ${stu.name}'s submission (${sc}/${sub.max})`, 'clipboard-check', 'grading');
    closeOverlays();
    toast(`Grade saved for ${stu.name}`);
  };

  return (
    <>
      <div className="dh">
        <Av name={stu.name} size={44} />
        <div>
          <h3>{stu.name}</h3>
          <small>{getCohort(db, sub.cohort)?.name}</small>
        </div>
        <Pill status={sub.status} />
      </div>

      <div className="dsec">
        <h5>Student submission</h5>
        <p>{sub.text}</p>
        {sub.link && (
          <p style={{ marginTop: 8 }}>
            <a href={sub.link} target="_blank" rel="noopener noreferrer">
              <Ic name="external-link" /> {sub.link}
            </a>
          </p>
        )}
        {sub.file && (
          <div className="post-att">
            <Ic name="paperclip" />
            <span>{sub.file}</span>
          </div>
        )}
      </div>

      <div className="fld">
        <label>Score (out of {sub.max})</label>
        <input
          type="number"
          className="inp"
          value={score}
          onChange={(e) => {
            setScore(e.target.value);
            setErr('');
          }}
        />
        {err && <span className="emsg">{err}</span>}
      </div>

      <div className="fld">
        <label>Feedback for the student</label>
        <textarea
          className="inp"
          rows={4}
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
        />
      </div>

      <div className="mf">
        <button type="button" className="btn btn-line" onClick={closeOverlays}>
          Cancel
        </button>
        <button type="button" className="btn btn-brand" onClick={handleSave}>
          Save grade
        </button>
      </div>
    </>
  );
}

function AdjustAttemptModal({ attemptId }: { attemptId: string }) {
  const { db, updateDb } = usePlatformData();
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const attempt = db.attempts.find((a) => a.id === attemptId);
  const [score, setScore] = useState(attempt ? String(attempt.score) : '0');

  if (!attempt) return null;
  const stu = getStudent(db, attempt.sid);

  return (
    <>
      <p className="muted" style={{ marginBottom: 12 }}>
        {stu?.name} · {db.quizzes[attempt.qz]?.title || attempt.qz}
      </p>
      <div className="fld">
        <label>Score (out of {attempt.total})</label>
        <input
          type="number"
          className="inp"
          value={score}
          onChange={(e) => setScore(e.target.value)}
        />
      </div>
      <div className="mf">
        <button type="button" className="btn btn-line" onClick={closeOverlays}>
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          onClick={() => {
            const sc = Math.max(0, Math.min(attempt.total, Number(score) || 0));
            updateDb((draft) => {
              const target = draft.attempts.find((a) => a.id === attemptId);
              if (target) target.score = sc;
            });
            closeOverlays();
            toast('Quiz score updated');
          }}
        >
          Save score
        </button>
      </div>
    </>
  );
}

export function FacGradingPage() {
  const { db } = usePlatformData();
  const { ids } = useAuth();
  const { openDrawer, openModal } = useOverlay();
  const [tab, setTab] = useState('todo');

  const fid = ids.fac;
  const cids = new Set(cohortsOfFac(db, fid).map((c) => c.id));
  const pending = toGrade(db, fid);
  const graded = db.subs
    .filter((s) => s.status === 'Graded' && cids.has(s.cohort))
    .slice(0, 15);
  const attempts = db.attempts.filter((a) => cids.has(a.cohort));

  return (
    <>
      <PageHeader
        title="Grading queue"
        sub="Submissions and quiz attempts across your cohorts."
      />

      <TabsBar
        tabs={[
          { id: 'todo', label: 'To grade', count: pending.length },
          { id: 'quizzes', label: 'Quiz attempts', count: attempts.length },
          { id: 'done', label: 'Recently graded', count: graded.length },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === 'todo' && (
        <Card>
          <DataTable
            rows={pending}
            rowKey={(s) => s.id}
            emptyTitle="All caught up"
            emptyText="No submissions waiting to be graded."
            emptyIcon="circle-check"
            cols={[
              {
                header: 'Student',
                render: (s) => getStudent(db, s.sid)?.name || s.sid,
              },
              {
                header: 'Cohort',
                render: (s) => getCohort(db, s.cohort)?.name || s.cohort,
              },
              { header: 'Submitted', render: (s) => ago(s.at) },
              {
                header: '',
                className: 'ra',
                render: (s) => (
                  <button
                    type="button"
                    className="btn btn-brand btn-sm"
                    onClick={() => openDrawer('Grade submission', () => <GradeDrawer subId={s.id} />)}
                  >
                    Grade
                  </button>
                ),
              },
            ]}
          />
        </Card>
      )}

      {tab === 'quizzes' && (
        <Card>
          <DataTable
            rows={attempts}
            rowKey={(a) => a.id}
            emptyTitle="No quiz attempts yet"
            cols={[
              { header: 'Student', render: (a) => getStudent(db, a.sid)?.name || a.sid },
              { header: 'Quiz', render: (a) => db.quizzes[a.qz]?.title || a.qz },
              {
                header: 'Score',
                render: (a) => `${a.score} / ${a.total} (${Math.round((a.score / a.total) * 100)}%)`,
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
                    Adjust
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
              { header: 'Cohort', render: (s) => getCohort(db, s.cohort)?.name || s.cohort },
              { header: 'Score', render: (s) => `${s.score} / ${s.max}` },
              { header: 'Feedback', render: (s) => s.feedback || '-' },
            ]}
          />
        </Card>
      )}
    </>
  );
}

