import { useState } from 'react';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import { getProg, getStudent, progTitle } from '@/data/selectors';
import { Ic } from '@/shared/components/Icon';
import { Av } from '@/shared/components/ui/Avatar';
import { DataTable } from '@/shared/components/ui/DataTable';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { TabsBar } from '@/shared/components/ui/TabsBar';
import { downloadCertHtml } from '@/shared/utils/documents';
import { fD, fDY } from '@/shared/utils/format';

export function CertificatesPage() {
  const { db, updateDb, issueCert, logAct } = usePlatformData();
  const { toast } = useToast();

  const [tab, setTab] = useState('registry');
  const [verifyCode, setVerifyCode] = useState('');
  const [verifyChecked, setVerifyChecked] = useState(false);
  const [comp, setComp] = useState(String(db.rules.completion));
  const [att, setAtt] = useState(String(db.rules.attendance));
  const [pass, setPass] = useState(String(db.rules.pass));
  const [capstone, setCapstone] = useState(db.rules.capstone);

  const eligible = db.enrols.filter((e) => e.eligible || e.recommended);
  const trimmedCode = verifyCode.trim().toUpperCase();
  const foundCert = trimmedCode
    ? db.certs.find((c) => c.no.toUpperCase() === trimmedCode)
    : undefined;

  return (
    <>
      <PageHeader
        title="Certificates"
        sub="Issue, revoke and verify TFN certificates."
      />

      <TabsBar
        tabs={[
          { id: 'registry', label: 'Issued', count: db.certs.length },
          { id: 'eligible', label: 'Ready to certify', count: eligible.length },
          { id: 'verify', label: 'Verify' },
          { id: 'rules', label: 'Rules' },
        ]}
        active={tab}
        onChange={(nextTab) => {
          setTab(nextTab);
          setVerifyChecked(false);
        }}
      />

      {tab === 'registry' && (
        <Card>
          <DataTable
            rows={db.certs}
            rowKey={(c) => c.no}
            cols={[
              { header: 'Certificate', render: (c) => <b>{c.no}</b> },
              {
                header: 'Student',
                render: (c) => getStudent(db, c.sid)?.name || c.sid,
              },
              { header: 'Programme', render: (c) => progTitle(db, c.prog) },
              { header: 'Issued', render: (c) => fD(c.issued) },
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
                      <Ic name="download" />
                      Download
                    </button>
                    <button
                      type="button"
                      className="btn btn-line btn-sm"
                      onClick={() => {
                        const next = c.status === 'Issued' ? 'Revoked' : 'Issued';
                        updateDb((draft) => {
                          const target = draft.certs.find((x) => x.no === c.no);
                          if (target) {
                            target.status = next;
                            if (next === 'Issued') target.issued = new Date();
                          }
                        });
                        if (next === 'Revoked') {
                          logAct('Tochukwu Anyanwu', `revoked certificate ${c.no}`, 'badge-check', 'certificate');
                          toast('Certificate revoked. The student is notified.');
                        } else {
                          toast('Certificate reissued');
                        }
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

      {tab === 'eligible' && (
        <Card title="Students who meet the certificate rules">
          <DataTable
            rows={eligible}
            rowKey={(e) => e.id}
            emptyTitle="Nobody is waiting"
            emptyText="Students appear here when they meet the rules or a facilitator recommends them."
            emptyIcon="badge-check"
            cols={[
              {
                header: 'Student',
                render: (e) => {
                  const stu = getStudent(db, e.sid);
                  return (
                    <div className="pc">
                      <Av name={stu?.name || e.sid} size={30} />
                      <span>
                        <b>{stu?.name || e.sid}</b>
                        <small>{progTitle(db, e.prog)}</small>
                      </span>
                    </div>
                  );
                },
              },
              {
                header: 'Source',
                render: (e) => (e.recommended ? 'Facilitator recommended' : 'Rules met'),
              },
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
                      if (cert) toast(`Certificate ${cert.no} issued`);
                    }}
                  >
                    <Ic name="badge-check" />
                    Issue certificate
                  </button>
                ),
              },
            ]}
          />
        </Card>
      )}

      {tab === 'verify' && (
        <Card title="Verify a certificate">
          <div className="vbox">
            <input
              className="inp"
              placeholder="e.g. TFN-CERT-0001"
              value={verifyCode}
              onChange={(e) => setVerifyCode(e.target.value)}
              aria-label="Certificate number"
            />
            <button
              type="button"
              className="btn btn-brand"
              onClick={() => setVerifyChecked(true)}
            >
              Verify
            </button>
          </div>
          {verifyChecked &&
            (foundCert ? (
              <div className="callout ok">
                <Ic name="circle-check" />
                <span>
                  <b>{foundCert.no}</b> was issued to{' '}
                  <b>{getStudent(db, foundCert.sid)?.name || foundCert.sid}</b> for{' '}
                  {progTitle(db, foundCert.prog)} on {fDY(foundCert.issued)}. Status:{' '}
                  {foundCert.status}.
                </span>
              </div>
            ) : (
              <div className="callout warn">
                <Ic name="triangle-alert" />
                <span>No certificate matches that number.</span>
              </div>
            ))}
          <p className="muted small" style={{ marginTop: 14 }}>
            This is the same check the public Verify page performs.
          </p>
        </Card>
      )}

      {tab === 'rules' && (
        <Card
          title="Certificate rules"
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
                logAct('Tochukwu Anyanwu', 'updated certificate rules', 'badge-check', 'certificate');
                toast('Rules saved');
              }}
            >
              Save rules
            </button>
          }
        >
          <p className="muted" style={{ marginBottom: 14 }}>
            A certificate is issued when every rule below is met. Facilitators see each student's
            status against these rules.
          </p>
          <div className="fgrid">
            <div className="fld">
              <label htmlFor="r-completion">Minimum completion (%)</label>
              <input
                id="r-completion"
                type="number"
                className="inp"
                value={comp}
                onChange={(e) => setComp(e.target.value)}
              />
            </div>
            <div className="fld">
              <label htmlFor="r-attendance">Minimum attendance (%)</label>
              <input
                id="r-attendance"
                type="number"
                className="inp"
                value={att}
                onChange={(e) => setAtt(e.target.value)}
              />
            </div>
            <div className="fld">
              <label htmlFor="r-pass">Minimum average grade (%)</label>
              <input
                id="r-pass"
                type="number"
                className="inp"
                value={pass}
                onChange={(e) => setPass(e.target.value)}
              />
            </div>
          </div>
          <label className="chk">
            <input
              type="checkbox"
              checked={capstone}
              onChange={(e) => setCapstone(e.target.checked)}
            />
            <span>
              <b>Capstone project must be approved</b>
              <small>Students must submit and pass the final project.</small>
            </span>
          </label>
        </Card>
      )}
    </>
  );
}
