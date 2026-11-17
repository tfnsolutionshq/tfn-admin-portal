import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import { useOverlay } from '@/app/providers/OverlayContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import {
  attPct,
  cohortsOfFac,
  criteria,
  enrolledCount,
  getCohort,
  gradeOf,
  progTitle,
  rosterOf,
} from '@/data/selectors';
import type { ContentItem, QuizQuestion } from '@/data/types';
import { ClassroomView } from '@/shared/components/ClassroomView';
import { Ic } from '@/shared/components/Icon';
import { SessionCard } from '@/shared/components/SessionCard';
import { Av } from '@/shared/components/ui/Avatar';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { DataTable } from '@/shared/components/ui/DataTable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { KpiCard } from '@/shared/components/ui/KpiCard';
import { Bar, Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { TabsBar } from '@/shared/components/ui/TabsBar';
import { fD, uid } from '@/shared/utils/format';
import { NewSessionModal } from './FacSchedulePage';

const ITEM_ICON: Record<string, string> = {
  video: 'video',
  doc: 'file-text',
  assignment: 'pencil',
  quiz: 'clipboard-list',
  live: 'play',
};

function NewModuleModal({ cid }: { cid: string }) {
  const { db, updateDb } = usePlatformData();
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const [title, setTitle] = useState('');
  const [err, setErr] = useState('');

  const handleCreate = () => {
    if (!title.trim()) {
      setErr('Give the module a title');
      return;
    }
    const c = getCohort(db, cid);
    if (!c) return;
    updateDb((draft) => {
      const mods = draft.content[cid] || [];
      const week = mods.length + 1;
      mods.push({
        id: uid('m'),
        title: title.trim(),
        week,
        due: new Date(c.start.getTime() + week * 7 * 86400000),
        published: true,
        items: [],
      });
      draft.content[cid] = mods;
    });
    closeOverlays();
    toast('Module added');
  };

  return (
    <>
      <div className="fld">
        <label>Module title</label>
        <input
          className="inp"
          placeholder="e.g. Week 9: Deployment"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setErr('');
          }}
        />
        {err && <span className="emsg">{err}</span>}
      </div>
      <div className="mf">
        <button type="button" className="btn btn-line" onClick={closeOverlays}>
          Cancel
        </button>
        <button type="button" className="btn btn-brand" onClick={handleCreate}>
          Add module
        </button>
      </div>
    </>
  );
}

function ItemModal({
  cid,
  mid,
  existing,
}: {
  cid: string;
  mid: string;
  existing?: ContentItem;
}) {
  const { updateDb } = usePlatformData();
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const [type, setType] = useState<ContentItem['type']>(existing?.type || 'video');
  const [title, setTitle] = useState(existing?.title || '');
  const [mins, setMins] = useState(String(existing?.mins || 15));
  const [file, setFile] = useState<string | null>(existing?.file || null);
  const [err, setErr] = useState('');

  const handleSave = () => {
    if (!title.trim()) {
      setErr('Enter a title');
      return;
    }
    updateDb((draft) => {
      const mod = (draft.content[cid] || []).find((m) => m.id === mid);
      if (!mod) return;
      if (existing) {
        const it = mod.items.find((x) => x.id === existing.id);
        if (it) {
          it.title = title.trim();
          it.type = type;
          it.mins = Number(mins) || 15;
          it.file = file;
        }
      } else {
        mod.items.push({
          id: uid('it'),
          type,
          title: title.trim(),
          mins: Number(mins) || 15,
          max: 100,
          file,
        });
      }
    });
    closeOverlays();
    toast(existing ? 'Lesson updated' : 'Lesson added');
  };

  return (
    <>
      <div className="fgrid">
        <div className="fld">
          <label>Type</label>
          <CustomDropdown
            value={type}
            options={[
              { v: 'video', l: 'Video lesson' },
              { v: 'doc', l: 'Slides / reading' },
              { v: 'assignment', l: 'Assignment' },
              { v: 'live', l: 'Live session recording' },
            ]}
            onChange={(v) => setType(v as ContentItem['type'])}
          />
        </div>
        <div className="fld">
          <label>Duration (mins)</label>
          <input
            type="number"
            className="inp"
            value={mins}
            onChange={(e) => setMins(e.target.value)}
          />
        </div>
      </div>
      <div className="fld" style={{ marginTop: 12 }}>
        <label>Title</label>
        <input
          className="inp"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setErr('');
          }}
        />
        {err && <span className="emsg">{err}</span>}
      </div>
      <div className="fld">
        <label>Attachment (optional)</label>
        <div className="row">
          <label className="btn btn-line btn-sm" style={{ cursor: 'pointer' }}>
            <Ic name="upload" />
            {file ? 'Replace file' : 'Attach file'}
            <input
              type="file"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) setFile(f.name);
              }}
            />
          </label>
          {file && <span className="pl ok">{file}</span>}
        </div>
      </div>
      <div className="mf">
        <button type="button" className="btn btn-line" onClick={closeOverlays}>
          Cancel
        </button>
        <button type="button" className="btn btn-brand" onClick={handleSave}>
          Save item
        </button>
      </div>
    </>
  );
}

