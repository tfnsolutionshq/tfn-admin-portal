import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import { getCohort, getStudent, itemsOf, progressOf } from '@/data/selectors';
import type { ContentItem, ContentModule, Quiz } from '@/data/types';
import { Ic } from '@/shared/components/Icon';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ago, fD, uid } from '@/shared/utils/format';
import { ProgSwitchChips, useStudentCohort } from './studentHelpers';

const ITEM_ICON: Record<string, string> = {
  video: 'video',
  doc: 'file-text',
  assignment: 'pencil',
  quiz: 'clipboard-list',
  live: 'play',
};

function QuizPlayer({ quiz, cid, itemId }: { quiz: Quiz; cid: string; itemId: string }) {
  const { db, updateDb, logAct } = usePlatformData();
  const { ids } = useAuth();
  const { toast } = useToast();

  const student = getStudent(db, ids.stu)!;
  const existingAttempt = db.attempts.find((a) => a.qz === quiz.id && a.sid === student.id);

  const [started, setStarted] = useState(false);
  const [curIdx, setCurIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(quiz.minutes * 60);
  const [submittedAttemptId, setSubmittedAttemptId] = useState<string | null>(null);

  const markItemDone = () => {
    updateDb((draft) => {
      const k = `${student.id}|${cid}`;
      draft.done[k] = draft.done[k] || [];
      if (!draft.done[k].includes(itemId)) {
        draft.done[k].push(itemId);
        const e = draft.enrols.find((x) => x.sid === student.id && x.cohort === cid);
        if (e) {
          e.progress = progressOf(draft, student.id, cid);
          e.last = new Date();
        }
        const st = draft.students.find((x) => x.id === student.id);
        if (st) st.points += 10;
      }
    });
  };

  const handleSubmit = () => {
    let score = 0;
    quiz.questions.forEach((q, i) => {
      if (answers[i] === q.correct) score += 1;
    });
    const atId = uid('at');
    updateDb((draft) => {
      draft.attempts.push({
        id: atId,
        qz: quiz.id,
        sid: student.id,
        cohort: cid,
        score,
        total: quiz.questions.length,
        at: new Date(),
        answers: { ...answers },
      });
    });
    markItemDone();
    logAct(student.name, `completed ${quiz.title} (${score}/${quiz.questions.length})`, 'clipboard-check', 'learning');
    setSubmittedAttemptId(atId);
    setStarted(false);
    toast(`Quiz submitted: ${score} / ${quiz.questions.length}`);
  };

  useEffect(() => {
    if (!started) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started]);

  const attemptToShow =
    (submittedAttemptId && db.attempts.find((a) => a.id === submittedAttemptId)) ||
    (!started ? existingAttempt : undefined);

  if (attemptToShow) {
    const pct = Math.round((attemptToShow.score / attemptToShow.total) * 100);
    const passed = pct >= quiz.pass;
    return (
      <div className="quiz">
        <div className="qres">
          <div className={`okm ${passed ? '' : 'bad'}`}>
            <Ic name={passed ? 'check' : 'x'} />
          </div>
          <h2>{passed ? 'You passed!' : 'Keep practising'}</h2>
          <p className="muted" style={{ marginTop: 4 }}>
            You scored {attemptToShow.score} out of {attemptToShow.total} ({pct}% · pass mark{' '}
            {quiz.pass}%)
          </p>
        </div>

        <div className="dsec" style={{ marginTop: 18 }}>
          <h5>Review</h5>
          {quiz.questions.map((q, i) => {
            const chosen = attemptToShow.answers ? attemptToShow.answers[i] : q.correct;
            const ok = chosen === q.correct;
            return (
              <div key={i} className={`rev ${ok ? 'ok' : 'bad'}`}>
                <b>
                  Q{i + 1}. {q.q}
                </b>
                <p>
                  Correct answer: <b>{q.options[q.correct]}</b>
                </p>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          className="btn btn-line btn-sm"
          onClick={() => {
            setSubmittedAttemptId(null);
            setAnswers({});
            setCurIdx(0);
            setSecondsLeft(quiz.minutes * 60);
            setStarted(true);
          }}
        >
          Retake quiz
        </button>
      </div>
    );
  }

  if (!started) {
    return (
      <div className="quiz">
        <div className="kv2">
          <div>
            <b>{quiz.questions.length}</b>
            <small>questions</small>
          </div>
          <div>
            <b>{quiz.minutes} min</b>
            <small>time limit</small>
          </div>
          <div>
            <b>{quiz.pass}%</b>
            <small>pass mark</small>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-brand"
          onClick={() => {
            setAnswers({});
            setCurIdx(0);
            setSecondsLeft(quiz.minutes * 60);
            setStarted(true);
          }}
        >
          <Ic name="play" />
          Start quiz
        </button>
      </div>
    );
  }

  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const q = quiz.questions[curIdx];

  return (
    <div className="quiz">
      <div className="qtop">
        <span className="muted">
          Question {curIdx + 1} of {quiz.questions.length}
        </span>
        <span className="qt">
          <Ic name="timer" />
          {mins}:{secs}
        </span>
      </div>

      <div className="qdots">
        {quiz.questions.map((_, i) => (
          <button
            key={i}
            type="button"
            className={`${i === curIdx ? 'cur' : ''} ${i in answers ? 'ans' : ''}`}
            onClick={() => setCurIdx(i)}
          >
            {i + 1}
          </button>
        ))}
      </div>

      <h3 className="qq">{q.q}</h3>
      <div className="opts">
        {q.options.map((opt, oi) => (
          <button
            key={oi}
            type="button"
            className={`qo ${answers[curIdx] === oi ? 'on' : ''}`}
            onClick={() => setAnswers((prev) => ({ ...prev, [curIdx]: oi }))}
          >
            <span className={`radio ${answers[curIdx] === oi ? 'on' : ''}`}>
              {answers[curIdx] === oi && <Ic name="check" />}
            </span>
            <span>{opt}</span>
          </button>
        ))}
      </div>

      <div className="row" style={{ justifyContent: 'space-between', marginTop: 18 }}>
        <button
          type="button"
          className="btn btn-line btn-sm"
          disabled={curIdx === 0}
          onClick={() => setCurIdx((i) => Math.max(0, i - 1))}
        >
          Previous
        </button>
        {curIdx < quiz.questions.length - 1 ? (
          <button
            type="button"
            className="btn btn-brand btn-sm"
            onClick={() => setCurIdx((i) => i + 1)}
          >
            Next
          </button>
        ) : (
          <button type="button" className="btn btn-brand" onClick={handleSubmit}>
            Submit quiz
          </button>
        )}
      </div>
    </div>
  );
}

export function StuItemPage() {
  const { itemId } = useParams<{ itemId: string }>();
  const { db, updateDb, logAct } = usePlatformData();
  const { ids } = useAuth();
  const { toast } = useToast();

  const student = getStudent(db, ids.stu)!;
  let found: { item: ContentItem; mod: ContentModule; cid: string } | null = null;
  for (const cid of Object.keys(db.content)) {
    for (const mod of db.content[cid]) {
      const it = mod.items.find((i) => i.id === itemId);
      if (it) {
        found = { item: it, mod, cid };
        break;
      }
    }
    if (found) break;
  }

  const [subText, setSubText] = useState('');
  const [subLink, setSubLink] = useState('');
  const [subFile, setSubFile] = useState<string | null>(null);

  if (!found) return <EmptyState title="Lesson not found" icon="book-open" />;

  const { item, mod, cid } = found;
  const cohort = getCohort(db, cid)!;
  const doneSet = new Set(db.done[`${student.id}|${cid}`] || []);
  const isDone = doneSet.has(item.id);
  const allItems = itemsOf(db, cid);
  const idx = allItems.findIndex((x) => x.id === item.id);
  const nextIt = idx >= 0 && idx < allItems.length - 1 ? allItems[idx + 1] : null;
  const existingSub = db.subs.find((s) => s.item === item.id && s.sid === student.id);

  const markComplete = () => {
    updateDb((draft) => {
      const k = `${student.id}|${cid}`;
      draft.done[k] = draft.done[k] || [];
      if (!draft.done[k].includes(item.id)) {
        draft.done[k].push(item.id);
        const e = draft.enrols.find((x) => x.sid === student.id && x.cohort === cid);
        if (e) {
          e.progress = progressOf(draft, student.id, cid);
          e.last = new Date();
        }
        const st = draft.students.find((x) => x.id === student.id);
        if (st) st.points += 10;
      }
    });
    logAct(student.name, `completed "${item.title}" in ${cohort.name}`, 'check', 'learning');
    toast('Marked as completed (+10 points)');
  };

  return (
    <>
      <PageHeader
        title={item.title}
        sub={`Week ${mod.week}: ${mod.title}`}
        crumbs={[
          { label: 'Learn', to: '/stu/learn' },
          { label: mod.title },
          { label: item.title },
        ]}
        actions={
          nextIt && (
            <Link className="btn btn-line btn-sm" to={`/stu/learn/item/${nextIt.id}`}>
              Next lesson
              <Ic name="arrow-right" />
            </Link>
          )
        }
      />

      <Card>
        {(item.type === 'video' || item.type === 'live') && (
          <>
            <div className="vp" onClick={markComplete}>
              <Ic name="play" />
              <b>{item.title}</b>
              <small>{item.mins || 18} min video lesson</small>
            </div>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="muted">
                {isDone ? 'Completed' : 'Watch the lesson and mark it complete.'}
              </span>
              {!isDone ? (
                <button type="button" className="btn btn-brand btn-sm" onClick={markComplete}>
                  <Ic name="check" />
                  Mark complete
                </button>
              ) : (
                <Pill status="Active" text="Completed" icon="check" />
              )}
            </div>
          </>
        )}

        {item.type === 'doc' && (
          <>
            <div className="docp" style={{ marginBottom: 14 }}>
              <Ic name="file-text" />
              <div>
                <b>{item.title}</b>
                <small>PDF reading pack and reference slides</small>
              </div>
              <button
                type="button"
                className="btn btn-line btn-sm"
                onClick={() => toast('Reading pack opened')}
              >
                <Ic name="download" />
                Download
              </button>
            </div>
            {!isDone ? (
              <button type="button" className="btn btn-brand btn-sm" onClick={markComplete}>
                <Ic name="check" />
                Mark complete
              </button>
            ) : (
              <Pill status="Active" text="Completed" icon="check" />
            )}
          </>
        )}

        {item.type === 'assignment' && (
          <div className="subbox">
            <p className="muted">
              Due {fD(mod.due)} · {item.max || 100} marks
            </p>
            {existingSub ? (
              <div className={`callout ${existingSub.status === 'Graded' ? 'ok' : ''}`}>
                <Ic name={existingSub.status === 'Graded' ? 'badge-check' : 'clock'} />
                <div>
                  <b>
                    {existingSub.status === 'Graded'
                      ? `Graded: ${existingSub.score} / ${existingSub.max}`
                      : `Submitted ${ago(existingSub.at)}`}
                  </b>
                  <p>{existingSub.feedback || 'Waiting for your facilitator to grade.'}</p>
                </div>
              </div>
            ) : (
              <>
                <div className="fld">
                  <label>Notes or summary</label>
                  <textarea
                    className="inp"
                    rows={3}
                    placeholder="Explain what you built or attach a link"
                    value={subText}
                    onChange={(e) => setSubText(e.target.value)}
                  />
                </div>
                <div className="fld">
                  <label>Project link (GitHub, CodePen, Drive)</label>
                  <input
                    className="inp"
                    placeholder="https://..."
                    value={subLink}
                    onChange={(e) => setSubLink(e.target.value)}
                  />
                </div>
                <div className="row">
                  <label className="btn btn-line btn-sm" style={{ cursor: 'pointer' }}>
                    <Ic name="paperclip" />
                    {subFile || 'Attach file'}
                    <input
                      type="file"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) setSubFile(f.name);
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    className="btn btn-brand btn-sm"
                    onClick={() => {
                      if (!subText.trim() && !subLink.trim() && !subFile) {
                        toast('Add a note, link or file first', 'circle-alert');
                        return;
                      }
                      updateDb((draft) => {
                        draft.subs.unshift({
                          id: uid('sb'),
                          item: item.id,
                          cohort: cid,
                          sid: student.id,
                          at: new Date(),
                          text: subText.trim() || 'Submitted project.',
                          link: subLink.trim() || undefined,
                          file: subFile,
                          status: 'Submitted',
                          score: null,
                          feedback: '',
                          max: item.max || 100,
                        });
                      });
                      markComplete();
                      toast('Assignment submitted');
                    }}
                  >
                    <Ic name="send" />
                    Submit assignment
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {item.type === 'quiz' && item.ref && db.quizzes[item.ref] && (
          <QuizPlayer quiz={db.quizzes[item.ref]} cid={cid} itemId={item.id} />
        )}
      </Card>
    </>
  );
}

export function StuLearnPage() {
  const { db } = usePlatformData();
  const { ids } = useAuth();
  const { activeEnrols, cohort, setSelectedCohort } = useStudentCohort();

  if (!cohort) return null;
  const mods = (db.content[cohort.id] || []).filter((m) => m.published);
  const doneSet = new Set(db.done[`${ids.stu}|${cohort.id}`] || []);

  return (
    <>
      <PageHeader title="Learn" sub={`${cohort.name} · modules, lessons and quizzes`} />
      <ProgSwitchChips
        activeEnrols={activeEnrols}
        currentId={cohort.id}
        onChange={setSelectedCohort}
      />

      {mods.map((m) => {
        const doneCount = m.items.filter((it) => doneSet.has(it.id)).length;
        return (
          <Card
            key={m.id}
            title={`Week ${m.week}: ${m.title}`}
            right={
              <span className="muted small">
                {doneCount} / {m.items.length} done
              </span>
            }
          >
            <ul className="items">
              {m.items.map((it) => {
                const done = doneSet.has(it.id);
                return (
                  <li key={it.id} className={done ? 'done' : ''}>
                    <span className={`it ${it.type}`}>
                      <Ic name={done ? 'check' : ITEM_ICON[it.type] || 'file-text'} />
                    </span>
                    <Link to={`/stu/learn/item/${it.id}`}>
                      <b>{it.title}</b>
                      <small style={{ display: 'block' }}>
                        {it.type === 'video'
                          ? `${it.mins || 15} mins`
                          : it.type === 'assignment'
                          ? `Due ${fD(m.due)}`
                          : it.type === 'quiz'
                          ? 'Timed quiz'
                          : 'Reading'}
                      </small>
                    </Link>
                    <Ic name="chevron-right" />
                  </li>
                );
              })}
            </ul>
          </Card>
        );
      })}
    </>
  );
}

