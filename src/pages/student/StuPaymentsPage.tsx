import { useAuth } from '@/app/providers/AuthContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import { getProg, getStudent, progTitle } from '@/data/selectors';
import { Ic } from '@/shared/components/Icon';
import { DataTable } from '@/shared/components/ui/DataTable';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { downloadReceiptHtml } from '@/shared/utils/documents';
import { fD, ngn } from '@/shared/utils/format';

export function StuPaymentsPage() {
  const { db } = usePlatformData();
  const { ids } = useAuth();
  const { toast } = useToast();

  const pays = db.payments
    .filter((p) => p.sid === ids.stu)
    .sort((a, b) => b.at.getTime() - a.at.getTime());
  const student = getStudent(db, ids.stu);

  return (
    <>
      <PageHeader title="Payments" sub="Your receipts and payment history." />
      <Card>
        <DataTable
          rows={pays}
          rowKey={(p) => p.id}
          emptyTitle="No payments yet"
          emptyText="Your payments will appear here."
          cols={[
            {
              header: 'Payment',
              render: (p) => (
                <>
                  <b>{p.id}</b>
                  <small className="sub">{p.ref}</small>
                </>
              ),
            },
            { header: 'Programme', render: (p) => progTitle(db, p.prog) },
            {
              header: 'Amount',
              render: (p) => (
                <>
                  <b>{ngn(p.amount)}</b>
                  {p.discount > 0 && <small className="sub">{p.code} applied</small>}
                </>
              ),
            },
            { header: 'Method', render: (p) => p.method },
            { header: 'Status', render: (p) => <Pill status={p.status} /> },
            { header: 'Date', render: (p) => fD(p.at) },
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
                    <Ic name="download" />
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
