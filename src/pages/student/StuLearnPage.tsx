import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import {
  facOfCohort,
  getCohort,
  getStudent,
  itemsOf,
  progTitle,
  progressOf,
  rosterOf,
} from '@/data/selectors';
import type { ContentItem, ContentModule, Quiz } from '@/data/types';
import { Ic } from '@/shared/components/Icon';
import { Av } from '@/shared/components/ui/Avatar';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { Bar, Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ago, fDY, uid } from '@/shared/utils/format';
import { downloadFile } from '@/shared/utils/ics';
import { ProgSwitchChips, useStudentCohort } from './studentHelpers';

const ITEM_ICON: Record<string, string> = {
  video: 'video',
  doc: 'file-text',
  assignment: 'pencil',
  quiz: 'clipboard-list',
  live: 'play',
};

const ITEM_TYPE_LABEL: Record<string, string> = {
  video: 'Video',
  doc: 'Document',
  assignment: 'Assignment',
  quiz: 'Quiz',
  live: 'Live class',
};

const ITEM_TYPE_LONG: Record<string, string> = {
  video: 'Video lesson',
  doc: 'Document',
  assignment: 'Assignment',
  quiz: 'Quiz',
  live: 'Live class',
};

function dueTxt(d: Date): string {
  const n = Math.round((d.getTime() - Date.now()) / 86400000);
  return n < 0 ? 'Overdue' : n === 0 ? 'Due today' : n === 1 ? 'Due tomorrow' : `Due in ${n} days`;
}

