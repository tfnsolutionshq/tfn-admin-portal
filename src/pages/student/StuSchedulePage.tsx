import { useState } from 'react';
import { useStudentPastScheduleQuery, useStudentScheduleQuery } from '@/hooks/queries';
import { Pagination } from '@/shared/components/ui/DataTable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { Loader } from '@/shared/components/ui/Loader';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { fDY } from '@/shared/utils/format';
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

const MAX_RECENT = 6;

function RecentSessions() {
  const pastQ = useStudentPastScheduleQuery();

  if (pastQ.isLoading) return <Loader label="Loading recent classes…" />;
  if (!pastQ.data) return <LoadError onRetry={() => pastQ.refetch()} />;

  const sessions = pastQ.data.data.slice(0, MAX_RECENT);
  if (!sessions.length) return <EmptyState title="Nothing yet" icon="calendar-days" />;
  return (
    <>
      {sessions.map((s) => (
        <div key={s.id} className="enr">
          <div>
            <b>{s.title}</b>
            <small>{fDY(new Date(s.starts_at))}</small>
          </div>
          {typeof s.attendance === 'string' && s.attendance && (
            <Pill status={s.attendance.charAt(0).toUpperCase() + s.attendance.slice(1)} />
          )}
        </div>
      ))}
    </>
  );
}

export function StuSchedulePage() {
  return (
    <CohortOnly>
      {(d) => (
        <>
          <PageHeader title="Schedule" sub={`${d.cohort.name} · times are in Lagos time.`} />
          <div className="cols c21">
            <Card title="Upcoming">
              <UpcomingSessions />
            </Card>
            <Card title="Recent sessions">
              <RecentSessions />
            </Card>
          </div>
        </>
      )}
    </CohortOnly>
  );
}
