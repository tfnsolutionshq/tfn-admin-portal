import { useState } from 'react';
import { useToast } from '@/app/providers/ToastContext';
import { ApiError } from '@/core/api';
import type { AdminCertificate } from '@/core/api/certificates.types';
import { useStudentCertificatesQuery } from '@/hooks/queries';
import { studentService } from '@/services/student.service';
import { DataTable, Pagination } from '@/shared/components/ui/DataTable';
import { Loader } from '@/shared/components/ui/Loader';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import {
  certIsRevoked,
  certNumber,
  certProgrammeName,
  certStatusLabel,
} from '@/shared/utils/certificates';
import { fDY } from '@/shared/utils/format';
import { triggerBlobDownload } from '@/shared/utils/payments';
import { LoadError } from './LoadError';

export function StuCertificatesPage() {
  const { toast } = useToast();
  const [page, setPage] = useState(1);
  const [downloadingId, setDownloadingId] = useState('');
  const certsQ = useStudentCertificatesQuery(page);
  const meta = certsQ.data?.meta;

  const handleDownload = async (c: AdminCertificate) => {
    setDownloadingId(c.id);
    try {
      const res = await studentService.fetchCertificatePdf(c.id, certNumber(c));
      if (res.url) window.open(res.url, '_blank', 'noopener,noreferrer');
      else if (res.blob) triggerBlobDownload(res.blob, res.filename);
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to download certificate',
        'circle-alert',
      );
    } finally {
      setDownloadingId('');
    }
  };

  return (
    <>
      <PageHeader
        title="My certificates"
        sub="Download and share your achievements. Anyone can verify them online."
      />
      <Card>
        {certsQ.isLoading ? (
          <Loader label="Loading your certificates…" />
        ) : certsQ.isError ? (
          <LoadError onRetry={() => certsQ.refetch()} />
        ) : (
          <>
            <DataTable
              rows={certsQ.data?.data || []}
              rowKey={(c) => c.id}
              emptyTitle="No certificates yet"
              emptyText="Finish your programme and meet the requirements to earn your first certificate."
              emptyIcon="badge-check"
              cols={[
                { header: 'Programme', render: certProgrammeName },
                { header: 'Certificate no.', render: certNumber },
                {
                  header: 'Issued',
                  render: (c) => (c.issued_at ? fDY(new Date(c.issued_at)) : '—'),
                },
                { header: 'Status', render: (c) => <Pill status={certStatusLabel(c)} /> },
                {
                  header: 'Certificate',
                  render: (c) =>
                    certIsRevoked(c) ? (
                      '—'
                    ) : (
                      <button
                        type="button"
                        className="btn btn-line btn-sm"
                        disabled={downloadingId === c.id}
                        onClick={() => handleDownload(c)}
                      >
                        {downloadingId === c.id ? 'Downloading…' : 'Download PDF'}
                      </button>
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
