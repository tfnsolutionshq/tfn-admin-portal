import { Link, useParams } from 'react-router-dom';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { enrolledCount, facOfCohort, getCohort } from '@/data/selectors';
import { ClassroomView } from '@/shared/components/ClassroomView';
import { Ic } from '@/shared/components/Icon';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';

export function ClassroomsPage() {
  const { cid } = useParams<{ cid: string }>();
  const { db } = usePlatformData();

  if (cid) {
    const cohort = getCohort(db, cid);
    if (!cohort) return <EmptyState title="Cohort not found" icon="message-square" />;
    return (
      <>
        <PageHeader
          title={`${cohort.name} classroom`}
          sub="You can read and post in every classroom. Private messages are not visible to admin."
          crumbs={[
            { label: 'Classrooms', to: '/admin/classrooms' },
            { label: cohort.name },
          ]}
        />
        <ClassroomView
          cid={cohort.id}
          role="admin"
          note="Admin posts are labelled so students know they come from the academy team. Every moderation action is logged."
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Classrooms"
        sub="Read announcements and discussions across every cohort, and post when needed."
      />
      <div className="grid3">
        {db.cohorts
          .filter((c) => c.status !== 'Draft')
          .map((c) => {
            const posts = db.posts.filter((p) => p.cohort === c.id);
            const latest = posts[posts.length - 1];
            const fac = facOfCohort(db, c)[0];
            return (
              <Link key={c.id} className="cardlink" to={`/admin/classrooms/${c.id}`}>
                <div className="cl-h">
                  <Ic name="message-square" />
                  <b>{c.name}</b>
                  <Pill status={c.status} />
                </div>
                <p className="muted small">
                  {enrolledCount(db, c)} students · {posts.length} posts ·{' '}
                  {fac ? fac.name : 'No facilitator'}
                </p>
                {latest && (
                  <p className="cl-last">
                    “{latest.text.slice(0, 84)}
                    {latest.text.length > 84 ? '…' : ''}”
                  </p>
                )}
              </Link>
            );
          })}
      </div>
    </>
  );
}

