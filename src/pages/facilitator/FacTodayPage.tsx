import { Link } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import {
  cohortsOfFac,
  getCohort,
  getFac,
  getStudent,
  progTitle,
  rosterOf,
  toGrade,
} from '@/data/selectors';
import { SessionCard } from '@/shared/components/SessionCard';
import { Av } from '@/shared/components/ui/Avatar';
import { DataTable } from '@/shared/components/ui/DataTable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { KpiCard } from '@/shared/components/ui/KpiCard';
import { Bar, Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ago } from '@/shared/utils/format';

export function FacTodayPage() {
  const { db } = usePlatformData();
  const { ids } = useAuth();
  const { toast } = useToast();

  const fid = ids.fac;
  const fac = getFac(db, fid) || db.facs[0];
  const cohorts = cohortsOfFac(db, fid);
  const cids = new Set(cohorts.map((c) => c.id));
  const upcoming = db.sessions
    .filter((s) => cids.has(s.cohort) && !s.past)
    .sort((a, b) => a.start.getTime() - b.start.getTime())
    .slice(0, 4);
  const subs = toGrade(db, fid);
  const totalStudents = cohorts.reduce((a, c) => a + rosterOf(db, c.id).length, 0);
  const atRisk = cohorts
    .filter((c) => c.status === 'Running')
    .flatMap((c) =>
      rosterOf(db, c.id)
        .filter((e) => e.progress < 30)
        .map((e) => ({ ...e, cohortName: c.name }))
    )
    .slice(0, 4);

  return (
    <>
      <PageHeader
        title={`Hello, ${fac.name.split(' ')[0]}`}
        sub="Your upcoming sessions, submissions to grade and students who may need a nudge."
      />

      <div className="kpis">
        <KpiCard label="My cohorts" value={cohorts.length} icon="layers" />
        <KpiCard label="Students" value={totalStudents} icon="users" tone="accent" />
        <KpiCard label="To grade" value={subs.length} icon="clipboard-check" />
        <KpiCard label="Upcoming sessions" value={upcoming.length} icon="calendar-days" tone="accent" />
      </div>

      <div className="cols c21">
        <div>
          <Card title="Upcoming sessions" right={<Link to="/fac/schedule">Full schedule</Link>}>
            {upcoming.length ? (
              upcoming.map((s) => <SessionCard key={s.id} session={s} showCohort />)
            ) : (
              <EmptyState title="No upcoming sessions" icon="calendar-days" />
            )}
          </Card>

          <Card title="Needs grading" right={<Link to="/fac/grading">Open queue</Link>}>
            <DataTable
              rows={subs.slice(0, 5)}
              rowKey={(s) => s.id}
              emptyTitle="Nothing waiting to grade"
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
              ]}
            />
          </Card>
        </div>

        <div>
          <Card title="Students to check on">
            {atRisk.length ? (
              <ul className="feed">
                {atRisk.map((r) => (
                  <li key={r.id}>
                    <Av name={r.s.name} size={32} />
                    <span>
                      <b>{r.s.name}</b>
                      <small>
                        {r.cohortName} · {r.progress}% progress
                      </small>
                    </span>
                    <button
                      type="button"
                      className="btn btn-line btn-sm"
                      onClick={() => toast(`Reminder sent to ${r.s.name}`)}
                    >
                      Nudge
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                title="Everyone is on track"
                text="No students below 30% progress."
                icon="circle-check"
              />
            )}
          </Card>

          <Card title="Your cohorts">
            {cohorts.map((c) => {
              const r = rosterOf(db, c.id);
              const avg = r.length
                ? Math.round(r.reduce((a, b) => a + b.progress, 0) / r.length)
                : 0;
              return (
                <Link key={c.id} className="cardlink slim" to={`/fac/cohorts/${c.id}`}>
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <b>{c.name}</b>
                    <Pill status={c.status} />
                  </div>
                  <small>
                    {progTitle(db, c.prog)} · {r.length} students
                  </small>
                  <div style={{ marginTop: 8 }}>
                    <Bar pct={avg} />
                  </div>
                </Link>
              );
            })}
          </Card>
        </div>
      </div>
    </>
  );
}

