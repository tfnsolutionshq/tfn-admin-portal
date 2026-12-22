import { useState } from 'react';
import { useToast } from '@/app/providers/ToastContext';
import { ApiError } from '@/core/api';
import type { StudentPayment } from '@/core/api/student.types';
import { useStudentPaymentsQuery } from '@/hooks/queries';
import { studentService } from '@/services/student.service';
import { DataTable, Pagination } from '@/shared/components/ui/DataTable';
import { Loader } from '@/shared/components/ui/Loader';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { fDY, ngn } from '@/shared/utils/format';
import {
  paymentMethodLabel,
  paymentStatusLabel,
  triggerBlobDownload,
} from '@/shared/utils/payments';
import { LoadError } from './LoadError';

function paymentDate(p: StudentPayment): string {
  return fDY(new Date(p.paid_at || p.created_at));
}

export function StuPaymentsPage() {
  const { toast } = useToast();
  const [page, setPage] = useState(1);
  const [downloadingRef, setDownloadingRef] = useState('');
  const paymentsQ = useStudentPaymentsQuery(page);
  const meta = paymentsQ.data?.meta;

  const handleReceipt = async (p: StudentPayment) => {
    setDownloadingRef(p.reference);
    try {
      const res = await studentService.fetchReceipt(p.reference);
      if (res.url) window.open(res.url, '_blank', 'noopener,noreferrer');
      else if (res.blob) triggerBlobDownload(res.blob, res.filename);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to download receipt', 'circle-alert');
    } finally {
      setDownloadingRef('');
    }
  };

  return (
    <>
      <PageHeader title="Payments" sub="Your receipts and payment history." />
      <Card>
        {paymentsQ.isLoading ? (
          <Loader label="Loading your payments…" />
        ) : paymentsQ.isError ? (
          <LoadError onRetry={() => paymentsQ.refetch()} />
        ) : (
          <>
            <DataTable
              rows={paymentsQ.data?.data || []}
              rowKey={(p) => p.reference}
              emptyTitle="No payments yet"
              emptyText="Your payments and receipts will appear here."
              emptyIcon="wallet"
              cols={[
                { header: 'Date', render: paymentDate },
                { header: 'Reference', render: (p) => p.reference },
                { header: 'Method', render: (p) => paymentMethodLabel(p.method) },
                { header: 'Amount', render: (p) => <b>{ngn(p.amount_kobo / 100)}</b> },
                {
                  header: 'Status',
                  render: (p) => <Pill status={p.status_label || paymentStatusLabel(p.status)} />,
                },
                {
                  header: 'Receipt',
                  render: (p) =>
                    p.receipt_available ? (
                      <button
                        type="button"
                        className="btn btn-line btn-sm"
                        disabled={downloadingRef === p.reference}
                        onClick={() => handleReceipt(p)}
                      >
                        {downloadingRef === p.reference ? 'Downloading…' : 'Download'}
                      </button>
                    ) : (
                      '—'
                    ),
                },
              ]}
            />
            {meta && meta.last_page > 1 && (
              <Pagination
                page={meta.current_page}
                totalPages={meta.last_page}
                totalRows={meta.total}
                perPage={meta.per_page}
                onPageChange={setPage}
              />
            )}
          </>
        )}
      </Card>
    </>
  );
}
