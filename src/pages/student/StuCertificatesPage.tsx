import { useAuth } from '@/app/providers/AuthContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import { getProg, getStudent, progTitle } from '@/data/selectors';
import { Ic } from '@/shared/components/Icon';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { downloadCertHtml } from '@/shared/utils/documents';
import { fDY } from '@/shared/utils/format';

export function StuCertificatesPage() {
  const { db } = usePlatformData();
  const { ids } = useAuth();
  const { toast } = useToast();

  const myCerts = db.certs.filter((c) => c.sid === ids.stu && c.status === 'Issued');
  const student = getStudent(db, ids.stu);

  return (
    <>
      <PageHeader
        title="My certificates"
        sub="Download and share your achievements. Anyone can verify them online."
      />

      {myCerts.length ? (
        <div className="grid3">
          {myCerts.map((c) => (
            <Card key={c.no} className="cert">
              <div className="certb">
                <Ic name="badge-check" />
              </div>
              <h3>{progTitle(db, c.prog)}</h3>
              <p className="muted">Issued {fDY(c.issued)}</p>
              <p>
                <b>{c.no}</b>
              </p>
              <div className="row">
                <button
                  type="button"
                  className="btn btn-brand btn-sm"
                  onClick={() => {
                    downloadCertHtml(c, student, getProg(db, c.prog));
                    toast('Certificate downloaded');
                  }}
                >
                  <Ic name="download" />
                  Download
                </button>
                <button
                  type="button"
                  className="btn btn-line btn-sm"
                  onClick={() => toast('Link copied to share on LinkedIn')}
                >
                  <Ic name="external-link" />
                  Share
                </button>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState
            title="No certificates yet"
            text="Finish your programme and meet the requirements to earn your first certificate."
            icon="badge-check"
          />
        </Card>
      )}
    </>
  );
}
