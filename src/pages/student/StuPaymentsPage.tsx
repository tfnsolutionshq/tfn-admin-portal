import { useAuth } from '@/app/providers/AuthContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import { getProg, getStudent, progTitle } from '@/data/selectors';
import { DataTable } from '@/shared/components/ui/DataTable';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { downloadReceiptHtml } from '@/shared/utils/documents';
import { fDY, ngn } from '@/shared/utils/format';

export function StuPaymentsPage() {
  const { db } = usePlatformData();
  const { ids } = useAuth();
  const { toast } = useToast();

  const pays = db.payments.filter((p) => p.sid === ids.stu);
  const student = getStudent(db, ids.stu);

  return (
    <>
      <PageHeader title="Payments" sub="Your course fee payments and receipts." />
      <Card>
        <DataTable
          rows={pays}
          rowKey={(p) => p.id}
          emptyTitle="No payments yet"
          cols={[
            { header: 'Programme', render: (p) => <b>{progTitle(db, p.prog)}</b> },
            { header: 'Amount', render: (p) => ngn(p.amount) },
            { header: 'Method', render: (p) => p.method },
            { header: 'Reference', render: (p) => p.ref },
            { header: 'Date', render: (p) => fDY(p.at) },
            { header: 'Status', render: (p) => <Pill status={p.status} /> },
            {
              header: '',
              className: 'ra',
              render: (p) =>
                p.status === 'Confirmed' ? (
                  <button
                    type="button"
                    className="btn btn-line btn-sm"
                    onClick={() => {
                      downloadReceiptHtml(p, student, getProg(db, p.prog));
                      toast('Receipt downloaded');
                    }}
                  >
                    Receipt
                  </button>
                ) : null,
            },
          ]}
        />
      </Card>
    </>
  );
}

