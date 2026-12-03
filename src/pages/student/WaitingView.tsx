import { useAuth } from '@/app/providers/AuthContext';
import { WA_NUMBER } from '@/data/constants';
import { Ic } from '@/shared/components/Icon';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';

export function WaitingView() {
  const { user } = useAuth();
  const firstName = user?.name?.split(' ')[0] || 'Student';

  return (
    <>
      <PageHeader
        title={`Welcome, ${firstName}`}
        sub="Your payment is confirmed and your student account is active."
      />

      <div className="stepsx">
        <div className="sx done">
          <span>
            <Ic name="check" />
          </span>
          <b>Application</b>
        </div>
        <div className="sx done">
          <span>
            <Ic name="check" />
          </span>
          <b>Payment</b>
        </div>
        <div className="sx cur">
          <span>3</span>
          <b>Cohort</b>
        </div>
        <div className="sx">
          <span>4</span>
          <b>Start learning</b>
        </div>
      </div>

      <div className="hero-note">
        <Ic name="hourglass" />
        <div>
          <h3>You are not allocated to a cohort yet</h3>
          <p>
            Admissions is finding the right cohort for you. When you are placed, your schedule,
            facilitator and classmates appear here and we will message you.
          </p>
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
