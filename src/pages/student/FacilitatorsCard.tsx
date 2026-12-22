import type { StudentDashboard } from '@/core/api/student.types';
import { Av } from '@/shared/components/ui/Avatar';
import { Card } from '@/shared/components/ui/PageHeader';

export function FacilitatorsCard({
  facilitators,
}: {
  facilitators: StudentDashboard['facilitators'];
}) {
  return (
    <Card title={facilitators.length > 1 ? 'Your facilitators' : 'Your facilitator'}>
      {facilitators.length ? (
        facilitators.map((f) => (
          <div key={f.name} className="pc" style={{ marginBottom: 10 }}>
            <Av name={f.name} size={40} />
            <span>
              <b>{f.name}</b>
              <small style={{ textTransform: 'capitalize' }}>{f.role.replace(/_/g, ' ')}</small>
            </span>
          </div>
        ))
      ) : (
        <p className="muted">Your facilitator has not been announced yet.</p>
      )}
    </Card>
  );
}
