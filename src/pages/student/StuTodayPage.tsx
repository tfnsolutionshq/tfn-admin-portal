import { Link } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import type { StudentDashboard } from '@/core/api/student.types';
import { Ic } from '@/shared/components/Icon';
import { ProgressRing } from '@/shared/components/ui/Charts';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { Card } from '@/shared/components/ui/PageHeader';
import { ago, fDY } from '@/shared/utils/format';
import { CohortOnly } from './CohortOnly';
import { StudentBadges } from './StudentBadges';
import { StudentSessionCard } from './StudentSessionCard';

function dateOr(value: string | null): string {
  return value ? fDY(new Date(value)) : 'To be announced';
}

function Dashboard({ dashboard }: { dashboard: StudentDashboard }) {
  const { user } = useAuth();
  const { cohort, programme, streak, points, progress, completion_percent } = dashboard;
  const nextSession = dashboard.upcoming_sessions[0];
  const firstName = user?.name?.split(' ')[0] || 'Student';

  return (
    <>
      <div className="hero-s">
        <div>
          <span className="pl lt">{cohort.name}</span>
          <h1>Hi {firstName}, welcome to {programme.name}</h1>
          <p>
            {progress.total
              ? `You have completed ${progress.completed} of ${progress.total} lessons.`
              : 'Your lessons have not been published yet.'}
          </p>
          <Link className="btn btn-accent" to="/stu/learn">
            <Ic name="book-open" />
            View my curriculum
          </Link>
        </div>
        <div className="hs-st">
          <div>
            <b>{streak.current}</b>
            <small>day streak</small>
          </div>
          <div>
            <b>{points.total}</b>
            <small>points</small>
          </div>
          <ProgressRing pct={completion_percent ?? 0} size={74} />
        </div>
      </div>

      <div className="cols c21">
        <div>
          <Card title="Next class" right={<Link to="/stu/schedule">Schedule</Link>}>
            {nextSession ? (
              <StudentSessionCard session={nextSession} />
            ) : (
              <EmptyState title="No upcoming classes" icon="calendar-days" />
            )}
          </Card>
          <Card title="Announcements" right={<Link to="/stu/classroom">Classroom</Link>}>
            {dashboard.announcements.length ? (
              dashboard.announcements.map((a) => (
                <div key={a.id} className="ann">
                  <b>{a.author}</b> <small>{ago(new Date(a.created_at))}</small>
                  <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{a.body}</p>
                </div>
              ))
            ) : (
              <EmptyState title="No announcements yet" icon="megaphone" />
            )}
          </Card>
          <StudentBadges badges={dashboard.badges} />
        </div>

        <Card title="Your cohort">
          <dl className="kvl">
            <dt>Programme</dt>
            <dd>{programme.name}</dd>
            <dt>Cohort</dt>
            <dd>{cohort.name}</dd>
            <dt>Starts</dt>
            <dd>{dateOr(cohort.start_date)}</dd>
            <dt>Ends</dt>
            <dd>{dateOr(cohort.end_date)}</dd>
            <dt>Facilitators</dt>
            <dd>{dashboard.facilitators.map((f) => f.name).join(', ') || 'To be announced'}</dd>
          </dl>
          {cohort.whatsapp_link && (
            <a
              className="btn btn-brand btn-sm"
              style={{ marginTop: 14 }}
              href={cohort.whatsapp_link}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Ic name="message-circle" />
              Join the WhatsApp group
            </a>
          )}
        </Card>
      </div>
    </>
  );
}

export function StuTodayPage() {
  return <CohortOnly>{(d) => <Dashboard dashboard={d} />}</CohortOnly>;
}
