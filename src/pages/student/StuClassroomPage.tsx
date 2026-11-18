import { ClassroomView } from '@/shared/components/ClassroomView';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { ProgSwitchChips, useStudentCohort } from './studentHelpers';

export function StuClassroomPage() {
  const { activeEnrols, cohort, setSelectedCohort } = useStudentCohort();
  if (!cohort) return null;

  return (
    <>
      <PageHeader
        title="Classroom"
        sub={`${cohort.name} · ask questions and follow announcements.`}
      />
      <ProgSwitchChips
        activeEnrols={activeEnrols}
        currentId={cohort.id}
        onChange={setSelectedCohort}
      />
      <ClassroomView
        cid={cohort.id}
        role="stu"
        note="Your facilitator and the academy team can read this classroom."
      />
    </>
  );
}