function QuizBuilderModal({ cid, quizId }: { cid: string; quizId?: string }) {
  const { db, updateDb } = usePlatformData();
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const existing = quizId ? db.quizzes[quizId] : undefined;
  const [title, setTitle] = useState(existing?.title || '');
  const [minutes, setMinutes] = useState(String(existing?.minutes || 15));
  const [pass, setPass] = useState(String(existing?.pass || 60));
  const [questions, setQuestions] = useState<QuizQuestion[]>(
    existing?.questions.map((q) => ({ ...q, options: [...q.options] })) || [
      { q: '', options: ['', '', '', ''], correct: 0 },
    ]
  );
  const [err, setErr] = useState('');

  const handleSave = () => {
    if (!title.trim()) {
      setErr('Enter a quiz title');
      return;
    }
    const id = existing ? existing.id : uid('qz');
    updateDb((draft) => {
      draft.quizzes[id] = {
        id,
        cohort: cid,
        title: title.trim(),
        minutes: Number(minutes) || 15,
        pass: Number(pass) || 60,
        questions: questions.filter((q) => q.q.trim()),
        published: true,
      };
      if (!existing) {
        const mod = (draft.content[cid] || [])[0];
        if (mod) {
          mod.items.push({ id, type: 'quiz', title: title.trim(), ref: id });
        }
      }
    });
    closeOverlays();
    toast('Quiz saved');
  };

  return (
    <>
      <div className="fld">
        <label>Quiz title</label>
        <input
          className="inp"
          placeholder="e.g. Week 4 check-in"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setErr('');
          }}
        />
        {err && <span className="emsg">{err}</span>}
      </div>
      <div className="fgrid">
        <div className="fld">
          <label>Time limit (mins)</label>
          <input
            type="number"
            className="inp"
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
          />
        </div>
        <div className="fld">
          <label>Pass mark (%)</label>
          <input
            type="number"
            className="inp"
            value={pass}
            onChange={(e) => setPass(e.target.value)}
          />
        </div>
      </div>

      {questions.map((q, qi) => (
        <div key={qi} className="qcard">
          <div className="qh">
            <b>Question {qi + 1}</b>
            {questions.length > 1 && (
              <button
                type="button"
                className="lnk bad"
                onClick={() => setQuestions((prev) => prev.filter((_, idx) => idx !== qi))}
              >
                Remove
              </button>
            )}
          </div>
          <input
            className="inp sm"
            placeholder="Question prompt"
            value={q.q}
            onChange={(e) => {
              const val = e.target.value;
              setQuestions((prev) => prev.map((x, idx) => (idx === qi ? { ...x, q: val } : x)));
            }}
          />
          {q.options.map((opt, oi) => (
            <div key={oi} className="opt-r">
              <button
                type="button"
                className={`radio ${q.correct === oi ? 'on' : ''}`}
                aria-label={`Mark option ${oi + 1} as correct`}
                onClick={() =>
                  setQuestions((prev) =>
                    prev.map((x, idx) => (idx === qi ? { ...x, correct: oi } : x))
                  )
                }
              >
                {q.correct === oi && <Ic name="check" />}
              </button>
              <input
                className="inp sm"
                placeholder={`Option ${oi + 1}`}
                value={opt}
                onChange={(e) => {
                  const val = e.target.value;
                  setQuestions((prev) =>
                    prev.map((x, idx) =>
                      idx === qi
                        ? { ...x, options: x.options.map((o, oIdx) => (oIdx === oi ? val : o)) }
                        : x
                    )
                  );
                }}
              />
            </div>
          ))}
        </div>
      ))}

      <div className="mf" style={{ justifyContent: 'space-between' }}>
        <button
          type="button"
          className="btn btn-line btn-sm"
          onClick={() =>
            setQuestions((prev) => [...prev, { q: '', options: ['', '', '', ''], correct: 0 }])
          }
        >
          <Ic name="plus" />
          Add question
        </button>
        <div className="row">
          <button type="button" className="btn btn-line" onClick={closeOverlays}>
            Cancel
          </button>
          <button type="button" className="btn btn-brand" onClick={handleSave}>
            Save quiz
          </button>
        </div>
      </div>
    </>
  );
}

