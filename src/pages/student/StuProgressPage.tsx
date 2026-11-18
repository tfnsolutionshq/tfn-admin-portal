import { useAuth } from '@/app/providers/AuthContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import {
  attPct,
  criteria,
  getStudent,
  gradeOf,
  itemTitle,
  progTitle,
  progressOf,
} from '@/data/selectors';
import { Ic } from '@/shared/components/Icon';
import { DataTable } from '@/shared/components/ui/DataTable';
import { KpiCard } from '@/shared/components/ui/KpiCard';
import { Bar, Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { ProgSwitchChips, useStudentCohort } from './studentHelpers';

export function StuProgressPage() {
  const { db } = usePlatformData();
  const { ids } = useAuth();
  const { activeEnrols, cohort, setSelectedCohort } = useStudentCohort();

  const student = getStudent(db, ids.stu);
  if (!cohort || !student) return null;

  const enrol = db.enrols.find((e) => e.sid === ids.stu && e.cohort === cohort.id);
  const pct = progressOf(db, ids.stu, cohort.id);
  const att = attPct(db, ids.stu, cohort.id) || 0;
  const avg = gradeOf(db, ids.stu, cohort.id);
  const mods = (db.content[cohort.id] || []).filter((m) => m.published);
  const doneSet = new Set(db.done[`${ids.stu}|${cohort.id}`] || []);
  const crit = enrol ? criteria(db, enrol) : null;
  const subs = db.subs.filter(
    (s) => s.sid === ids.stu && s.cohort === cohort.id && s.status === 'Graded'
  );
  const ats = db.attempts.filter((a) => a.sid === ids.stu && a.cohort === cohort.id);
  const gradeRows = [
    ...subs.map((s) => ({ id: s.id, t: itemTitle(db, s.item), s: s.score ?? 0 })),
    ...ats.map((a) => ({
      id: a.id,
      t: itemTitle(db, a.qz),
      s: Math.round((a.score / a.total) * 100),
    })),
  ];

  return (
    <>
      <PageHeader title="My progress" sub={progTitle(db, cohort.prog)} />
      <ProgSwitchChips
        activeEnrols={activeEnrols}
        currentId={cohort.id}
        onChange={setSelectedCohort}
      />

      <div className="kpis">
        <KpiCard label="Completion" value={`${pct}%`} sub="Of work due so far" icon="trending-up" />
        <KpiCard
          label="Attendance"
          value={`${att}%`}
          sub="Past sessions"
          icon="users"
          tone="accent"
        />
        <KpiCard
          label="Average grade"
          value={avg !== null ? `${avg}%` : '-'}
          sub="Quizzes and assignments"
          icon="award"
        />
        <KpiCard
          label="Points"
          value={student.points}
          sub={`${student.streak} day streak`}
          icon="trophy"
          tone="accent"
        />
      </div>

      <div className="cols c2">
        <Card title="Modules">
          {mods.map((m, i) => {
            const dn = m.items.filter((it) => doneSet.has(it.id)).length;
            return (
              <div key={m.id} className="mrow">
                <span className="mi">{i + 1}</span>
                <div>
                  <b>{m.title}</b>
                  <Bar pct={m.items.length ? (dn / m.items.length) * 100 : 0} />
                </div>
                <small>
                  {dn}/{m.items.length}
                </small>
              </div>
            );
          })}
        </Card>

        <div>
          <Card title="Certificate requirements">
            {crit && (
              <>
                <ul className="crit">
                  {crit.checks.map(([label, val, req, ok]) => (
                    <li key={label} className={ok ? 'ok' : ''}>
                      <Ic name={ok ? 'circle-check' : 'clock'} />
                      <span>
                        <b>{label}</b>
                        <small>
                          {val}% of {req}% needed
                        </small>
                      </span>
                    </li>
                  ))}
                </ul>
                {crit.ok && (
                  <div className="callout ok">
                    <Ic name="badge-check" />
                    <span>
                      You meet the requirements. Your facilitator can recommend your certificate.
                    </span>
                  </div>
                )}
              </>
            )}
          </Card>

          <Card title="Grades">
            <DataTable
              rows={gradeRows}
              rowKey={(r) => r.id}
              emptyTitle="No grades yet"
              cols={[
                { header: 'Work', render: (r) => r.t },
                { header: 'Score', render: (r) => <b>{r.s}</b> },
              ]}
            />
          </Card>
        </div>
      </div>
    </>
  );
}
