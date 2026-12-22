import type { StudentDashboard } from '@/core/api/student.types';
import { useStudentCurriculumQuery } from '@/hooks/queries';
import { Ic } from '@/shared/components/Icon';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { Loader } from '@/shared/components/ui/Loader';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { CohortOnly } from './CohortOnly';
import { LoadError } from './LoadError';

function Curriculum({ dashboard }: { dashboard: StudentDashboard }) {
  const curriculumQ = useStudentCurriculumQuery(dashboard.programme.slug);

  if (curriculumQ.isLoading) return <Loader label="Loading your curriculum…" />;
  if (!curriculumQ.data) return <LoadError onRetry={() => curriculumQ.refetch()} />;

  const levels = curriculumQ.data.filter((l) => l.modules.length);
  if (!levels.length) {
    return (
      <Card>
        <EmptyState title="No modules yet" icon="book-open" />
      </Card>
    );
  }
  return (
    <>
      {!dashboard.progress.total && (
        <div className="callout" style={{ marginBottom: 16 }}>
          <Ic name="info" />
          <span>This is what you will cover. Lesson materials have not been published yet.</span>
        </div>
      )}
      {levels.map((level) => (
        <Card key={level.id} title={level.kind}>
          {level.expectations && <p className="muted">{level.expectations}</p>}
          {level.modules.map((m, i) => (
            <div key={m.id} className="mrow">
              <span className="mi">{i + 1}</span>
              <div>
                <b>{m.name}</b>
                {m.description && <small style={{ display: 'block' }}>{m.description}</small>}
              </div>
            </div>
          ))}
        </Card>
      ))}
    </>
  );
}

export function StuCurriculumPage() {
  return (
    <CohortOnly>
      {(d) => (
        <>
          <PageHeader title="Learn" sub={`${d.programme.name} curriculum`} />
          <Curriculum dashboard={d} />
        </>
      )}
    </CohortOnly>
  );
}
