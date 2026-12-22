import { useState } from 'react';
import { useStudentScheduleQuery } from '@/hooks/queries';
import { Pagination } from '@/shared/components/ui/DataTable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { Loader } from '@/shared/components/ui/Loader';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { CohortOnly } from './CohortOnly';
import { LoadError } from './LoadError';
import { StudentSessionCard } from './StudentSessionCard';

function UpcomingSessions() {
  const [page, setPage] = useState(1);
  const scheduleQ = useStudentScheduleQuery(page);

  if (scheduleQ.isLoading) return <Loader label="Loading your schedule…" />;
  if (!scheduleQ.data) return <LoadError onRetry={() => scheduleQ.refetch()} />;

  const { data: sessions, meta } = scheduleQ.data;
  if (!sessions.length) {
    return (
      <EmptyState
        title="No upcoming classes"
        text="New classes will appear here once they are scheduled."
        icon="calendar-days"
      />
    );
  }
  return (
    <>
      {sessions.map((s) => (
        <StudentSessionCard key={s.id} session={s} />
      ))}
      {meta.last_page > 1 && (
        <Pagination
          page={meta.current_page}
          totalPages={meta.last_page}
          totalRows={meta.total}
          perPage={meta.per_page}
          onPageChange={setPage}
        />
      )}
    </>
  );
}

export function StuSchedulePage() {
  return (
    <CohortOnly>
      {(d) => (
        <>
          <PageHeader title="Schedule" sub={`${d.cohort.name} · times are in Lagos time.`} />
          <Card title="Upcoming classes">
            <UpcomingSessions />
          </Card>
        </>
      )}
    </CohortOnly>
  );
}
