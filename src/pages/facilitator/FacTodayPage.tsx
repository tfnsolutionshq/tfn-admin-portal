import { Link } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import { useOverlay } from '@/app/providers/OverlayContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import {
  atRisk,
  cohortsOfFac,
  enrolledCount,
  getFac,
  getStudent,
  itemTitle,
  pctOf,
  toGrade,
} from '@/data/selectors';
import { Ic } from '@/shared/components/Icon';
import { SessionCard } from '@/shared/components/SessionCard';
import { Av } from '@/shared/components/ui/Avatar';
import { DataTable } from '@/shared/components/ui/DataTable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { KpiCard } from '@/shared/components/ui/KpiCard';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { ago } from '@/shared/utils/format';
import { GradeDrawer } from './FacGradingPage';
import { NewSessionModal } from './FacSchedulePage';

export function FacTodayPage() {
  const { db, logAct } = usePlatformData();
  const { ids, user } = useAuth();
  const { openModal, openDrawer } = useOverlay();
  const { toast } = useToast();

  const fid = ids.fac;
  const fac = getFac(db, fid) || db.facs[0];
  const cs = cohortsOfFac(db, fid);
  const cids = new Set(cs.map((c) => c.id));
  const upcoming = db.sessions
    .filter((s) => cids.has(s.cohort) && !s.past)
    .sort((a, b) => a.start.getTime() - b.start.getTime());
  const now = Date.now();
  const wk = upcoming.filter((s) => s.start.getTime() - now < 7 * 86400000).length;
  const queue = toGrade(db, fid);
  const students = cs.reduce((a, c) => a + enrolledCount(db, c), 0);
  const risk = cs.flatMap((c) => atRisk(db, c.id).map((e) => ({ ...e, c })));

  return (
    <>
      <PageHeader
        title={`Good day, ${(user?.name || fac.name).split(' ')[0]}`}
        sub="Your cohorts, sessions and grading at a glance."
        actions={
          <button
            type="button"
            className="btn btn-brand btn-sm"
            onClick={() => openModal('Schedule a session', () => <NewSessionModal />)}
          >
            <Ic name="plus" />
            Schedule a session
          </button>
        }
      />

      <div className="kpis">
        <KpiCard label="Cohorts" value={cs.length} sub="You are assigned to" icon="layers" />
        <KpiCard
          label="Students"
          value={students}
          sub="Across your cohorts"
          icon="users"
          tone="accent"
        />
        <KpiCard
          label="Sessions this week"
          value={wk}
          sub="Scheduled"
          icon="calendar-days"
        />
        <KpiCard
          label="To grade"
          value={queue.length}
          sub="Waiting for you"
          icon="clipboard-check"
          tone="accent"
        />
      </div>

      <div className="cols c21">
        <div>
          <Card title="Upcoming sessions" right={<Link to="/fac/schedule">Full schedule</Link>}>
            {upcoming.length ? (
              upcoming.slice(0, 4).map((s) => <SessionCard key={s.id} session={s} showCohort />)
            ) : (
              <EmptyState
                title="No sessions scheduled"
                text="Schedule your next class."
                icon="calendar-days"
              />
            )}
          </Card>

          <Card title="Needs grading" right={<Link to="/fac/grading">Open queue</Link>}>
            <DataTable
              rows={queue.slice(0, 5)}
              rowKey={(s) => s.id}
              onRowClick={(s) =>
                openDrawer('Grade submission', () => <GradeDrawer subId={s.id} />)
              }
              emptyTitle="Nothing to grade"
              emptyText="New submissions appear here."
              emptyIcon="circle-check"
              cols={[
                {
                  header: 'Student',
                  render: (s) => getStudent(db, s.sid)?.name || s.sid,
                },
                {
                  header: 'Work',
                  render: (s) => itemTitle(db, s.item),
                },
                { header: 'Submitted', render: (s) => ago(s.at) },
              ]}
            />
          </Card>
        </div>

        <div>
          <Card title="Students who may need support">
            {risk.length ? (
              <ul className="feed">
                {risk.slice(0, 6).map((e) => (
                  <li key={e.id}>
                    <Av name={e.s.name} size={30} />
                    <span>
                      <b>{e.s.name}</b>
                      <small>
                        {pctOf(db, e, e.c.id)}% complete · active {ago(e.last)}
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

          <Card title="Your cohorts">
            {cs.length ? (
              cs.map((c) => (
                <Link key={c.id} className="cardlink slim" to={`/fac/cohorts/${c.id}`}>
                  <b>{c.name}</b>
                  <small>
                    {enrolledCount(db, c)} students · {c.mode}
                  </small>
                </Link>
              ))
            ) : (
              <EmptyState
                title="No cohorts yet"
                text="Admin will assign you to a cohort."
                icon="layers"
              />
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
