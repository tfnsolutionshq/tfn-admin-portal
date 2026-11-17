import { useState } from 'react';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import { getProg, getStudent, progTitle } from '@/data/selectors';
import { Ic } from '@/shared/components/Icon';
import { DataTable } from '@/shared/components/ui/DataTable';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { TabsBar } from '@/shared/components/ui/TabsBar';
import { downloadCertHtml } from '@/shared/utils/documents';
import { fDY } from '@/shared/utils/format';

export function CertificatesPage() {
  const { db, updateDb, issueCert, logAct } = usePlatformData();
  const { toast } = useToast();

  const [tab, setTab] = useState('reg');
  const [verifyCode, setVerifyCode] = useState('TFN-CERT-0001');
  const [comp, setComp] = useState(String(db.rules.completion));
  const [att, setAtt] = useState(String(db.rules.attendance));
  const [pass, setPass] = useState(String(db.rules.pass));
  const [capstone, setCapstone] = useState(db.rules.capstone);

  const eligible = db.enrols.filter((e) => e.eligible);
  const foundCert = verifyCode.trim()
    ? db.certs.find((c) => c.no.toUpperCase() === verifyCode.trim().toUpperCase())
    : undefined;

  return (
    <>
      <PageHeader
        title="Certificates"
        sub="Issue, verify and manage TFN Academy completion certificates."
      />

      <TabsBar
        tabs={[
          { id: 'reg', label: 'Registry', count: db.certs.length },
          { id: 'elig', label: 'Ready to certify', count: eligible.length },
          { id: 'verify', label: 'Verify' },
          { id: 'rules', label: 'Criteria' },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === 'reg' && (
        <Card>
          <DataTable
            rows={db.certs}
            rowKey={(c) => c.no}
            cols={[
              { header: 'Certificate no.', render: (c) => <b>{c.no}</b> },
              {
                header: 'Student',
                render: (c) => getStudent(db, c.sid)?.name || c.sid,
              },
              { header: 'Programme', render: (c) => progTitle(db, c.prog) },
              { header: 'Issued', render: (c) => fDY(c.issued) },
              { header: 'Status', render: (c) => <Pill status={c.status} /> },
              {
                header: '',
                className: 'ra',
                render: (c) => (
                  <div className="row" style={{ justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      className="btn btn-line btn-sm"
                      onClick={() => {
                        downloadCertHtml(c, getStudent(db, c.sid), getProg(db, c.prog));
                        toast('Certificate downloaded');
                      }}
                    >
                      Download
                    </button>
                    <button
                      type="button"
                      className="btn btn-line btn-sm"
                      onClick={() => {
                        const next = c.status === 'Issued' ? 'Revoked' : 'Issued';
                        updateDb((draft) => {
                          const target = draft.certs.find((x) => x.no === c.no);
                          if (target) target.status = next;
                        });
                        logAct(
                          'Tochukwu Anyanwu',
                          `${next === 'Revoked' ? 'revoked' : 'reissued'} certificate ${c.no}`,
                          'badge-check',
                          'certificate'
                        );
                        toast(next === 'Revoked' ? 'Certificate revoked' : 'Certificate reissued');
                      }}
                    >
                      {c.status === 'Issued' ? 'Revoke' : 'Reissue'}
                    </button>
                  </div>
                ),
              },
            ]}
          />
        </Card>
      )}

      {tab === 'elig' && (
        <Card title="Students meeting all criteria">
          <DataTable
            rows={eligible}
            rowKey={(e) => e.id}
            emptyTitle="No students waiting"
            emptyText="Students appear here when they meet completion, attendance and grade criteria."
            cols={[
              {
                header: 'Student',
                render: (e) => <b>{getStudent(db, e.sid)?.name || e.sid}</b>,
              },
              { header: 'Programme', render: (e) => progTitle(db, e.prog) },
              { header: 'Average grade', render: (e) => `${e.avg}%` },
              {
                header: '',
                className: 'ra',
                render: (e) => (
                  <button
                    type="button"
                    className="btn btn-brand btn-sm"
                    onClick={() => {
                      const cert = issueCert(e.id, 'Tochukwu Anyanwu');
                      if (cert) toast(`Issued ${cert.no}`);
                    }}
                  >
                    Issue certificate
                  </button>
                ),
              },
            ]}
          />
        </Card>
      )}

      {tab === 'verify' && (
        <Card title="Verify a certificate number">
          <div className="row" style={{ marginBottom: 14 }}>
            <input
              className="inp"
              placeholder="e.g. TFN-CERT-0001"
              value={verifyCode}
              onChange={(e) => setVerifyCode(e.target.value)}
              style={{ maxWidth: 300 }}
            />
          </div>
          {foundCert ? (
            <div className={`callout ${foundCert.status === 'Issued' ? 'ok' : 'warn'}`}>
              <Ic name={foundCert.status === 'Issued' ? 'badge-check' : 'triangle-alert'} />
              <div>
                <b>
                  {foundCert.no} · {foundCert.status}
                </b>
                <p>
                  {getStudent(db, foundCert.sid)?.name} · {progTitle(db, foundCert.prog)} · issued{' '}
                  {fDY(foundCert.issued)}
                </p>
              </div>
            </div>
          ) : (
            <p className="muted">No certificate found with that number.</p>
          )}
        </Card>
      )}

      {tab === 'rules' && (
        <Card
          title="Graduation criteria"
          right={
            <button
              type="button"
              className="btn btn-brand btn-sm"
              onClick={() => {
                updateDb((draft) => {
                  draft.rules.completion = Number(comp) || 90;
                  draft.rules.attendance = Number(att) || 80;
                  draft.rules.pass = Number(pass) || 60;
                  draft.rules.capstone = capstone;
                });
                toast('Certificate criteria saved');
              }}
            >
              Save criteria
            </button>
          }
        >
          <div className="fgrid">
            <div className="fld">
              <label>Minimum lesson completion (%)</label>
              <input
                type="number"
                className="inp"
                value={comp}
                onChange={(e) => setComp(e.target.value)}
              />
            </div>
            <div className="fld">
              <label>Minimum attendance (%)</label>
              <input
                type="number"
                className="inp"
                value={att}
                onChange={(e) => setAtt(e.target.value)}
              />
            </div>
            <div className="fld">
              <label>Minimum average grade (%)</label>
              <input
                type="number"
                className="inp"
                value={pass}
                onChange={(e) => setPass(e.target.value)}
              />
            </div>
            <div className="fld" />
          </div>
          <label className="chk">
            <input
              type="checkbox"
              checked={capstone}
              onChange={(e) => setCapstone(e.target.checked)}
            />
            <div>
              <b>Capstone project graded and passed</b>
              <small>Learners must pass their final project before a certificate is issued.</small>
            </div>
          </label>
        </Card>
      )}
    </>
  );
}

