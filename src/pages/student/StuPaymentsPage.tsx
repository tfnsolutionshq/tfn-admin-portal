import { useState } from 'react';
import { useToast } from '@/app/providers/ToastContext';
import { ApiError } from '@/core/api';
import type { AdminPayment } from '@/core/api/finance.types';
import { useStudentPaymentsQuery } from '@/hooks/queries';
import { studentService } from '@/services/student.service';
import { DataTable, Pagination } from '@/shared/components/ui/DataTable';
import { Loader } from '@/shared/components/ui/Loader';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { fDY, ngn } from '@/shared/utils/format';
import {
  isPaid,
  paymentAmountNgn,
  paymentMethodLabel,
  paymentProgrammeName,
  paymentStatusLabel,
  triggerBlobDownload,
} from '@/shared/utils/payments';
import { LoadError } from './LoadError';

function paymentDate(p: AdminPayment): string {
  const raw = p.paid_at || p.confirmed_at || p.created_at;
  return raw ? fDY(new Date(raw)) : '—';
}

export function StuPaymentsPage() {
  const { toast } = useToast();
  const [page, setPage] = useState(1);
  const [downloadingId, setDownloadingId] = useState('');
  const paymentsQ = useStudentPaymentsQuery(page);
  const meta = paymentsQ.data?.meta;

  const handleReceipt = async (p: AdminPayment) => {
    setDownloadingId(p.id);
    try {
      const res = await studentService.fetchReceipt(p.id, p.reference || p.id);
      if (res.url) window.open(res.url, '_blank', 'noopener,noreferrer');
      else if (res.blob) triggerBlobDownload(res.blob, res.filename);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to download receipt', 'circle-alert');
    } finally {
      setDownloadingId('');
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
              rowKey={(p) => p.id}
              emptyTitle="No payments yet"
              emptyText="Your payments and receipts will appear here."
              emptyIcon="wallet"
              cols={[
                { header: 'Date', render: paymentDate },
                { header: 'Programme', render: paymentProgrammeName },
                { header: 'Method', render: (p) => paymentMethodLabel(p.method) },
                { header: 'Amount', render: (p) => <b>{ngn(paymentAmountNgn(p))}</b> },
                {
                  header: 'Status',
                  render: (p) => <Pill status={paymentStatusLabel(p.status)} />,
                },
                {
                  header: 'Receipt',
                  render: (p) =>
                    isPaid(p) ? (
                      <button
                        type="button"
                        className="btn btn-line btn-sm"
                        disabled={downloadingId === p.id}
                        onClick={() => handleReceipt(p)}
                      >
                        {downloadingId === p.id ? 'Downloading…' : 'Download'}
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
