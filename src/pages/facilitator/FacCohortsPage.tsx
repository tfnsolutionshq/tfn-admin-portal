import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import { useOverlay } from '@/app/providers/OverlayContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import {
  atRisk,
  attPct,
  cohortsOfFac,
  criteria,
  curMod,
  getCohort,
  getFac,
  gradeOf,
  itemsOf,
  pctOf,
  progTitle,
  rosterOf,
  toGrade,
} from '@/data/selectors';
import type { ContentItem } from '@/data/types';
import { ClassroomView } from '@/shared/components/ClassroomView';
import { Ic } from '@/shared/components/Icon';
import { SessionCard } from '@/shared/components/SessionCard';
import { Av } from '@/shared/components/ui/Avatar';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { DataTable, SearchBox } from '@/shared/components/ui/DataTable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { KpiCard } from '@/shared/components/ui/KpiCard';
import { Bar, Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { TabsBar } from '@/shared/components/ui/TabsBar';
import { ago, fD, fDow, fT, uid, ymd } from '@/shared/utils/format';
import { NewSessionModal } from './FacSchedulePage';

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

function NewModuleModal({ cid }: { cid: string }) {
  const { db, updateDb, logAct } = usePlatformData();
  const { ids } = useAuth();
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const fac = getFac(db, ids.fac) || db.facs[0];
  const defDue = new Date();
  defDue.setDate(defDue.getDate() + 14);
  const [title, setTitle] = useState('');
  const [due, setDue] = useState(ymd(defDue));
  const [errs, setErrs] = useState<{ title?: string; due?: string }>({});

  const handleCreate = () => {
    const nextErrs: { title?: string; due?: string } = {};
    if (!title.trim()) nextErrs.title = 'Enter a title';
    if (!due) nextErrs.due = 'Choose a due date';
    setErrs(nextErrs);
    if (Object.keys(nextErrs).length) return;

    const c = getCohort(db, cid);
    if (!c) return;
    updateDb((draft) => {
      const mods = draft.content[cid] || [];
      mods.push({
        id: `${cid}-m${uid('n')}`,
        title: title.trim(),
        week: mods.length + 1,
        due: new Date(`${due}T00:00:00`),
        published: true,
        items: [],
      });
      draft.content[cid] = mods;
    });
    logAct(fac.name, `added module "${title.trim()}" to ${c.name}`, 'book-open', 'learning');
    closeOverlays();
    toast('Module added');
  };

  return (
    <>
      <div className="fld">
        <label>Module title</label>
        <input className="inp" value={title} onChange={(e) => setTitle(e.target.value)} />
        {errs.title && <span className="emsg">{errs.title}</span>}
      </div>
      <div className="fld">
        <label>Completion due date</label>
        <input type="date" className="inp" value={due} onChange={(e) => setDue(e.target.value)} />
        {errs.due && <span className="emsg">{errs.due}</span>}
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
  const { db, updateDb, logAct } = usePlatformData();
  const { ids } = useAuth();
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const fac = getFac(db, ids.fac) || db.facs[0];
  const [type, setType] = useState<ContentItem['type']>(existing?.type || 'video');
  const [title, setTitle] = useState(existing?.title || '');
  const [mins, setMins] = useState(existing?.mins ? String(existing.mins) : '');
  const [url, setUrl] = useState(existing?.url || '');
  const [file, setFile] = useState<string | null>(existing?.file || null);
  const [err, setErr] = useState('');

  const isFileType = type === 'doc';

  const handleSave = () => {
    if (!title.trim()) {
      setErr('Enter a title');
      return;
    }
    const modTitle = (db.content[cid] || []).find((m) => m.id === mid)?.title || '';
    updateDb((draft) => {
      const mod = (draft.content[cid] || []).find((m) => m.id === mid);
      if (!mod) return;
      if (existing) {
        const it = mod.items.find((x) => x.id === existing.id);
        if (it) {
          it.type = type;
          it.title = title.trim();
          it.mins = Number(mins) || undefined;
          it.url = url.trim() || undefined;
          it.file = file;
        }
      } else {
        mod.items.push({
          id: `${mod.id}-${uid('i')}`,
          type,
          title: title.trim(),
          mins: Number(mins) || undefined,
          url: url.trim() || undefined,
          file,
          max: 100,
        });
      }
    });
    logAct(
      fac.name,
      `${existing ? 'edited' : 'added'} "${title.trim()}" ${existing ? 'in' : 'to'} ${modTitle}`,
      existing ? 'pencil' : 'book-open',
      'learning'
    );
    closeOverlays();
    toast(existing ? 'Item updated' : 'Item added. Students see it now.');
  };

  return (
    <>
      <div className="fld">
        <label>Type</label>
        <CustomDropdown
          value={type}
          options={[
            { v: 'video', l: 'Video lesson' },
            { v: 'doc', l: 'Document or slides' },
            { v: 'assignment', l: 'Assignment' },
            { v: 'live', l: 'Live class link' },
          ]}
          onChange={(v) => setType(v as ContentItem['type'])}
        />
      </div>
      <div className="fld">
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
      {type === 'video' && (
        <div className="fld">
          <label>Length (minutes)</label>
          <input
            type="number"
            className="inp"
            value={mins}
            onChange={(e) => setMins(e.target.value)}
          />
        </div>
      )}
      <div className="fld">
        <label>
          {isFileType
            ? 'Attach a file, or paste a link — whichever you have'
            : 'Link (optional)'}
        </label>
        {isFileType && (
          <div className="row">
            <label className="btn btn-line btn-sm" style={{ cursor: 'pointer' }}>
              <Ic name="upload" />
              Upload file
              <input
                type="file"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    setFile(f.name);
                    setUrl('');
                  }
                }}
              />
            </label>
          </div>
        )}
        {file && (
          <div className="post-att" style={{ marginTop: 8 }}>
            <Ic name="paperclip" />
            <span>{file}</span>
          </div>
        )}
        <input
          className="inp"
          style={{ marginTop: 8 }}
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://..."
          aria-label="Link"
        />
      </div>
      <div className="mf">
        <button type="button" className="btn btn-line" onClick={closeOverlays}>
          Cancel
        </button>
        <button type="button" className="btn btn-brand" onClick={handleSave}>
          {existing ? 'Save changes' : 'Add item'}
        </button>
      </div>
    </>
  );
}

