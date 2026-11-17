import { useAuth } from '@/app/providers/AuthContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { attPct, criteria, gradeOf, progressOf } from '@/data/selectors';
import { Ic } from '@/shared/components/Icon';
import { DataTable } from '@/shared/components/ui/DataTable';
import { KpiCard } from '@/shared/components/ui/KpiCard';
import { Bar, Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { ProgSwitchChips, useStudentCohort } from './studentHelpers';

export function StuProgressPage() {
  const { db } = usePlatformData();
  const { ids } = useAuth();
  const { activeEnrols, cohort, setSelectedCohort } = useStudentCohort();

  if (!cohort) return null;
  const enrol = db.enrols.find((e) => e.sid === ids.stu && e.cohort === cohort.id);
  const pct = progressOf(db, ids.stu, cohort.id);
  const att = attPct(db, ids.stu, cohort.id) || 85;
  const avg = gradeOf(db, ids.stu, cohort.id) ?? 80;
  const mods = db.content[cohort.id] || [];
  const doneSet = new Set(db.done[`${ids.stu}|${cohort.id}`] || []);
  const crit = enrol ? criteria(db, enrol) : null;
  const subs = db.subs.filter((s) => s.sid === ids.stu && s.cohort === cohort.id && s.status === 'Graded');

  return (
    <>
      <PageHeader title="My progress" sub={cohort.name} />
      <ProgSwitchChips
        activeEnrols={activeEnrols}
        currentId={cohort.id}
        onChange={setSelectedCohort}
      />

      <div className="kpis">
        <KpiCard label="Completion" value={`${pct}%`} icon="trending-up" />
        <KpiCard label="Attendance" value={`${att}%`} icon="calendar-days" tone="accent" />
        <KpiCard label="Average grade" value={`${avg}%`} icon="award" />
        <KpiCard
          label="Graded tasks"
          value={subs.length}
          icon="clipboard-check"
          tone="accent"
        />
      </div>

      <div className="cols c2">
        <Card title="Modules">
          {mods.map((m) => {
            const done = m.items.filter((it) => doneSet.has(it.id)).length;
            const mp = m.items.length ? Math.round((done / m.items.length) * 100) : 0;
            return (
              <div key={m.id} className="mrow">
                <div>
                  <b>
                    Week {m.week}: {m.title}
                  </b>
                  <Bar pct={mp} />
                </div>
                <small>
                  {done} / {m.items.length}
                </small>
              </div>
            );
          })}
        </Card>

        <Card title="Certificate criteria">
          {crit && (
            <ul className="crit">
              {crit.checks.map(([label, val, req, ok]) => (
                <li key={label} className={ok ? 'ok' : ''}>
                  <Ic name="circle-check" />
                  <div>
                    <b>{label}</b>
                    <small>
                      {val}% (minimum {req}%)
                    </small>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card title="Grades">
        <DataTable
          rows={subs}
          rowKey={(s) => s.id}
          emptyTitle="No graded work yet"
          cols={[
            { header: 'Submission', render: (s) => <b>{s.text.slice(0, 60)}</b> },
            { header: 'Score', render: (s) => `${s.score} / ${s.max}` },
            { header: 'Feedback', render: (s) => s.feedback || '-' },
          ]}
        />
      </Card>
    </>
  );
}

