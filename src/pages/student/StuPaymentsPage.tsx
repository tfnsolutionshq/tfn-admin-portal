import { EmptyState } from '@/shared/components/ui/EmptyState';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';

export function StuPaymentsPage() {
  return (
    <>
      <PageHeader title="Payments" sub="Your receipts and payment history." />
      <Card>
        <EmptyState
          title="No payments to display yet"
          text="Your confirmed payment receipts will appear here once synced."
          icon="wallet"
        />
      </Card>
    </>
  );
}
