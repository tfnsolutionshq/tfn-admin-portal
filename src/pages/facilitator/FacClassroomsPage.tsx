import { Link, useParams } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { cohortsOfFac, enrolledCount, getCohort } from '@/data/selectors';
import { ClassroomView } from '@/shared/components/ClassroomView';
import { Ic } from '@/shared/components/Icon';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { PageHeader } from '@/shared/components/ui/PageHeader';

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
          title={`${cohort.name} classroom`}
          crumbs={[
            { label: 'Classrooms', to: '/fac/classrooms' },
            { label: cohort.name },
          ]}
        />
        <ClassroomView
          cid={cohort.id}
          role="fac"
          note="Announcements notify every student. Admin can read this classroom."
        />
      </>
    );
  }

  const cohorts = cohortsOfFac(db, ids.fac);

  return (
    <>
      <PageHeader
        title="Classrooms"
        sub="Share updates and answer questions for each cohort."
      />
      <div className="grid3">
        {cohorts.map((c) => {
          const posts = db.posts
            .filter((p) => p.cohort === c.id)
            .sort((a, b) => b.at.getTime() - a.at.getTime());
          return (
            <Link key={c.id} className="cardlink" to={`/fac/classrooms/${c.id}`}>
              <div className="cl-h">
                <Ic name="message-square" />
                <b>{c.name}</b>
              </div>
              <p className="muted">
                {posts.length} posts · {enrolledCount(db, c)} members
              </p>
              <p className="cl-last">
                {posts[0] ? `${posts[0].text.slice(0, 90)}...` : 'No posts yet'}
              </p>
            </Link>
          );
        })}
      </div>
    </>
  );
}
