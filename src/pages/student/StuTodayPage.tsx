import { Link } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import type { StudentDashboard } from '@/core/api/student.types';
import { Ic } from '@/shared/components/Icon';
import { ProgressRing } from '@/shared/components/ui/Charts';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { Card } from '@/shared/components/ui/PageHeader';
import { ago } from '@/shared/utils/format';
import { CohortOnly } from './CohortOnly';
import { FacilitatorsCard } from './FacilitatorsCard';
import { StudentSessionCard } from './StudentSessionCard';

const MAX_ANNOUNCEMENTS = 2;

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

function AttentionCard({ dashboard }: { dashboard: StudentDashboard }) {
  const { assignments, quizzes } = dashboard;
  const items = [
    {
      count: assignments.overdue.length,
      text: plural(assignments.overdue.length, 'assignment is overdue', 'assignments are overdue'),
      icon: 'triangle-alert',
    },
    {
      count: assignments.due.length,
      text: plural(assignments.due.length, 'assignment is due', 'assignments are due'),
      icon: 'pencil',
    },
    {
      count: quizzes.in_progress.length,
      text: plural(quizzes.in_progress.length, 'quiz to finish', 'quizzes to finish'),
      icon: 'clipboard-list',
    },
    {
      count: quizzes.available.length,
      text: plural(quizzes.available.length, 'quiz to take', 'quizzes to take'),
      icon: 'clipboard-list',
    },
  ].filter((i) => i.count > 0);

  return (
    <Card title="What needs your attention">
      {items.length ? (
        <ul className="todo">
          {items.map((i) => (
            <li key={i.text}>
              <Link to="/stu/learn">
                <Ic name={i.icon} />
                <span>{i.text}</span>
                <Ic name="chevron-right" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="You are all caught up"
          text="Nothing due right now."
          icon="circle-check"
        />
      )}
    </Card>
  );
}

function Dashboard({ dashboard }: { dashboard: StudentDashboard }) {
  const { user } = useAuth();
  const { cohort, streak, points, progress, completion_percent } = dashboard;
  const nextSession = dashboard.upcoming_sessions[0];
  const announcements = dashboard.announcements.slice(0, MAX_ANNOUNCEMENTS);
  const earned = dashboard.badges.filter((b) => b.earned);
  const firstName = user?.name?.split(' ')[0] || 'Student';

  return (
    <>
      <div className="hero-s">
        <div>
          <span className="pl lt">{cohort.name}</span>
          <h1>Hi {firstName}, let's keep going</h1>
          <p>
            {progress.total
              ? `You have completed ${progress.completed} of ${progress.total} lessons.`
              : 'Your lessons will appear here once they are published.'}
          </p>
          <Link className="btn btn-accent" to="/stu/learn">
            <Ic name={progress.total ? 'play' : 'book-open'} />
            {progress.total ? 'Continue learning' : 'View my modules'}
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
          <Card title="Next session" right={<Link to="/stu/schedule">Schedule</Link>}>
            {nextSession ? (
              <StudentSessionCard session={nextSession} />
            ) : (
              <EmptyState
                title="No sessions scheduled"
                text="Your facilitator will add the next one."
                icon="calendar-days"
              />
            )}
          </Card>
          <AttentionCard dashboard={dashboard} />
        </div>

        <div>
          <Card title="Announcements" right={<Link to="/stu/classroom">Classroom</Link>}>
            {announcements.length ? (
              announcements.map((a) => (
                <div key={a.id} className="ann">
                  <b>{a.author}</b> <small>{ago(new Date(a.created_at))}</small>
                  <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{a.body}</p>
                </div>
              ))
            ) : (
              <EmptyState title="No announcements yet" icon="megaphone" />
            )}
          </Card>
          <FacilitatorsCard facilitators={dashboard.facilitators} />
          <Card title="Badges" right={<Link to="/stu/progress">See all</Link>}>
            <div className="badges">
              {earned.length ? (
                earned.map((b) => (
                  <span key={b.key} className="badge" title={b.description}>
                    <Ic name={b.key.includes('streak') ? 'flame' : 'award'} />
                    {b.name}
                  </span>
                ))
              ) : (
                <span className="muted">Complete lessons to earn badges.</span>
              )}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

export function StuTodayPage() {
  return <CohortOnly>{(d) => <Dashboard dashboard={d} />}</CohortOnly>;
}
