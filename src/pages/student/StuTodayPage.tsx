import { Link } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import { useStudentDashboardQuery } from '@/hooks/queries';
import { Ic } from '@/shared/components/Icon';
import { ProgressRing } from '@/shared/components/ui/Charts';
import { Loader } from '@/shared/components/ui/Loader';
import { Card } from '@/shared/components/ui/PageHeader';
import { fDY } from '@/shared/utils/format';
import { LoadError } from './LoadError';
import { StudentBadges } from './StudentBadges';
import { WaitingView } from './WaitingView';

function dateOr(value: string | null): string {
  return value ? fDY(new Date(value)) : 'To be announced';
}

export function StuTodayPage() {
  const { user } = useAuth();
  const dashQ = useStudentDashboardQuery();

  if (dashQ.isLoading) return <Loader label="Loading your dashboard…" />;
  if (!dashQ.data) return <LoadError onRetry={() => dashQ.refetch()} />;
  if (!dashQ.data.inCohort) return <WaitingView />;

  const { cohort, programme, streak, points, progress, completion_percent, badges } =
    dashQ.data.data;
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
          <Link className="btn btn-accent" to="/stu/progress">
            <Ic name="trending-up" />
            View my progress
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
        <StudentBadges badges={badges} />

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
