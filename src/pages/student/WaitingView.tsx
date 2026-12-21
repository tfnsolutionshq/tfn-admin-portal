import { useAuth } from '@/app/providers/AuthContext';
import { WA_NUMBER } from '@/data/constants';
import {
  useStudentApplicationsQuery,
  useStudentDashboardQuery,
  useStudentPaymentsQuery,
} from '@/hooks/queries';
import { Ic } from '@/shared/components/Icon';
import { Loader } from '@/shared/components/ui/Loader';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { isPaid } from '@/shared/utils/payments';
import { LoadError } from './LoadError';

const STEPS = ['Application', 'Payment', 'Cohort', 'Start learning'];

/** Copy for each stage, indexed by how many of STEPS are complete. */
const STAGES = [
  {
    sub: 'Your student account is active.',
    title: 'You are not enrolled in a programme yet',
    text: 'If you were expecting to see a programme here, please contact admissions.',
  },
  {
    sub: 'We have your application.',
    title: 'Your payment is not confirmed yet',
    text: 'Once your payment is confirmed, admissions will place you in a cohort. You can check its status on the Payments page.',
  },
  {
    sub: 'Your payment is confirmed and your student account is active.',
    title: 'You are not allocated to a cohort yet',
    text: 'Admissions is finding the right cohort for you. When you are placed, your schedule, facilitator and classmates appear here and we will message you.',
  },
  {
    sub: 'You have been placed in a cohort.',
    title: 'Your cohort is confirmed',
    text: 'Your lessons and schedule will appear here soon.',
  },
];

export function WaitingView() {
  const { user } = useAuth();
  const firstName = user?.name?.split(' ')[0] || 'Student';
  const dashQ = useStudentDashboardQuery();
  const appsQ = useStudentApplicationsQuery();
  const paysQ = useStudentPaymentsQuery();
  const queries = [dashQ, appsQ, paysQ];

  if (queries.some((q) => q.isLoading)) return <Loader label="Loading your status…" />;
  if (!dashQ.data || !appsQ.data || !paysQ.data) {
    return <LoadError onRetry={() => queries.forEach((q) => q.isError && q.refetch())} />;
  }

  const done = dashQ.data.inCohort
    ? 3
    : paysQ.data.data.some(isPaid)
    ? 2
    : appsQ.data.data.length || paysQ.data.data.length
    ? 1
    : 0;
  const stage = STAGES[done];

  return (
    <>
      <PageHeader title={`Welcome, ${firstName}`} sub={stage.sub} />

      <div className="stepsx">
        {STEPS.map((label, i) => (
          <div key={label} className={`sx ${i < done ? 'done' : i === done ? 'cur' : ''}`}>
            <span>{i < done ? <Ic name="check" /> : i + 1}</span>
            <b>{label}</b>
          </div>
        ))}
      </div>

      <div className="hero-note">
        <Ic name="hourglass" />
        <div>
          <h3>{stage.title}</h3>
          <p>{stage.text}</p>
        </div>
      </div>

      <div className="cols c2">
        <Card title="Get ready now">
          <p className="muted" style={{ marginBottom: 8 }}>
            Set up these essentials so you can start on day one.
          </p>
          <ul className="plain">
            <li>Laptop with at least 8GB RAM and a working webcam</li>
            <li>Stable internet connection and power backup</li>
            <li>Check your email regularly for your cohort onboarding note</li>
          </ul>
        </Card>

        <Card title="Need help?">
          <p className="muted" style={{ marginBottom: 14 }}>
            Our team can answer questions about your cohort or schedule.
          </p>
          <a
            className="btn btn-brand btn-sm"
            href={`https://wa.me/${WA_NUMBER}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Ic name="message-circle" />
            Chat on WhatsApp
          </a>
        </Card>
      </div>
    </>
  );
}
