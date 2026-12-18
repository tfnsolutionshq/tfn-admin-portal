import { EmptyState } from '@/shared/components/ui/EmptyState';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';

export function StuCertificatesPage() {
  return (
    <>
      <PageHeader
        title="My certificates"
        sub="Download and share your achievements. Anyone can verify them online."
      />
      <Card>
        <EmptyState
          title="No certificates yet"
          text="Finish your programme and meet the requirements to earn your first certificate."
          icon="badge-check"
        />
      </Card>
    </>
  );
}
