import type { ReactNode } from 'react';
import type { StudentDashboard } from '@/core/api/student.types';
import { useStudentDashboardQuery } from '@/hooks/queries';
import { Loader } from '@/shared/components/ui/Loader';
import { LoadError } from './LoadError';
import { WaitingView } from './WaitingView';

/** Shows cohort pages only to students in a cohort; everyone else sees their status. */
export function CohortOnly({ children }: { children: (dashboard: StudentDashboard) => ReactNode }) {
  const dashQ = useStudentDashboardQuery();
  if (dashQ.isLoading) return <Loader label="Loading…" />;
  if (!dashQ.data) return <LoadError onRetry={() => dashQ.refetch()} />;
  if (!dashQ.data.inCohort) return <WaitingView />;
  return <>{children(dashQ.data.data)}</>;
}
