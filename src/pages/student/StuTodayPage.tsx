import { Link } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import { curMod, facOfCohort, getStudent, itemsOf, progressOf } from '@/data/selectors';
import { Ic } from '@/shared/components/Icon';
import { SessionCard } from '@/shared/components/SessionCard';
import { Av } from '@/shared/components/ui/Avatar';
import { ProgressRing } from '@/shared/components/ui/Charts';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { Card } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ago } from '@/shared/utils/format';
import { downloadSessionIcs } from '@/shared/utils/ics';
import { ProgSwitchChips, useStudentCohort } from './studentHelpers';

const ITEM_ICON: Record<string, string> = {
  video: 'video',
  doc: 'file-text',
  assignment: 'pencil',
  quiz: 'clipboard-list',
  live: 'play',
};

function dueTxt(d: Date): string {
  const n = Math.round((d.getTime() - Date.now()) / 86400000);
  return n < 0 ? 'Overdue' : n === 0 ? 'Due today' : n === 1 ? 'Due tomorrow' : `Due in ${n} days`;
}

export function StuTodayPage() {
  const { db } = usePlatformData();
  const { ids, user } = useAuth();
  const { toast } = useToast();
  const { activeEnrols, cohort, setSelectedCohort } = useStudentCohort();

  const student = getStudent(db, ids.stu)!;
  if (!cohort) return null;

  const doneSet = new Set(db.done[`${student.id}|${cohort.id}`] || []);
  const items = itemsOf(db, cohort.id);
  const nx = items.find((it) => !doneSet.has(it.id));
  const cm = curMod(db, cohort);
  const deadlines = items
    .filter(
      (it) =>
        ['assignment', 'quiz'].includes(it.type) &&
        !doneSet.has(it.id) &&
        it.mod.week <= cm + 2
    )
    .sort((a, b) => a.mod.due.getTime() - b.mod.due.getTime())
    .slice(0, 4);

  const nextSess = db.sessions
    .filter((x) => x.cohort === cohort.id && !x.past)
    .sort((a, b) => a.start.getTime() - b.start.getTime())[0];

  const anns = db.posts
    .filter((p) => p.cohort === cohort.id && p.kind === 'announcement')
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.at.getTime() - a.at.getTime())
    .slice(0, 2);

  const pct = progressOf(db, student.id, cohort.id);

  return (
    <>
      <div className="hero-s">
        <div>
          <span className="pl lt">{cohort.name}</span>
          <h1>Hi {(user?.name || student.name).split(' ')[0]}, let's keep going</h1>
          <p>
            {nx ? `Up next: ${nx.title}` : 'You have finished everything so far. Great work.'}
          </p>
          {nx && (
            <Link className="btn btn-accent" to={`/stu/learn/item/${nx.id}`}>
              <Ic name="play" />
              Continue learning
            </Link>
          )}
        </div>
        <div className="hs-st">
          <div>
            <b>{student.streak}</b>
            <small>day streak</small>
          </div>
          <div>
            <b>{student.points}</b>
            <small>points</small>
          </div>
          <ProgressRing pct={pct} size={74} />
        </div>
      </div>

      <ProgSwitchChips
        activeEnrols={activeEnrols}
        currentId={cohort.id}
        onChange={setSelectedCohort}
      />

      <div className="cols c21">
        <div>
          <Card title="Next session" right={<Link to="/stu/schedule">Schedule</Link>}>
            {nextSess ? (
              <SessionCard
                session={nextSess}
                actions={
                  <button
                    type="button"
                    className="btn btn-line btn-sm"
                    onClick={() => {
                      downloadSessionIcs(nextSess);
                      toast('Added to your calendar file');
                    }}
                  >
                    <Ic name="calendar-days" />
                    Add to calendar
                  </button>
                }
              />
            ) : (
              <EmptyState
                title="No sessions scheduled"
                text="Your facilitator will add the next one."
                icon="calendar-days"
              />
            )}
          </Card>

          <Card title="What needs your attention">
            {deadlines.length ? (
              <ul className="todo">
                {deadlines.map((it) => (
                  <li key={it.id}>
                    <Link to={`/stu/learn/item/${it.id}`}>
                      <Ic name={ITEM_ICON[it.type] || 'file-text'} />
                      <span>
                        {it.title}
                        <small>{dueTxt(it.mod.due)}</small>
                      </span>
                      {it.mod.due < new Date() ? (
                        <Pill status="Failed" text="Overdue" />
                      ) : (
                        <Pill status="Requested" text={dueTxt(it.mod.due)} />
                      )}
                      <Ic name="chevron-right" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                title="You are all caught up"
                text="Nothing due right now."
                icon="circle-check"
              />
            )}
          </Card>
        </div>

        <div>
          <Card title="Announcements" right={<Link to="/stu/classroom">Classroom</Link>}>
            {anns.length ? (
              anns.map((a) => (
                <div key={a.id} className="ann">
                  <b>{a.author.name}</b>
                  <small> {ago(a.at)}</small>
                  <p>{a.text}</p>
                </div>
              ))
            ) : (
              <EmptyState title="No announcements yet" icon="megaphone" />
            )}
          </Card>

          <Card title="Your facilitator">
            {facOfCohort(db, cohort).map((f) => (
              <div key={f.id} className="pc">
                <Av name={f.name} size={40} />
                <span>
                  <b>{f.name}</b>
                  <small>
                    {f.role} · {f.skills[0]}
                  </small>
                </span>
              </div>
            ))}
          </Card>

          <Card title="Badges">
            <div className="badges">
              {student.badges.length ? (
                student.badges.map((b) => (
                  <span key={b} className="badge">
                    <Ic name={b.includes('streak') ? 'flame' : 'award'} />
                    {b}
                  </span>
                ))
              ) : (
                <span className="muted">Complete lessons to earn badges.</span>
              )}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

