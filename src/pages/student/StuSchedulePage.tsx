import { useAuth } from '@/app/providers/AuthContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import { Ic } from '@/shared/components/Icon';
import { SessionCard } from '@/shared/components/SessionCard';
import { DataTable } from '@/shared/components/ui/DataTable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { fD } from '@/shared/utils/format';
import { downloadSessionIcs } from '@/shared/utils/ics';
import { ProgSwitchChips, useStudentCohort } from './studentHelpers';

export function StuSchedulePage() {
  const { db } = usePlatformData();
  const { ids } = useAuth();
  const { toast } = useToast();
  const { activeEnrols, cohort, setSelectedCohort } = useStudentCohort();

  if (!cohort) return null;

  const upcoming = db.sessions
    .filter((s) => s.cohort === cohort.id && !s.past)
    .sort((a, b) => a.start.getTime() - b.start.getTime());
  const past = db.sessions
    .filter((s) => s.cohort === cohort.id && s.past)
    .sort((a, b) => b.start.getTime() - a.start.getTime())
    .slice(0, 8);

  return (
    <>
      <PageHeader title="Schedule" sub={`${cohort.name} · live sessions and attendance`} />
      <ProgSwitchChips
        activeEnrols={activeEnrols}
        currentId={cohort.id}
        onChange={setSelectedCohort}
      />

      <Card title="Upcoming sessions">
        {upcoming.length ? (
          upcoming.map((s) => (
            <SessionCard
              key={s.id}
              session={s}
              actions={
                <button
                  type="button"
                  className="btn btn-line btn-sm"
                  onClick={() => {
                    downloadSessionIcs(s);
                    toast('Added to your calendar file');
                  }}
                >
                  <Ic name="calendar-days" />
                  Add to calendar
                </button>
              }
            />
          ))
        ) : (
          <EmptyState title="No upcoming sessions" icon="calendar-days" />
        )}
      </Card>

      <Card title="Recent attendance">
        <DataTable
          rows={past}
          rowKey={(s) => s.id}
          cols={[
            { header: 'Session', render: (s) => <b>{s.title}</b> },
            { header: 'Date', render: (s) => fD(s.start) },
            {
              header: 'Status',
              render: (s) => {
                const rec = db.att[s.id]?.[ids.stu];
                return rec === true ? (
                  <Pill status="Present" />
                ) : rec === false ? (
                  <Pill status="Absent" />
                ) : (
                  <Pill status="Draft" text="Not marked" />
                );
              },
            },
          ]}
        />
      </Card>
    </>
  );
}

