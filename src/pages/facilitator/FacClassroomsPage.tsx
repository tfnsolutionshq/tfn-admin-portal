import { Link, useParams } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { cohortsOfFac, enrolledCount, getCohort, progTitle } from '@/data/selectors';
import { ClassroomView } from '@/shared/components/ClassroomView';
import { Ic } from '@/shared/components/Icon';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';

export function FacClassroomsPage() {
  const { cid } = useParams<{ cid: string }>();
  const { db } = usePlatformData();
  const { ids } = useAuth();

  if (cid) {
    const cohort = getCohort(db, cid);
    if (!cohort) return <EmptyState title="Cohort not found" icon="message-square" />;
    return (
      <>
        <PageHeader
          title={`${cohort.name} · Classroom`}
          sub={`${progTitle(db, cohort.prog)} · ${enrolledCount(db, cohort)} students`}
          crumbs={[
            { label: 'Classrooms', to: '/fac/classrooms' },
            { label: cohort.name },
          ]}
        />
        <ClassroomView cid={cohort.id} role="fac" />
      </>
    );
  }

  const cohorts = cohortsOfFac(db, ids.fac);

  return (
    <>
      <PageHeader title="Classrooms" sub="Announcements, Q&A and cohort discussions." />
      <div className="grid3">
        {cohorts.map((c) => {
          const posts = db.posts.filter((p) => p.cohort === c.id);
          return (
            <Link key={c.id} className="cardlink" to={`/fac/classrooms/${c.id}`}>
              <div className="cl-h">
                <Ic name="message-square" />
                <b>{c.name}</b>
                <Pill status={c.status} />
              </div>
              <p className="muted small">
                {enrolledCount(db, c)} students · {posts.length} posts
              </p>
            </Link>
          );
        })}
      </div>
    </>
  );
}

