import type { StudentDashboard } from '@/core/api/student.types';
import { useStudentCurriculumQuery } from '@/hooks/queries';
import { Ic } from '@/shared/components/Icon';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { Loader } from '@/shared/components/ui/Loader';
import { Bar, Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { fDY } from '@/shared/utils/format';
import { CohortOnly } from './CohortOnly';
import { FacilitatorsCard } from './FacilitatorsCard';
import { LoadError } from './LoadError';

function dateOr(value: string | null): string {
  return value ? fDY(new Date(value)) : 'To be announced';
}

function Modules({ dashboard }: { dashboard: StudentDashboard }) {
  const curriculumQ = useStudentCurriculumQuery(dashboard.programme.slug);

  if (curriculumQ.isLoading) return <Loader label="Loading your modules…" />;
  if (!curriculumQ.data) return <LoadError onRetry={() => curriculumQ.refetch()} />;

  const levels = curriculumQ.data.filter((l) => l.modules.length);
  if (!levels.length) {
    return (
      <Card>
        <EmptyState title="No modules yet" icon="book-open" />
      </Card>
    );
  }

  const noLessons = dashboard.progress.total === 0;
  return (
    <>
      {levels.map((level) => (
        <div key={level.id}>
          <h2 style={{ fontSize: '1.1rem', margin: '0 0 12px' }}>{level.kind}</h2>
          {level.modules.map((m, i) => (
            <Card
              key={m.id}
              title={
                <>
                  <span className="mi">{i + 1}</span> {m.name}
                </>
              }
              right={noLessons ? <span className="pl mute">No lessons yet</span> : undefined}
            >
              {noLessons && <Bar pct={0} />}
              {m.description && (
                <p className="muted" style={{ marginTop: 12 }}>
                  {m.description}
                </p>
              )}
            </Card>
          ))}
        </div>
      ))}
    </>
  );
}

function Learn({ dashboard }: { dashboard: StudentDashboard }) {
  const { cohort, programme, facilitators } = dashboard;
  return (
    <>
      <PageHeader
        title={programme.name}
        sub={cohort.name}
        actions={
          cohort.whatsapp_link ? (
            <a
              className="btn btn-line btn-sm"
              href={cohort.whatsapp_link}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Ic name="message-circle" />
              WhatsApp community
            </a>
          ) : undefined
        }
      />
      <div className="cols c21">
        <div>
          <Modules dashboard={dashboard} />
        </div>
        <div>
          <FacilitatorsCard facilitators={facilitators} />
          <Card title="Your cohort">
            <dl className="kvl">
              <dt>Cohort</dt>
              <dd>{cohort.name}</dd>
              <dt>Starts</dt>
              <dd>{dateOr(cohort.start_date)}</dd>
              <dt>Ends</dt>
              <dd>{dateOr(cohort.end_date)}</dd>
            </dl>
          </Card>
        </div>
      </div>
    </>
  );
}

export function StuCurriculumPage() {
  return <CohortOnly>{(d) => <Learn dashboard={d} />}</CohortOnly>;
}