export function FacCohortDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { db, updateDb, logAct } = usePlatformData();
  const { openModal } = useOverlay();
  const { toast } = useToast();

  const [tab, setTab] = useState('overview');
  const cohort = id ? getCohort(db, id) : undefined;
  const sessions = cohort ? db.sessions.filter((s) => s.cohort === cohort.id) : [];
  const [attSession, setAttSession] = useState(
    sessions.find((s) => s.past)?.id || sessions[0]?.id || ''
  );

  if (!cohort) return <EmptyState title="Cohort not found" icon="layers" />;

  const roster = rosterOf(db, cohort.id);
  const mods = db.content[cohort.id] || [];
  const quizzes = Object.values(db.quizzes).filter((q) => q.cohort === cohort.id);
  const avgProgress = roster.length
    ? Math.round(roster.reduce((a, b) => a + b.progress, 0) / roster.length)
    : 0;

  return (
    <>
      <PageHeader
        title={cohort.name}
        sub={`${progTitle(db, cohort.prog)} · ${cohort.mode} · ${roster.length} students`}
        crumbs={[{ label: 'My cohorts', to: '/fac/cohorts' }, { label: cohort.name }]}
      />

      <TabsBar
        tabs={[
          { id: 'overview', label: 'Overview' },
          { id: 'roster', label: 'Roster', count: roster.length },
          { id: 'schedule', label: 'Schedule', count: sessions.length },
          { id: 'content', label: 'Content', count: mods.length },
          { id: 'assess', label: 'Assessments', count: quizzes.length },
          { id: 'grades', label: 'Gradebook' },
          { id: 'class', label: 'Classroom' },
          { id: 'attend', label: 'Attendance' },
          { id: 'certs', label: 'Certificates' },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === 'overview' && (
        <div className="kpis">
          <KpiCard label="Students" value={`${roster.length} / ${cohort.cap}`} icon="users" />
          <KpiCard label="Avg progress" value={`${avgProgress}%`} icon="trending-up" tone="accent" />
          <KpiCard label="Sessions" value={sessions.length} icon="calendar-days" />
          <KpiCard label="Modules" value={mods.length} icon="book-open" tone="accent" />
        </div>
      )}

      {tab === 'roster' && (
        <Card>
          <DataTable
            rows={roster}
            rowKey={(e) => e.id}
            cols={[
              {
                header: 'Student',
                render: (e) => (
                  <div className="pc">
                    <Av name={e.s.name} size={32} />
                    <span>
                      <b>{e.s.name}</b>
                      <small>{e.s.email}</small>
                    </span>
                  </div>
                ),
              },
              {
                header: 'Progress',
                render: (e) => (
                  <div className="seatc">
                    <Bar pct={e.progress} />
                    <small>{e.progress}%</small>
                  </div>
                ),
              },
              {
                header: 'Attendance',
                render: (e) => {
                  const pct = attPct(db, e.sid, cohort.id);
                  return pct ? `${pct}%` : '-';
                },
              },
              {
                header: 'Avg grade',
                render: (e) => {
                  const g = gradeOf(db, e.sid, cohort.id);
                  return g !== null ? `${g}%` : `${e.avg}%`;
                },
              },
            ]}
          />
        </Card>
      )}

      {tab === 'schedule' && (
        <Card
          title="Sessions"
          right={
            <button
              type="button"
              className="btn btn-brand btn-sm"
              onClick={() =>
                openModal('Schedule a session', () => <NewSessionModal defaultCohort={cohort.id} />)
              }
            >
              <Ic name="plus" />
              New session
            </button>
          }
        >
          {sessions.map((s) => (
            <SessionCard key={s.id} session={s} />
          ))}
        </Card>
      )}

      {tab === 'content' && (
        <>
          <div className="row" style={{ justifyContent: 'flex-end', marginBottom: 14 }}>
            <button
              type="button"
              className="btn btn-brand btn-sm"
              onClick={() => openModal('Add module', () => <NewModuleModal cid={cohort.id} />)}
            >
              <Ic name="plus" />
              Add module
            </button>
          </div>
          {mods.map((m) => (
            <Card
              key={m.id}
              title={`Week ${m.week}: ${m.title}`}
              right={
                <div className="row">
                  <Pill status={m.published ? 'Published' : 'Draft'} />
                  <button
                    type="button"
                    className="btn btn-line btn-sm"
                    onClick={() =>
                      updateDb((draft) => {
                        const mod = (draft.content[cohort.id] || []).find((x) => x.id === m.id);
                        if (mod) mod.published = !mod.published;
                      })
                    }
                  >
                    {m.published ? 'Unpublish' : 'Publish'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-brand btn-sm"
                    onClick={() =>
                      openModal('Add lesson', () => <ItemModal cid={cohort.id} mid={m.id} />)
                    }
                  >
                    <Ic name="plus" />
                    Add item
                  </button>
                </div>
              }
            >
              <ul className="items">
                {m.items.map((it) => (
                  <li key={it.id}>
                    <span className={`it ${it.type}`}>
                      <Ic name={ITEM_ICON[it.type] || 'file-text'} />
                    </span>
                    <b>
                      {it.title}
                      {it.file && <small style={{ display: 'block' }}>{it.file}</small>}
                    </b>
                    <button
                      type="button"
                      className="iconbtn sm"
                      onClick={() =>
                        openModal('Edit lesson', () => (
                          <ItemModal cid={cohort.id} mid={m.id} existing={it} />
                        ))
                      }
                      aria-label="Edit item"
                    >
                      <Ic name="pencil" />
                    </button>
                    <button
                      type="button"
                      className="iconbtn sm"
                      onClick={() => {
                        updateDb((draft) => {
                          const mod = (draft.content[cohort.id] || []).find((x) => x.id === m.id);
                          if (mod) mod.items = mod.items.filter((x) => x.id !== it.id);
                        });
                        toast('Item removed');
                      }}
                      aria-label="Delete item"
                    >
                      <Ic name="trash-2" />
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </>
      )}

      {tab === 'assess' && (
        <Card
          title="Quizzes"
          right={
            <button
              type="button"
              className="btn btn-brand btn-sm"
              onClick={() =>
                openModal('Quiz builder', () => <QuizBuilderModal cid={cohort.id} />, {
                  wide: true,
                })
              }
            >
              <Ic name="plus" />
              New quiz
            </button>
          }
        >
          <DataTable
            rows={quizzes}
            rowKey={(q) => q.id}
            cols={[
              { header: 'Quiz', render: (q) => <b>{q.title}</b> },
              { header: 'Questions', render: (q) => q.questions.length },
              { header: 'Time limit', render: (q) => `${q.minutes} mins` },
              { header: 'Pass mark', render: (q) => `${q.pass}%` },
              {
                header: '',
                className: 'ra',
                render: (q) => (
                  <button
                    type="button"
                    className="btn btn-line btn-sm"
                    onClick={() =>
                      openModal(
                        'Edit quiz',
                        () => <QuizBuilderModal cid={cohort.id} quizId={q.id} />,
                        { wide: true }
                      )
                    }
                  >
                    Edit
                  </button>
                ),
              },
            ]}
          />
        </Card>
      )}

      {tab === 'grades' && (
        <Card title="Gradebook">
          <div className="tw">
            <table className="tbl grid">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Progress</th>
                  <th>Attendance</th>
                  <th>Average</th>
                </tr>
              </thead>
              <tbody>
                {roster.map((e) => (
                  <tr key={e.id}>
                    <td>
                      <b>{e.s.name}</b>
                    </td>
                    <td>{e.progress}%</td>
                    <td>{attPct(db, e.sid, cohort.id) || '-'}%</td>
                    <td>
                      <b>{gradeOf(db, e.sid, cohort.id) ?? e.avg}%</b>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'class' && <ClassroomView cid={cohort.id} role="fac" />}

      {tab === 'attend' && (
        <Card
          title="Take attendance"
          right={
            <div className="row">
              <div style={{ minWidth: 260 }}>
                <CustomDropdown
                  value={attSession}
                  options={sessions.map((s) => ({
                    v: s.id,
                    l: `${fD(s.start)} · ${s.title}`,
                  }))}
                  onChange={setAttSession}
                />
              </div>
              <button
                type="button"
                className="btn btn-brand btn-sm"
                onClick={() => {
                  updateDb((draft) => {
                    draft.att[attSession] = draft.att[attSession] || {};
                    roster.forEach((e) => {
                      draft.att[attSession][e.sid] = true;
                    });
                  });
                  toast('All students marked present');
                }}
              >
                Mark all present
              </button>
            </div>
          }
        >
          <ul className="atl">
            {roster.map((e) => {
              const present = db.att[attSession]?.[e.sid];
              return (
                <li key={e.id}>
                  <Av name={e.s.name} size={32} />
                  <b>{e.s.name}</b>
                  <div className="segm">
                    <button
                      type="button"
                      className={present === true ? 'on ok' : ''}
                      onClick={() =>
                        updateDb((draft) => {
                          draft.att[attSession] = draft.att[attSession] || {};
                          draft.att[attSession][e.sid] = true;
                        })
                      }
                    >
                      Present
                    </button>
                    <button
                      type="button"
                      className={present === false ? 'on bad' : ''}
                      onClick={() =>
                        updateDb((draft) => {
                          draft.att[attSession] = draft.att[attSession] || {};
                          draft.att[attSession][e.sid] = false;
                        })
                      }
                    >
                      Absent
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {tab === 'certs' && (
        <Card title="Certificate readiness">
          <DataTable
            rows={roster}
            rowKey={(e) => e.id}
            cols={[
              { header: 'Student', render: (e) => <b>{e.s.name}</b> },
              {
                header: 'Completion',
                render: (e) => `${criteria(db, e).checks[0][1]}%`,
              },
              {
                header: 'Attendance',
                render: (e) => `${criteria(db, e).checks[1][1]}%`,
              },
              {
                header: 'Grade',
                render: (e) => `${criteria(db, e).checks[2][1]}%`,
              },
              {
                header: 'Eligible',
                render: (e) =>
                  criteria(db, e).ok ? (
                    <Pill status="Active" text="Ready" />
                  ) : (
                    <Pill status="Draft" text="In progress" />
                  ),
              },
              {
                header: '',
                className: 'ra',
                render: (e) =>
                  e.recommended ? (
                    <Pill status="Active" text="Recommended" />
                  ) : (
                    <button
                      type="button"
                      className="btn btn-line btn-sm"
                      onClick={() => {
                        updateDb((draft) => {
                          const target = draft.enrols.find((x) => x.id === e.id);
                          if (target) {
                            target.recommended = true;
                            target.eligible = true;
                          }
                        });
                        logAct(
                          'Emeka Nwosu',
                          `recommended ${e.s.name} for a certificate`,
                          'badge-check',
                          'certificate'
                        );
                        toast(`Recommended ${e.s.name} for certificate`);
                      }}
                    >
                      Recommend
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

export function FacCohortsPage() {
  const { db } = usePlatformData();
  const { ids } = useAuth();
  const cohorts = cohortsOfFac(db, ids.fac);

  return (
    <>
      <PageHeader title="My cohorts" sub="Cohorts you lead or co-facilitate." />
      <div className="grid3">
        {cohorts.map((c) => {
          const r = rosterOf(db, c.id);
          const avg = r.length
            ? Math.round(r.reduce((a, b) => a + b.progress, 0) / r.length)
            : 0;
          return (
            <Link key={c.id} className="cardlink" to={`/fac/cohorts/${c.id}`}>
              <div className="cl-h">
                <Ic name="layers" />
                <b>{c.name}</b>
                <Pill status={c.status} />
              </div>
              <p className="muted small">
                {progTitle(db, c.prog)} · {c.mode} · {enrolledCount(db, c)} students
              </p>
              <div style={{ marginTop: 12 }}>
                <Bar pct={avg} />
                <small className="muted">{avg}% average progress</small>
              </div>
            </Link>
          );
        })}
      </div>
    </>
  );
}