function QuizBuilderModal({ cid }: { cid: string }) {
  const { db, updateDb, logAct } = usePlatformData();
  const { ids } = useAuth();
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const fac = getFac(db, ids.fac) || db.facs[0];
  const mods = db.content[cid] || [];
  const cohort = getCohort(db, cid);

  const [title, setTitle] = useState('');
  const [modId, setModId] = useState('');
  const [pass, setPass] = useState('60');
  const [minutes, setMinutes] = useState('15');
  const [qs, setQs] = useState([{ q: '', o: ['', '', '', ''], c: 0 }]);
  const [errs, setErrs] = useState<Record<string, string>>({});

  const handlePublish = () => {
    const nextErrs: Record<string, string> = {};
    if (!title.trim()) nextErrs.title = 'Enter a title';
    if (!modId) nextErrs.mod = 'Choose a module';
    qs.forEach((x, i) => {
      if (!x.q.trim()) nextErrs[`q${i}`] = 'Enter the question';
      else if (x.o.filter((o) => o.trim()).length < 2) nextErrs[`q${i}`] = 'Add at least two options';
      else if (!x.o[x.c].trim()) nextErrs[`q${i}`] = 'The correct option is empty';
    });
    setErrs(nextErrs);
    if (Object.keys(nextErrs).length) return;

    const id = `${modId}-${uid('q')}`;
    const cleanQs = qs.map((x) => {
      const opts = x.o.map((o, i) => ({ o: o.trim(), i })).filter((o) => o.o);
      return {
        q: x.q.trim(),
        options: opts.map((o) => o.o),
        correct: opts.findIndex((o) => o.i === x.c),
      };
    });

    updateDb((draft) => {
      draft.quizzes[id] = {
        id,
        cohort: cid,
        title: title.trim(),
        minutes: Number(minutes) || 10,
        pass: Number(pass) || 60,
        questions: cleanQs,
        published: true,
      };
      const mod = (draft.content[cid] || []).find((m) => m.id === modId);
      if (mod) mod.items.push({ id, type: 'quiz', title: title.trim(), ref: id });
    });
    logAct(
      fac.name,
      `published quiz "${title.trim()}" for ${cohort?.name || cid}`,
      'clipboard-list',
      'learning'
    );
    closeOverlays();
    toast('Quiz published. Students can take it now.');
  };

  return (
    <>
      <div className="fgrid">
        <div className="fld">
          <label htmlFor="qb-t">Quiz title</label>
          <input
            id="qb-t"
            className="inp"
            placeholder="e.g. Module 3 check"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          {errs.title && <span className="emsg">{errs.title}</span>}
        </div>
        <div className="fld">
          <label>Attach to module</label>
          <CustomDropdown
            value={modId}
            options={mods.map((m, i) => ({ v: m.id, l: `${i + 1}. ${m.title}` }))}
            onChange={setModId}
            placeholder="Choose a module"
          />
          {errs.mod && <span className="emsg">{errs.mod}</span>}
        </div>
        <div className="fld">
          <label htmlFor="qb-p">Pass mark (%)</label>
          <input
            id="qb-p"
            type="number"
            className="inp"
            value={pass}
            onChange={(e) => setPass(e.target.value)}
          />
        </div>
        <div className="fld">
          <label htmlFor="qb-m">Time limit (minutes)</label>
          <input
            id="qb-m"
            type="number"
            className="inp"
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
          />
        </div>
      </div>

      {qs.map((x, i) => (
        <div key={i} className="qcard">
          <div className="qh">
            <b>Question {i + 1}</b>
            {qs.length > 1 && (
              <button
                type="button"
                className="lnk bad"
                onClick={() => setQs((prev) => prev.filter((_, idx) => idx !== i))}
              >
                <Ic name="trash-2" />
                Remove
              </button>
            )}
          </div>
          <input
            className="inp"
            placeholder="Type the question"
            value={x.q}
            aria-label={`Question ${i + 1}`}
            onChange={(e) => {
              const val = e.target.value;
              setQs((prev) => prev.map((item, idx) => (idx === i ? { ...item, q: val } : item)));
            }}
          />
          {x.o.map((o, j) => (
            <div key={j} className="opt-r">
              <button
                type="button"
                className={`radio ${x.c === j ? 'on' : ''}`}
                aria-label={`Mark option ${j + 1} correct`}
                aria-pressed={x.c === j}
                onClick={() =>
                  setQs((prev) =>
                    prev.map((item, idx) => (idx === i ? { ...item, c: j } : item))
                  )
                }
              >
                {x.c === j && <Ic name="check" />}
              </button>
              <input
                className="inp sm"
                placeholder={`Option ${j + 1}`}
                value={o}
                aria-label={`Option ${j + 1}`}
                onChange={(e) => {
                  const val = e.target.value;
                  setQs((prev) =>
                    prev.map((item, idx) =>
                      idx === i
                        ? { ...item, o: item.o.map((opt, oi) => (oi === j ? val : opt)) }
                        : item
                    )
                  );
                }}
              />
            </div>
          ))}
          <small className="muted">
            Tap the circle to mark the correct answer. Quizzes are graded automatically.
          </small>
          {errs[`q${i}`] && <span className="emsg">{errs[`q${i}`]}</span>}
        </div>
      ))}

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          onClick={() => setQs((prev) => [...prev, { q: '', o: ['', '', '', ''], c: 0 }])}
        >
          <Ic name="plus" />
          Add question
        </button>
        <span style={{ flex: 1 }} />
        <button type="button" className="btn btn-line" onClick={closeOverlays}>
          Cancel
        </button>
        <button type="button" className="btn btn-brand" onClick={handlePublish}>
          Publish quiz
        </button>
      </div>
    </>
  );
}