function QuizPlayer({ quiz, cid, itemId }: { quiz: Quiz; cid: string; itemId: string }) {
  const { db, updateDb, logAct } = usePlatformData();
  const { ids } = useAuth();
  const { toast } = useToast();

  const student = getStudent(db, ids.stu)!;
  const attempts = db.attempts
    .filter((a) => a.qz === quiz.id && a.sid === student.id)
    .sort((a, b) => b.at.getTime() - a.at.getTime());

  const [started, setStarted] = useState(false);
  const [curIdx, setCurIdx] = useState(0);
  const [answers, setAnswers] = useState<number[]>(() => Array(quiz.questions.length).fill(-1));
  const [secondsLeft, setSecondsLeft] = useState(quiz.minutes * 60);
  const [result, setResult] = useState<{ score: number; total: number; pct: number } | null>(null);

  const handleSubmit = () => {
    if (result) return;
    const score = quiz.questions.filter((x, i) => answers[i] === x.correct).length;
    const pct = Math.round((score / quiz.questions.length) * 100);
    setResult({ score, total: quiz.questions.length, pct });
    updateDb((draft) => {
      draft.attempts.push({
        id: uid('at'),
        qz: quiz.id,
        sid: student.id,
        cohort: cid,
        score,
        total: quiz.questions.length,
        at: new Date(),
      });
      if (pct >= quiz.pass) {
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
        const st = draft.students.find((x) => x.id === student.id);
        if (st) st.points += 20;
      }
    });
    logAct(student.name, `scored ${pct}% on "${quiz.title}"`, 'clipboard-list', 'learning');
    toast(`Quiz submitted: ${score} of ${quiz.questions.length}`);
  };

  useEffect(() => {
    if (!started || result) return;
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
  }, [started, result]);

  if (result) {
    const pass = result.pct >= quiz.pass;
    return (
      <>
        <div className="qres">
          <span className={`okm ${pass ? '' : 'bad'}`}>
            <Ic name={pass ? 'check' : 'x'} />
          </span>
          <h2>{pass ? 'You passed' : 'Not quite yet'}</h2>
          <p className="muted">
            You scored <b>{result.score} of {result.total}</b> ({result.pct}%). The pass mark is{' '}
            {quiz.pass}%.
          </p>
          {pass ? <p>+20 points added.</p> : <p>Review the answers below and try again.</p>}
        </div>

        {quiz.questions.map((x, i) => (
          <div key={i} className={`rev ${answers[i] === x.correct ? 'ok' : 'bad'}`}>
            <b>
              {i + 1}. {x.q}
            </b>
            <p>
              Your answer: {answers[i] >= 0 ? x.options[answers[i]] : 'No answer'}
              {answers[i] !== x.correct && (
                <>
                  <br />
                  Correct answer: {x.options[x.correct]}
                </>
              )}
            </p>
          </div>
        ))}

        <div className="row" style={{ marginTop: 14 }}>
          <button
            type="button"
            className="btn btn-brand"
            onClick={() => {
              setStarted(false);
              setResult(null);
            }}
          >
            Back to lesson
          </button>
          {!pass && (
            <button
              type="button"
              className="btn btn-line"
              onClick={() => {
                setAnswers(Array(quiz.questions.length).fill(-1));
                setCurIdx(0);
                setSecondsLeft(quiz.minutes * 60);
                setResult(null);
                setStarted(true);
              }}
            >
              Try again
            </button>
          )}
        </div>
      </>
    );
  }

  if (!started) {
    return (
      <>
        <div className="kv2">
          <div>
            <b>{quiz.questions.length}</b>
            <small>questions</small>
          </div>
          <div>
            <b>{quiz.minutes}</b>
            <small>minutes</small>
          </div>
          <div>
            <b>{quiz.pass}%</b>
            <small>to pass</small>
          </div>
        </div>
        {attempts.length > 0 && (
          <div
            className={`callout ${
              Math.round((attempts[0].score / attempts[0].total) * 100) >= quiz.pass ? 'ok' : 'warn'
            }`}
          >
            <Ic name="clipboard-list" />
            <span>
              Last attempt: <b>{attempts[0].score} of {attempts[0].total}</b> (
              {Math.round((attempts[0].score / attempts[0].total) * 100)}%) {ago(attempts[0].at)}
            </span>
          </div>
        )}
        <p className="muted" style={{ marginBottom: 14 }}>
          Your answers autosave, so a dropped connection will not lose your place.
        </p>
        <button
          type="button"
          className="btn btn-brand"
          onClick={() => {
            setAnswers(Array(quiz.questions.length).fill(-1));
            setCurIdx(0);
            setSecondsLeft(quiz.minutes * 60);
            setResult(null);
            setStarted(true);
          }}
        >
          <Ic name="play" />
          {attempts.length ? 'Try again' : 'Start quiz'}
        </button>
      </>
    );
  }

  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const q = quiz.questions[curIdx];

  return (
    <div className="quiz">
      <div className="qtop">
        <b>{quiz.title}</b>
        <span className="qt">
          <Ic name="timer" />
          <span>
            {mins}:{secs}
          </span>
        </span>
      </div>

      <div className="qdots">
        {quiz.questions.map((_, i) => (
          <button
            key={i}
            type="button"
            className={`${i === curIdx ? 'cur' : ''} ${answers[i] >= 0 ? 'ans' : ''}`}
            aria-label={`Question ${i + 1}`}
            onClick={() => setCurIdx(i)}
          >
            {i + 1}
          </button>
        ))}
      </div>

      <small className="muted">
        Question {curIdx + 1} of {quiz.questions.length}
      </small>
      <h3 className="qq">{q.q}</h3>
      <div className="opts">
        {q.options.map((opt, j) => (
          <button
            key={j}
            type="button"
            className={`qo ${answers[curIdx] === j ? 'on' : ''}`}
            onClick={() =>
              setAnswers((prev) => prev.map((val, idx) => (idx === curIdx ? j : val)))
            }
          >
            <span className={`radio ${answers[curIdx] === j ? 'on' : ''}`}>
              {answers[curIdx] === j && <Ic name="check" />}
            </span>
            {opt}
          </button>
        ))}
      </div>

      <div className="row" style={{ marginTop: 18, justifyContent: 'space-between' }}>
        <span className="muted small">
          <Ic name="circle-check" /> Answers autosave
        </span>
        <div className="row">
          {curIdx > 0 && (
            <button
              type="button"
              className="btn btn-line"
              onClick={() => setCurIdx((i) => Math.max(0, i - 1))}
            >
              Previous
            </button>
          )}
          {curIdx < quiz.questions.length - 1 ? (
            <button
              type="button"
              className="btn btn-brand"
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
  const [errs, setErrs] = useState<{ subText?: string; subLink?: string }>({});

  if (!found) return <EmptyState title="Lesson not found" icon="book-open" />;

  const { item, mod, cid } = found;
  const cohort = getCohort(db, cid)!;
  const doneSet = new Set(db.done[`${student.id}|${cid}`] || []);
  const isDone = doneSet.has(item.id);
  const allItems = itemsOf(db, cid);
  const idx = allItems.findIndex((x) => x.id === item.id);
  const nextIt = idx >= 0 && idx < allItems.length - 1 ? allItems[idx + 1] : null;
  const existingSub = db.subs.find((s) => s.item === item.id && s.sid === student.id);
  const canDone = ['video', 'doc', 'live'].includes(item.type);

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
    toast('Marked complete. +10 points');
  };

  return (
    <>
      <div className="phd">
        <div>
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/stu/learn">Learn</Link>
            <Ic name="chevron-right" />
            <span>{mod.title}</span>
          </nav>
          <h1>{item.title}</h1>
          <p>
            {mod.title} · {ITEM_TYPE_LONG[item.type]}
          </p>
        </div>
        {isDone && (
          <div className="pha">
            <Pill status="Completed" />
          </div>
        )}
      </div>

      <div className="cols c21">
        <div>
          <Card>
            {item.type === 'video' && (
              <>
                <div
                  className="vp"
                  onClick={() =>
                    toast('In the live platform the lesson video plays here', 'play')
                  }
                >
                  <Ic name="play" />
                  <span>Play lesson</span>
                </div>
                <p className="muted">
                  {item.mins} minute lesson. Watch it, then mark it complete. Your place is saved
                  if you leave.
                </p>
              </>
            )}

            {item.type === 'doc' && (
              <div className="docp">
                <Ic name="file-text" />
                <div>
                  <b>{item.title}</b>
                  <small>PDF, 14 pages</small>
                </div>
                <button
                  type="button"
                  className="btn btn-line btn-sm"
                  onClick={() => {
                    downloadFile(
                      'lesson-notes.txt',
                      `Lesson notes and slides for ${item.title}`,
                      'text/plain'
                    );
                    toast('Downloaded');
                  }}
                >
                  <Ic name="download" />
                  Download
                </button>
              </div>
            )}

            {item.type === 'live' && (
              <div className="callout">
                <Ic name="video" />
                <span>Join this live class from the Schedule page when it starts.</span>
              </div>
            )}

            {item.type === 'assignment' &&
              (existingSub ? (
                <div className="subbox">
                  <div className="row">
                    <Pill status={existingSub.status} />
                    <small className="muted">Submitted {ago(existingSub.at)}</small>
                  </div>
                  <p>{existingSub.text}</p>
                  {existingSub.link && (
                    <p>
                      <a href={existingSub.link} target="_blank" rel="noopener noreferrer">
                        {existingSub.link}
                      </a>
                    </p>
                  )}
                  {existingSub.status === 'Graded' ? (
                    <>
                      <div className="grade">
                        <b>{existingSub.score}</b>
                        <span>out of {existingSub.max}</span>
                      </div>
                      <div className="callout ok">
                        <Ic name="message-square" />
                        <span>
                          <b>Feedback:</b> {existingSub.feedback}
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="callout">
                      <Ic name="clock" />
                      <span>Your facilitator will grade this soon.</span>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <p className="muted" style={{ marginBottom: 12 }}>
                    Due {fDY(mod.due)}. Share your work as a link and a short note.
                  </p>
                  <div className="fld">
                    <label>Notes for your facilitator</label>
                    <textarea
                      className="inp"
                      rows={3}
                      placeholder="What did you build and what would you improve?"
                      value={subText}
                      onChange={(e) => setSubText(e.target.value)}
                    />
                    {errs.subText && <span className="emsg">{errs.subText}</span>}
                  </div>
                  <div className="fld">
                    <label>Link to your work</label>
                    <input
                      className="inp"
                      placeholder="https://github.com/you/project"
                      value={subLink}
                      onChange={(e) => setSubLink(e.target.value)}
                    />
                    {errs.subLink && <span className="emsg">{errs.subLink}</span>}
                  </div>
                  <button
                    type="button"
                    className="btn btn-brand"
                    onClick={() => {
                      const t = subText.trim();
                      const l = subLink.trim();
                      const nextErrs: { subText?: string; subLink?: string } = {};
                      if (t.length < 5) nextErrs.subText = 'Add a short note';
                      if (!/^https?:\/\//.test(l))
                        nextErrs.subLink = 'Enter a link starting with http';
                      setErrs(nextErrs);
                      if (Object.keys(nextErrs).length) return;

                      updateDb((draft) => {
                        draft.subs.push({
                          id: uid('sb'),
                          item: item.id,
                          cohort: cid,
                          sid: student.id,
                          at: new Date(),
                          text: t,
                          link: l,
                          status: 'Submitted',
                          score: null,
                          feedback: '',
                          max: 100,
                        });
                        const st = draft.students.find((x) => x.id === student.id);
                        if (st) st.points += 5;
                      });
                      markComplete();
                      toast('Submitted. Your facilitator has been notified.');
                    }}
                  >
                    <Ic name="send" />
                    Submit assignment
                  </button>
                </>
              ))}

            {item.type === 'quiz' && item.ref && db.quizzes[item.ref] && (
              <QuizPlayer quiz={db.quizzes[item.ref]} cid={cid} itemId={item.id} />
            )}
          </Card>

          {canDone && (
            <div className="row" style={{ marginTop: 14 }}>
              {isDone ? (
                <span className="pl ok">
                  <Ic name="check" />
                  Completed
                </span>
              ) : (
                <button type="button" className="btn btn-brand" onClick={markComplete}>
                  <Ic name="check" />
                  Mark as complete
                </button>
              )}
              {nextIt && (
                <Link className="btn btn-line" to={`/stu/learn/item/${nextIt.id}`}>
                  Next: {nextIt.title.slice(0, 32)}
                </Link>
              )}
            </div>
          )}
        </div>

        <div>
          <Card title="Module">
            <ul className="plain">
              {mod.items.map((x) => (
                <li key={x.id} className={x.id === item.id ? 'cur' : ''}>
                  <Ic name={doneSet.has(x.id) ? 'check' : ITEM_ICON[x.type] || 'file-text'} />
                  <Link to={`/stu/learn/item/${x.id}`}>{x.title}</Link>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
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
  const fs = facOfCohort(db, cohort);
  const mates = rosterOf(db, cohort.id);

  return (
    <>
      <PageHeader
        title={progTitle(db, cohort.prog)}
        sub={`${cohort.name} · ${cohort.mode}`}
        actions={
          cohort.wa ? (
            <a
              className="btn btn-line btn-sm"
              href={cohort.wa}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Ic name="message-circle" />
              WhatsApp community
            </a>
          ) : undefined
        }
      />

      <ProgSwitchChips
        activeEnrols={activeEnrols}
        currentId={cohort.id}
        onChange={setSelectedCohort}
      />

      <div className="cols c21">
        <div>
          {mods.map((m, i) => {
            const dn = m.items.filter((it) => doneSet.has(it.id)).length;
            const isComplete = dn === m.items.length;
            return (
              <Card
                key={m.id}
                title={
                  <>
                    <span className="mi">{i + 1}</span> {m.title}
                  </>
                }
                right={
                  <span
                    className={`pl ${
                      isComplete ? 'ok' : m.due < new Date() ? 'bad' : 'mute'
                    }`}
                  >
                    {isComplete ? 'Complete' : dueTxt(m.due)}
                  </span>
                }
              >
                <Bar pct={m.items.length ? (dn / m.items.length) * 100 : 0} />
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
                        </Link>
                        <small>
                          {ITEM_TYPE_LABEL[it.type]}
                          {it.mins ? ` · ${it.mins} min` : ''}
                        </small>
                      </li>
                    );
                  })}
                </ul>
              </Card>
            );
          })}
        </div>

        <div>
          <Card title={`Your facilitator${fs.length > 1 ? 's' : ''}`}>
            {fs.map((f) => (
              <div key={f.id} className="pc">
                <Av name={f.name} size={40} />
                <span>
                  <b>{f.name}</b>
                  <small>{f.role}</small>
                </span>
              </div>
            ))}
          </Card>

          <Card title="Your cohort">
            <div className="avs">
              {mates.slice(0, 12).map((e) => (
                <Av key={e.id} name={e.s.name} size={34} />
              ))}
            </div>
            <p className="muted small" style={{ marginTop: 10 }}>
              {mates.length} members in {cohort.name}
            </p>
          </Card>
        </div>
      </div>
    </>
  );
}
