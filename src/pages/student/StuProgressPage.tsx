import type { CertificateCriterion } from '@/core/api/student.types';
import { useStudentDashboardQuery, useStudentProgressQuery } from '@/hooks/queries';
import { Ic } from '@/shared/components/Icon';
import { KpiCard } from '@/shared/components/ui/KpiCard';
import { Loader } from '@/shared/components/ui/Loader';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { LoadError } from './LoadError';
import { StudentBadges } from './StudentBadges';
import { WaitingView } from './WaitingView';

function percent(value: number | null): string {
  return value === null ? '—' : `${value}%`;
}

function criterionText(c: CertificateCriterion): string {
  if (typeof c.required === 'boolean') return c.met ? 'Done' : 'Not yet';
  const value = typeof c.value === 'number' ? `${c.value}%` : 'Nothing recorded yet';
  return `${value} · ${c.required}% needed`;
}

function ProgressContent() {
  const progressQ = useStudentProgressQuery();
  if (progressQ.isLoading) return <Loader label="Loading your progress…" />;
  if (!progressQ.data) return <LoadError onRetry={() => progressQ.refetch()} />;

  const p = progressQ.data;
  return (
    <>
      <PageHeader title="My progress" sub={`${p.programme.name} · ${p.cohort.name}`} />

      <div className="kpis">
        <KpiCard
          label="Completion"
          value={percent(p.completion_percent)}
          sub={`${p.progress.completed} of ${p.progress.total} lessons`}
          icon="trending-up"
        />
        <KpiCard
          label="Attendance"
          value={percent(p.attendance.percent)}
          sub={`${p.attendance.sessions_attended} of ${p.attendance.sessions_recorded} classes`}
          icon="users"
          tone="accent"
        />
        <KpiCard
          label="Average grade"
          value={percent(p.average_grade)}
          sub="Quizzes and assignments"
          icon="award"
        />
        <KpiCard
          label="Points"
          value={p.points.total}
          sub={`${p.streak.current} day streak`}
          icon="trophy"
          tone="accent"
        />
      </div>

      <div className="cols c2">
        <Card title="Certificate requirements">
          <ul className="crit">
            {p.certificate.criteria.map((c) => (
              <li key={c.key} className={c.met ? 'ok' : ''}>
                <Ic name={c.met ? 'circle-check' : 'clock'} />
                <span>
                  <b>{c.label.replace(/ \(%\)$/, '')}</b>
                  <small>{criterionText(c)}</small>
                </span>
              </li>
            ))}
          </ul>
          {p.certificate.rules_met && (
            <div className="callout ok">
              <Ic name="badge-check" />
              <span>You meet the certificate requirements.</span>
            </div>
          )}
        </Card>
        <StudentBadges badges={p.badges} />
      </div>
    </>
  );
}

export function StuProgressPage() {
  const dashQ = useStudentDashboardQuery();
  if (dashQ.isLoading) return <Loader label="Loading your progress…" />;
  if (!dashQ.data) return <LoadError onRetry={() => dashQ.refetch()} />;
  return dashQ.data.inCohort ? <ProgressContent /> : <WaitingView />;
}