export function FacCohortDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { db, updateDb, logAct } = usePlatformData();
  const { ids } = useAuth();
  const { openModal } = useOverlay();
  const { toast } = useToast();

  const [tab, setTab] = useState('overview');
  const [rosterSearch, setRosterSearch] = useState('');
  const [attSession, setAttSession] = useState('');

  const fac = getFac(db, ids.fac) || db.facs[0];
  const cohort = id ? getCohort(db, id) : undefined;
  if (!cohort) return <EmptyState title="Cohort not found" icon="layers" />;

  const roster = rosterOf(db, cohort.id);
  const mods = db.content[cohort.id] || [];
  const quizzes = Object.values(db.quizzes).filter((q) => q.cohort === cohort.id);
  const sessions = db.sessions.filter((s) => s.cohort === cohort.id);
  const upcoming = sessions
    .filter((s) => !s.past)
    .sort((a, b) => a.start.getTime() - b.start.getTime());
  const pastSessions = sessions
    .filter((s) => s.past || s.start <= new Date())
    .sort((a, b) => b.start.getTime() - a.start.getTime());

  const avg = roster.length
    ? Math.round(roster.reduce((a, e) => a + pctOf(db, e, cohort.id), 0) / roster.length)
    : 0;
  const ats = roster.map((e) => attPct(db, e.sid, cohort.id)).filter(Boolean);
  const avgAtt = ats.length ? Math.round(ats.reduce((a, b) => a + b, 0) / ats.length) : 0;
  const risk = atRisk(db, cohort.id);
  const toGradeHere = toGrade(db, ids.fac).filter((s) => s.cohort === cohort.id).length;
  const cur = mods.length ? curMod(db, cohort) : 0;

  const filteredRoster = roster.filter(
    (e) => !rosterSearch.trim() || e.s.name.toLowerCase().includes(rosterSearch.trim().toLowerCase())
  );

  const activeAttSessionId =
    attSession && pastSessions.some((s) => s.id === attSession)
      ? attSession
      : pastSessions[0]?.id || '';

  const gradebookItems = itemsOf(db, cohort.id)
    .filter((i) => (i.type === 'assignment' || i.type === 'quiz') && i.mod.week <= cur + 1)
    .slice(0, 6);

  const assignments = mods.flatMap((m) =>
    m.items.filter((i) => i.type === 'assignment').map((i) => ({ ...i, m }))
  );

  return (
    <>
      <PageHeader
        title={cohort.name}
        sub={`${progTitle(db, cohort.prog)} · ${cohort.mode} · ${roster.length} students`}
        crumbs={[{ label: 'My cohorts', to: '/fac/cohorts' }, { label: cohort.name }]}
        actions={
          <>
            <button
              type="button"
              className="btn btn-line btn-sm"
              onClick={() => setTab('class')}
            >
              <Ic name="megaphone" />
              Post announcement
            </button>
            <button
              type="button"
              className="btn btn-brand btn-sm"
              onClick={() =>
                openModal('Schedule a session', () => <NewSessionModal defaultCohort={cohort.id} />)
              }
            >
              <Ic name="plus" />
              Schedule a session
            </button>
          </>
        }
      />

      <TabsBar
        tabs={[
          { id: 'overview', label: 'Overview' },
          { id: 'roster', label: 'Roster' },
          { id: 'schedule', label: 'Schedule' },
          { id: 'content', label: 'Content' },
          { id: 'assess', label: 'Assessments' },
          { id: 'grades', label: 'Gradebook' },
          { id: 'class', label: 'Classroom' },
          { id: 'attend', label: 'Attendance' },
          { id: 'certs', label: 'Certificates' },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === 'overview' && (
        <>
          <div className="kpis">
            <KpiCard
              label="Average progress"
              value={`${avg}%`}
              sub="Across the cohort"
              icon="trending-up"
            />
            <KpiCard
              label="Average attendance"
              value={avgAtt ? `${avgAtt}%` : '-'}
              sub="Past sessions"
              icon="users"
              tone="accent"
            />
            <KpiCard
              label="At risk"
              value={risk.length}
              sub="Students to support"
              icon="triangle-alert"
            />
            <KpiCard
              label="To grade"
              value={toGradeHere}
              sub="Submissions"
              icon="clipboard-check"
              tone="accent"
            />
          </div>

          <div className="cols c2">
            <Card title="Module timeline">
              {mods.length ? (
                <ol className="tl">
                  {mods.map((m, i) => {
                    const done = i < cur ? 90 - i * 2 : i === cur ? 45 : 0;
                    return (
                      <li key={m.id} className={i < cur ? 'done' : i === cur ? 'cur' : ''}>
                        <span className="tl-d" />
                        <div>
                          <b>{m.title}</b>
                          <small>
                            Due {fD(m.due)} · {m.items.length} items
                          </small>
                          <Bar pct={done} />
                          <small>{done}% of class complete</small>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <p className="muted">No modules yet.</p>
              )}
            </Card>

            <div>
              <Card title="Needs attention">
                {risk.length ? (
                  <ul className="feed">
                    {risk.slice(0, 6).map((e) => (
                      <li key={e.id}>
                        <Av name={e.s.name} size={30} />
                        <span>
                          <b>{e.s.name}</b>
                          <small>
                            {pctOf(db, e, cohort.id)}% complete · active {ago(e.last)}
                          </small>
                        </span>
                        <button
                          type="button"
                          className="btn btn-line btn-sm"
                          onClick={() => {
                            logAct(fac.name, `sent a nudge to ${e.s.name}`, 'send', 'learning');
                            toast(`Reminder sent to ${e.s.name}`, 'send');
                          }}
                        >
                          Nudge
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState title="Everyone is on track" icon="circle-check" />
                )}
              </Card>

              <Card title="Next sessions">
                {upcoming.length ? (
                  upcoming.slice(0, 2).map((s) => <SessionCard key={s.id} session={s} />)
                ) : (
                  <EmptyState title="None scheduled" icon="calendar-days" />
                )}
              </Card>
            </div>
          </div>
        </>
      )}

      {tab === 'roster' && (
        <>
          <div className="toolbar">
            <SearchBox
              value={rosterSearch}
              onChange={setRosterSearch}
              placeholder="Search students"
            />
            <span className="muted">{roster.length} students</span>
          </div>
          <Card>
            <DataTable
              rows={filteredRoster}
              rowKey={(e) => e.id}
              emptyTitle="No students match"
              cols={[
                {
                  header: 'Student',
                  render: (e) => (
                    <div className="pc">
                      <Av name={e.s.name} size={30} />
                      <span>
                        <b>{e.s.name}</b>
                        <small>{e.s.leaderboard ? `${e.s.points} points` : ''}</small>
                      </span>
                    </div>
                  ),
                },
                {
                  header: 'Progress',
                  render: (e) => {
                    const p = pctOf(db, e, cohort.id);
                    return (
                      <div className="seatc">
                        <Bar pct={p} tone={p < 35 ? 'warn' : ''} />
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
                {
                  header: 'Grade',
                  render: (e) => {
                    const g = gradeOf(db, e.sid, cohort.id);
                    return g === null ? <span className="muted">-</span> : `${g}%`;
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
                      onClick={() => {
                        logAct(fac.name, `sent a nudge to ${e.s.name}`, 'send', 'learning');
                        toast(`Reminder sent to ${e.s.name}`, 'send');
                      }}
                    >
                      Nudge
                    </button>
                  ),
                },
              ]}
            />
          </Card>
        </>
      )}

      {tab === 'schedule' && (
        <div className="cols c2">
          <Card
            title="Upcoming"
            right={
              <button
                type="button"
                className="btn btn-brand btn-sm"
                onClick={() =>
                  openModal('Schedule a session', () => <NewSessionModal defaultCohort={cohort.id} />)
                }
              >
                <Ic name="plus" />
                Schedule a session
              </button>
            }
          >
            {upcoming.length ? (
              upcoming.map((s) => (
                <SessionCard
                  key={s.id}
                  session={s}
                  actions={
                    <button
                      type="button"
                      className="btn btn-line btn-sm"
                      onClick={() => {
                        updateDb((draft) => {
                          draft.sessions = draft.sessions.filter((x) => x.id !== s.id);
                        });
                        toast('Session cancelled. Students are notified.');
                      }}
                    >
                      Cancel
                    </button>
                  }
                />
              ))
            ) : (
              <EmptyState
                title="No upcoming sessions"
                text="Schedule one for this cohort."
                icon="calendar-days"
              />
            )}
          </Card>

          <Card title="Past sessions">
            {pastSessions.length ? (
              pastSessions.slice(0, 6).map((s) => (
                <SessionCard
                  key={s.id}
                  session={s}
                  actions={
                    <button
                      type="button"
                      className="btn btn-line btn-sm"
                      onClick={() => {
                        setAttSession(s.id);
                        setTab('attend');
                      }}
                    >
                      Attendance
                    </button>
                  }
                />
              ))
            ) : (
              <EmptyState title="No past sessions" icon="clock" />
            )}
          </Card>
        </div>
      )}

      {tab === 'content' && (
        <>
          <div className="toolbar">
            <span className="muted">
              Students see published modules in this order. Cohort materials sit on top of the
              programme curriculum.
            </span>
            <button
              type="button"
              className="btn btn-brand btn-sm"
              onClick={() => openModal('Add a module', () => <NewModuleModal cid={cohort.id} />)}
            >
              <Ic name="plus" />
              Add module
            </button>
          </div>
          {mods.length ? (
            mods.map((m, i) => (
              <Card
                key={m.id}
                title={
                  <>
                    <span className="mi">{i + 1}</span> {m.title}
                  </>
                }
                right={
                  <div className="row">
                    <span className={`pl ${m.published ? 'ok' : 'mute'}`}>
                      {m.published ? 'Published' : 'Hidden'}
                    </span>
                    <span className="pl warn">Due {fD(m.due)}</span>
                    <button
                      type="button"
                      className="btn btn-line btn-sm"
                      onClick={() => {
                        const next = !m.published;
                        updateDb((draft) => {
                          const mod = (draft.content[cohort.id] || []).find((x) => x.id === m.id);
                          if (mod) mod.published = next;
                        });
                        toast(next ? 'Module published to students' : 'Module hidden from students');
                      }}
                    >
                      {m.published ? 'Hide' : 'Publish'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-line btn-sm"
                      onClick={() =>
                        openModal('Add an item', () => <ItemModal cid={cohort.id} mid={m.id} />)
                      }
                    >
                      <Ic name="plus" />
                      Add item
                    </button>
                    <button
                      type="button"
                      className="btn btn-line btn-sm"
                      onClick={() => {
                        if (
                          !window.confirm(
                            'Delete this module and every item inside it? This cannot be undone.'
                          )
                        ) {
                          return;
                        }
                        updateDb((draft) => {
                          draft.content[cohort.id] = (draft.content[cohort.id] || []).filter(
                            (x) => x.id !== m.id
                          );
                        });
                        logAct(fac.name, `deleted a module from ${cohort.name}`, 'trash-2', 'learning');
                        toast('Module deleted');
                      }}
                    >
                      <Ic name="trash-2" />
                      Delete module
                    </button>
                  </div>
                }
              >
                <ul className="items">
                  {m.items.length ? (
                    m.items.map((it) => (
                      <li key={it.id}>
                        <span className={`it ${it.type}`}>
                          <Ic name={ITEM_ICON[it.type] || 'file-text'} />
                        </span>
                        <b>{it.title}</b>
                        <small>
                          {ITEM_TYPE_LABEL[it.type]}
                          {it.mins ? ` · ${it.mins} min` : ''}
                          {it.url
                            ? ` · ${it.url.length > 28 ? `${it.url.slice(0, 28)}…` : it.url}`
                            : ''}
                        </small>
                        {it.type !== 'quiz' && (
                          <button
                            type="button"
                            className="iconbtn sm"
                            onClick={() =>
                              openModal('Edit item', () => (
                                <ItemModal cid={cohort.id} mid={m.id} existing={it} />
                              ))
                            }
                            aria-label="Edit item"
                          >
                            <Ic name="pencil" />
                          </button>
                        )}
                        <button
                          type="button"
                          className="iconbtn sm"
                          onClick={() => {
                            updateDb((draft) => {
                              const mod = (draft.content[cohort.id] || []).find(
                                (x) => x.id === m.id
                              );
                              if (mod) mod.items = mod.items.filter((x) => x.id !== it.id);
                            });
                            toast('Item removed');
                          }}
                          aria-label="Remove item"
                        >
                          <Ic name="trash-2" />
                        </button>
                      </li>
                    ))
                  ) : (
                    <li className="muted">No items yet</li>
                  )}
                </ul>
              </Card>
            ))
          ) : (
            <EmptyState title="No modules yet" text="Add your first module." icon="book-open" />
          )}
        </>
      )}

      {tab === 'assess' && (
        <div className="cols c2">
          <Card
            title="Quizzes"
            right={
              <button
                type="button"
                className="btn btn-brand btn-sm"
                onClick={() =>
                  openModal('Create a quiz', () => <QuizBuilderModal cid={cohort.id} />, {
                    wide: true,
                  })
                }
              >
                <Ic name="plus" />
                Create quiz
              </button>
            }
          >
            <DataTable
              rows={quizzes}
              rowKey={(q) => q.id}
              emptyTitle="No quizzes yet"
              cols={[
                {
                  header: 'Quiz',
                  render: (q) => (
                    <>
                      <b>{q.title}</b>
                      <small className="sub">
                        {q.questions.length} questions · pass {q.pass}% · {q.minutes} min
                      </small>
                    </>
                  ),
                },
                {
                  header: 'Attempts',
                  render: (q) => db.attempts.filter((a) => a.qz === q.id).length,
                },
                {
                  header: 'Status',
                  render: (q) => <Pill status={q.published ? 'Published' : 'Draft'} />,
                },
              ]}
            />
          </Card>

          <Card
            title="Assignments"
            right={
              <Link className="btn btn-line btn-sm" to="/fac/grading">
                Open grading queue
              </Link>
            }
          >
            <DataTable
              rows={assignments}
              rowKey={(a) => a.id}
              emptyTitle="No assignments yet"
              cols={[
                {
                  header: 'Assignment',
                  render: (a) => (
                    <>
                      <b>{a.title}</b>
                      <small className="sub">Due {fD(a.m.due)}</small>
                    </>
                  ),
                },
                {
                  header: 'Submitted',
                  render: (a) => db.subs.filter((s) => s.item === a.id).length,
                },
                {
                  header: 'To grade',
                  render: (a) =>
                    db.subs.filter((s) => s.item === a.id && s.status === 'Submitted').length,
                },
              ]}
            />
          </Card>
        </div>
      )}

      {tab === 'grades' && (
        <Card title="Gradebook">
          <div className="tw">
            <table className="tbl grid">
              <thead>
                <tr>
                  <th>Student</th>
                  {gradebookItems.map((i) => (
                    <th key={i.id} className="c" title={i.title}>
                      {i.type === 'quiz' ? 'Quiz ' : 'Asg '}
                      {i.mod.week}
                    </th>
                  ))}
                  <th className="c">Average</th>
                </tr>
              </thead>
              <tbody>
                {roster.slice(0, 25).map((e) => (
                  <tr key={e.id}>
                    <td>
                      <b>{e.s.name}</b>
                    </td>
                    {gradebookItems.map((it) => {
                      if (it.type === 'assignment') {
                        const s = db.subs.find((x) => x.item === it.id && x.sid === e.sid);
                        return (
                          <td key={it.id} className="c">
                            {s ? (
                              s.status === 'Graded' ? (
                                <b>{s.score}</b>
                              ) : (
                                <span className="pl warn">To grade</span>
                              )
                            ) : (
                              <span className="muted">-</span>
                            )}
                          </td>
                        );
                      }
                      const a = db.attempts
                        .filter((x) => x.qz === it.ref && x.sid === e.sid)
                        .sort((p, q) => q.at.getTime() - p.at.getTime())[0];
                      return (
                        <td key={it.id} className="c">
                          {a ? (
                            <b>{Math.round((a.score / a.total) * 100)}</b>
                          ) : (
                            <span className="muted">-</span>
                          )}
                        </td>
                      );
                    })}
                    <td className="c">
                      <b>{gradeOf(db, e.sid, cohort.id) ?? '-'}</b>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'class' && (
        <ClassroomView
          cid={cohort.id}
          role="fac"
          note="Announcements notify every student. Admin can read this classroom."
        />
      )}

      {tab === 'attend' &&
        (pastSessions.length ? (
          <>
            <div className="toolbar">
              <div style={{ minWidth: 280 }}>
                <CustomDropdown
                  value={activeAttSessionId}
                  options={pastSessions.slice(0, 12).map((x) => ({
                    v: x.id,
                    l: `${fD(x.start)}: ${x.title.slice(0, 34)}`,
                  }))}
                  onChange={setAttSession}
                />
              </div>
              <span className="muted">
                {roster.filter((e) => db.att[activeAttSessionId]?.[e.sid]).length} of{' '}
                {roster.length} present
              </span>
              <button
                type="button"
                className="btn btn-line btn-sm"
                onClick={() => {
                  const s = pastSessions.find((x) => x.id === activeAttSessionId);
                  updateDb((draft) => {
                    draft.att[activeAttSessionId] = draft.att[activeAttSessionId] || {};
                    roster.forEach((e) => {
                      draft.att[activeAttSessionId][e.sid] = true;
                    });
                  });
                  if (s) logAct(fac.name, `marked attendance for ${s.title}`, 'calendar-days', 'learning');
                  toast('Everyone marked present');
                }}
              >
                Mark all present
              </button>
            </div>
            <Card>
              <ul className="atl">
                {roster.map((e) => {
                  const rec = db.att[activeAttSessionId] || {};
                  const isPresent = Boolean(rec[e.sid]);
                  return (
                    <li key={e.id}>
                      <Av name={e.s.name} size={30} />
                      <b>{e.s.name}</b>
                      <div className="segm">
                        <button
                          type="button"
                          className={isPresent ? 'on ok' : ''}
                          onClick={() =>
                            updateDb((draft) => {
                              draft.att[activeAttSessionId] = draft.att[activeAttSessionId] || {};
                              draft.att[activeAttSessionId][e.sid] = true;
                            })
                          }
                        >
                          Present
                        </button>
                        <button
                          type="button"
                          className={!isPresent ? 'on bad' : ''}
                          onClick={() =>
                            updateDb((draft) => {
                              draft.att[activeAttSessionId] = draft.att[activeAttSessionId] || {};
                              draft.att[activeAttSessionId][e.sid] = false;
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
          </>
        ) : (
          <Card title="Attendance">
            <EmptyState
              title="No sessions have started yet"
              text="Attendance opens when a session begins."
              icon="calendar-days"
            />
          </Card>
        ))}

      {tab === 'certs' && (
        <Card title="Certificate readiness">
          <p className="muted" style={{ marginBottom: 14 }}>
            Rules set by admin: completion {db.rules.completion}%, attendance {db.rules.attendance}%,
            average grade {db.rules.pass}%. When a student meets them, recommend a certificate and
            admin issues it.
          </p>
          <DataTable
            rows={roster.slice(0, 30)}
            rowKey={(e) => e.id}
            cols={[
              { header: 'Student', render: (e) => <b>{e.s.name}</b> },
              ...([0, 1, 2] as const).map((idx) => ({
                header: ['Completion', 'Attendance', 'Average'][idx],
                render: (e: (typeof roster)[number]) => {
                  const k = criteria(db, e).checks[idx];
                  return <span className={`pl ${k[3] ? 'ok' : 'warn'}`}>{k[1]}%</span>;
                },
              })),
              {
                header: 'Status',
                render: (e) =>
                  e.recommended ? (
                    <Pill status="Awarded" text="Recommended" />
                  ) : criteria(db, e).ok ? (
                    <Pill status="Active" text="Eligible" />
                  ) : (
                    <Pill status="In progress" />
                  ),
              },
              {
                header: '',
                className: 'ra',
                render: (e) =>
                  criteria(db, e).ok && !e.recommended ? (
                    <button
                      type="button"
                      className="btn btn-brand btn-sm"
                      onClick={() => {
                        updateDb((draft) => {
                          const target = draft.enrols.find((x) => x.id === e.id);
                          if (target) {
                            target.recommended = true;
                            target.eligible = true;
                          }
                        });
                        logAct(
                          fac.name,
                          `recommended a certificate for ${e.s.name}`,
                          'badge-check',
                          'certificate'
                        );
                        toast('Recommended. Admin will issue the certificate.');
                      }}
                    >
                      Recommend
                    </button>
                  ) : null,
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
      <PageHeader
        title="My cohorts"
        sub="Open a cohort to manage its roster, content, assessments and classroom."
      />
      <div className="grid3">
        {cohorts.length ? (
          cohorts.map((c) => {
            const r = rosterOf(db, c.id);
            const avg = r.length
              ? Math.round(r.reduce((a, e) => a + pctOf(db, e, c.id), 0) / r.length)
              : 0;
            const nx = db.sessions
              .filter((s) => s.cohort === c.id && !s.past)
              .sort((a, b) => a.start.getTime() - b.start.getTime())[0];
            return (
              <Link key={c.id} className="cardlink" to={`/fac/cohorts/${c.id}`}>
                <div className="cl-h">
                  <Ic name="layers" />
                  <b>{c.name}</b>
                  <Pill status={c.status} />
                </div>
                <p className="muted">
                  {progTitle(db, c.prog)} · {c.mode}
                </p>
                <div className="seatc" style={{ marginTop: 10 }}>
                  <Bar pct={avg} />
                  <small>{avg}% average progress</small>
                </div>
                <p className="cl-last">
                  {r.length} students ·{' '}
                  {nx ? `Next: ${fDow(nx.start)} ${fT(nx.start)}` : 'No upcoming sessions'}
                </p>
              </Link>
            );
          })
        ) : (
          <EmptyState
            title="No cohorts assigned yet"
            text="Admin will assign you to a cohort."
            icon="layers"
          />
        )}
      </div>
    </>
  );
}
