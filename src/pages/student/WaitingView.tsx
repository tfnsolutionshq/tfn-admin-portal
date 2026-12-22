import { useAuth } from '@/app/providers/AuthContext';
import { WA_NUMBER } from '@/data/constants';
import type { StudentStep } from '@/core/api/student.types';
import { useStudentApplicationsQuery } from '@/hooks/queries';
import { Ic } from '@/shared/components/Icon';
import { Loader } from '@/shared/components/ui/Loader';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { LoadError } from './LoadError';

/** Shown to students with no application, for example accounts created by an admin. */
const DEFAULT_STEPS: StudentStep[] = [
  { key: 'application_received', label: 'Application received', state: 'current' },
  { key: 'payment', label: 'Payment', state: 'upcoming' },
  { key: 'cohort', label: 'Cohort', state: 'upcoming' },
  { key: 'start_learning', label: 'Start learning', state: 'upcoming' },
];

/** Copy for the backend's current step. */
const STAGES: Record<string, { sub: string; title: string; text: string }> = {
  application_received: {
    sub: 'Your student account is active.',
    title: 'You are not enrolled in a programme yet',
    text: 'If you were expecting to see a programme here, please contact admissions.',
  },
  payment: {
    sub: 'We have your application.',
    title: 'Your payment is not confirmed yet',
    text: 'Once your payment is confirmed, admissions will place you in a cohort. You can check its status on the Payments page.',
  },
  cohort: {
    sub: 'Your payment is confirmed and your student account is active.',
    title: 'You are not allocated to a cohort yet',
    text: 'Admissions is finding the right cohort for you. When you are placed, your schedule, facilitator and classmates appear here and we will message you.',
  },
  start_learning: {
    sub: 'You have been placed in a cohort.',
    title: 'Your cohort is confirmed',
    text: 'Your lessons and schedule will appear here soon.',
  },
};

export function WaitingView() {
  const { user } = useAuth();
  const firstName = user?.name?.split(' ')[0] || 'Student';
  const appsQ = useStudentApplicationsQuery();

  if (appsQ.isLoading) return <Loader label="Loading your status…" />;
  if (!appsQ.data) return <LoadError onRetry={() => appsQ.refetch()} />;

  const step = appsQ.data.data[0]?.step;
  const steps = step?.steps.length ? step.steps : DEFAULT_STEPS;
  const stage = STAGES[step?.current || ''] || STAGES.application_received;

  return (
    <>
      <PageHeader title={`Welcome, ${firstName}`} sub={stage.sub} />

      <div className="stepsx">
        {steps.map((s, i) => (
          <div
            key={s.key}
            className={`sx ${s.state === 'done' ? 'done' : s.state === 'current' ? 'cur' : ''}`}
          >
            <span>{s.state === 'done' ? <Ic name="check" /> : i + 1}</span>
            <b>{s.label}</b>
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
