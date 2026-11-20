import { useAuth } from '@/app/providers/AuthContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import { getCohort } from '@/data/selectors';
import { Ic } from '@/shared/components/Icon';
import { SessionCard } from '@/shared/components/SessionCard';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { fD } from '@/shared/utils/format';
import { downloadSessionIcs } from '@/shared/utils/ics';

export function StuSchedulePage() {
  const { db } = usePlatformData();
  const { ids } = useAuth();
  const { toast } = useToast();

  const activeCohorts = db.enrols
    .filter((e) => e.sid === ids.stu && e.status === 'Active' && e.cohort)
    .map((e) => e.cohort!);

  const all = db.sessions.filter((s) => activeCohorts.includes(s.cohort));
  const up = all
    .filter((s) => !s.past)
    .sort((a, b) => a.start.getTime() - b.start.getTime())
    .slice(0, 10);
  const past = all
    .filter((s) => s.past)
    .sort((a, b) => b.start.getTime() - a.start.getTime())
    .slice(0, 6);

  return (
    <>
      <PageHeader title="Schedule" sub="Your upcoming sessions across every programme." />

      <div className="cols c21">
        <Card title="Upcoming">
          {up.length ? (
            up.map((s) => (
              <SessionCard
                key={s.id}
                session={s}
                showCohort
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
                    Calendar
                  </button>
                }
              />
            ))
          ) : (
            <EmptyState title="No sessions scheduled" icon="calendar-days" />
          )}
        </Card>

        <Card title="Recent sessions">
          {past.length ? (
            past.map((s) => {
              const present = Boolean(db.att[s.id]?.[ids.stu]);
              return (
                <div key={s.id} className="enr">
                  <div>
                    <b>{s.title.split(': ')[1] || s.title}</b>
                    <small>
                      {fD(s.start)} · {getCohort(db, s.cohort)?.name}
                    </small>
                  </div>
                  <Pill status={present ? 'Present' : 'Absent'} />
                </div>
              );
            })
          ) : (
            <EmptyState title="Nothing yet" icon="clock" />
          )}
        </Card>
      </div>
    </>
  );
}
