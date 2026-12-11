import { useEffect, useMemo, useState } from 'react';
import { useOverlay } from '@/app/providers/OverlayContext';
import { useToast } from '@/app/providers/ToastContext';
import type { AdminCertificate, ReadyToCertifyItem } from '@/core/api/certificates.types';
import { ApiError } from '@/core/api/types';
import {
  useCertificateAssessmentQuery,
  useCertificateDetailQuery,
  useCertificateRulesQuery,
  useCertificatesListQuery,
  useCohortsListQuery,
  useIssueCertificateMutation,
  useProgrammesListQuery,
  useReadyToCertifyQuery,
  useRecordAssessmentMutation,
  useReissueCertificateMutation,
  useRevokeCertificateMutation,
  useUpdateCertificateRulesMutation,
} from '@/hooks/queries';
import { safeDate } from '@/pages/admin/generalHelpers';
import { certificatesService } from '@/services/certificates.service';
import { Ic } from '@/shared/components/Icon';
import { Av } from '@/shared/components/ui/Avatar';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { DataTable, Pagination, SearchBox } from '@/shared/components/ui/DataTable';
import { Loader } from '@/shared/components/ui/Loader';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ChipsBar, TabsBar } from '@/shared/components/ui/TabsBar';
import { fD, fDT, fDY } from '@/shared/utils/format';

/* ===== Helpers ===== */

const LEVEL_OPTIONS = [
  { v: 'Beginner', l: 'Beginner' },
  { v: 'Intermediate', l: 'Intermediate' },
  { v: 'Advanced', l: 'Advanced' },
];

function certNumber(c: AdminCertificate): string {
  return c.number || c.certificate_number || c.id.slice(0, 8);
}

function certHolderName(c: AdminCertificate): string {
  return c.holder_name || c.student?.name || c.student_name || '—';
}

function certProgrammeName(c: AdminCertificate): string {
  return c.programme?.name || c.programme?.title || c.programme_name || '—';
}

function certIsRevoked(c: AdminCertificate): boolean {
  return String(c.status || '').toLowerCase() === 'revoked' || Boolean(c.revoked_at);
}

function certStatusLabel(c: AdminCertificate): string {
  if (certIsRevoked(c)) return 'Revoked';
  const st = String(c.status || '').toLowerCase();
  if (st === 'valid') return 'Valid';
  if (st === 'issued') return 'Issued';
  return st ? st.replace(/^\w/, (ch) => ch.toUpperCase()) : 'Valid';
}

function actorLabel(actor: { name?: string; email?: string } | string | null | undefined): string {
  if (!actor) return '';
  if (typeof actor === 'string') return actor;
  return actor.name || actor.email || '';
}

function readyEnrolmentId(item: ReadyToCertifyItem): string {
  return item.enrolment_id || item.id || '';
}

function readyStudentName(item: ReadyToCertifyItem): string {
  return item.student?.name || item.student_name || '—';
}

function readyStudentEmail(item: ReadyToCertifyItem): string {
  return item.student?.email || item.student_email || '';
}

function readyProgrammeName(item: ReadyToCertifyItem): string {
  return item.programme?.name || item.programme?.title || item.programme_name || '—';
}

function readyCohortName(item: ReadyToCertifyItem): string {
  return item.cohort?.name || item.cohort_name || '';
}

function triggerPdfDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ===== Issue Certificate Modal ===== */

function IssueCertificateModal({ item }: { item: ReadyToCertifyItem }) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const issueMut = useIssueCertificateMutation();

  const enrolmentId = readyEnrolmentId(item);
  const studentName = readyStudentName(item);
  const programmeName = readyProgrammeName(item);

  const [level, setLevel] = useState(item.level || 'Beginner');
  const [fieldErrs, setFieldErrs] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState('');

  const handleIssue = async () => {
    setFieldErrs({});
    setFormErr('');
    if (!level.trim()) {
      setFieldErrs({ level: 'Select a level.' });
      return;
    }
    try {
      const cert = await issueMut.mutateAsync({
        enrolment_id: enrolmentId,
        level: level.trim(),
      });
      closeOverlays();
      toast(`Certificate ${certNumber(cert)} issued to ${studentName}.`);
    } catch (err) {
      if (err instanceof ApiError) {
        const next: Record<string, string> = {};
        for (const [k, msgs] of Object.entries(err.errors || {})) {
          if (msgs[0]) next[k] = msgs[0];
        }
        setFieldErrs(next);
        setFormErr(err.message);
      } else {
        setFormErr('Unable to issue certificate.');
      }
    }
  };

  return (
    <>
      <div className="pc big">
        <Av name={studentName} size={44} />
        <span>
          <b>{studentName}</b>
          <small>
            {programmeName}
            {readyCohortName(item) ? ` · ${readyCohortName(item)}` : ''}
          </small>
        </span>
      </div>

      {formErr && (
        <div className="callout bad" style={{ marginTop: 12 }}>
          <Ic name="circle-alert" />
          <span>{formErr}</span>
        </div>
      )}

      <div className="fld" style={{ marginTop: 12 }}>
        <label>Certificate level</label>
        <CustomDropdown
          value={level}
          options={LEVEL_OPTIONS}
          onChange={setLevel}
        />
        {fieldErrs.level && <span className="emsg">{fieldErrs.level}</span>}
        {fieldErrs.enrolment_id && <span className="emsg">{fieldErrs.enrolment_id}</span>}
      </div>

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          disabled={issueMut.isPending}
          onClick={closeOverlays}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          disabled={issueMut.isPending}
          onClick={handleIssue}
        >
          <Ic name="badge-check" />
          {issueMut.isPending ? 'Issuing…' : 'Issue certificate'}
        </button>
      </div>
    </>
  );
}

/* ===== Record Assessment Modal ===== */

function AssessmentModal({ item }: { item: ReadyToCertifyItem }) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const enrolmentId = readyEnrolmentId(item);
  const studentName = readyStudentName(item);
  const assessmentQ = useCertificateAssessmentQuery(enrolmentId);
  const recordMut = useRecordAssessmentMutation();

  const [completion, setCompletion] = useState('');
  const [avgGrade, setAvgGrade] = useState('');
  const [capstoneApproved, setCapstoneApproved] = useState(false);
  const [facilitatorRecommended, setFacilitatorRecommended] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const [fieldErrs, setFieldErrs] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState('');

  useEffect(() => {
    if (initialized || !assessmentQ.data) return;
    const a = assessmentQ.data;
    setCompletion(
      a.completion_percent !== null && a.completion_percent !== undefined
        ? String(a.completion_percent)
        : '',
    );
    setAvgGrade(
      a.average_grade !== null && a.average_grade !== undefined ? String(a.average_grade) : '',
    );
    setCapstoneApproved(Boolean(a.capstone_approved));
    setFacilitatorRecommended(Boolean(a.facilitator_recommended));
    setInitialized(true);
  }, [assessmentQ.data, initialized]);

  const handleSave = async () => {
    setFieldErrs({});
    setFormErr('');
    const nextErrs: Record<string, string> = {};
    const compNum = Number(completion);
    const gradeNum = Number(avgGrade);

    if (!completion.trim() || !Number.isFinite(compNum) || compNum < 0 || compNum > 100) {
      nextErrs.completion_percent = 'Enter a completion percentage between 0 and 100.';
    }
    if (!avgGrade.trim() || !Number.isFinite(gradeNum) || gradeNum < 0 || gradeNum > 100) {
      nextErrs.average_grade = 'Enter an average grade between 0 and 100.';
    }
    if (Object.keys(nextErrs).length) {
      setFieldErrs(nextErrs);
      return;
    }

    try {
      await recordMut.mutateAsync({
        enrolmentId,
        payload: {
          completion_percent: compNum,
          average_grade: gradeNum,
          capstone_approved: capstoneApproved,
          facilitator_recommended: facilitatorRecommended,
        },
      });
      closeOverlays();
      toast(`Assessment saved for ${studentName}.`);
    } catch (err) {
      if (err instanceof ApiError) {
        const next: Record<string, string> = {};
        for (const [k, msgs] of Object.entries(err.errors || {})) {
          if (msgs[0]) next[k] = msgs[0];
        }
        setFieldErrs(next);
        setFormErr(err.message);
      } else {
        setFormErr('Unable to save assessment.');
      }
    }
  };

  if (assessmentQ.isLoading) {
    return <Loader label="Loading assessment…" />;
  }

  if (assessmentQ.isError) {
    return (
      <div className="callout bad">
        <Ic name="circle-alert" />
        <span>{(assessmentQ.error as Error)?.message || 'Unable to load assessment.'}</span>
        <button
          type="button"
          className="btn btn-line btn-sm"
          style={{ marginLeft: 'auto' }}
          onClick={() => assessmentQ.refetch()}
        >
          Retry
        </button>
      </div>
    );
  }

  const attendancePct = assessmentQ.data?.attendance_percent ?? item.attendance_percent;

  return (
    <>
      <div className="pc big">
        <Av name={studentName} size={44} />
        <span>
          <b>{studentName}</b>
          <small>
            {readyProgrammeName(item)}
            {attendancePct !== null && attendancePct !== undefined
              ? ` · Attendance: ${attendancePct}%`
              : ''}
          </small>
        </span>
      </div>

      {formErr && (
        <div className="callout bad" style={{ marginTop: 12 }}>
          <Ic name="circle-alert" />
          <span>{formErr}</span>
        </div>
      )}

      <div className="fgrid" style={{ marginTop: 12 }}>
        <div className="fld">
          <label>Completion (%)</label>
          <input
            type="number"
            min={0}
            max={100}
            className="inp"
            placeholder="0–100"
            value={completion}
            onChange={(e) => setCompletion(e.target.value)}
          />
          {fieldErrs.completion_percent && (
            <span className="emsg">{fieldErrs.completion_percent}</span>
          )}
        </div>
        <div className="fld">
          <label>Average grade (%)</label>
          <input
            type="number"
            min={0}
            max={100}
            className="inp"
            placeholder="0–100"
            value={avgGrade}
            onChange={(e) => setAvgGrade(e.target.value)}
          />
          {fieldErrs.average_grade && <span className="emsg">{fieldErrs.average_grade}</span>}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12 }}>
        <label className="chk">
          <input
            type="checkbox"
            checked={capstoneApproved}
            onChange={(e) => setCapstoneApproved(e.target.checked)}
          />
          <span>
            <b>Capstone approved</b>
            <small>Student has submitted and passed the final capstone project.</small>
          </span>
        </label>

        <label className="chk">
          <input
            type="checkbox"
            checked={facilitatorRecommended}
            onChange={(e) => setFacilitatorRecommended(e.target.checked)}
          />
          <span>
            <b>Facilitator recommended</b>
            <small>Explicitly recommended for certification by their facilitator.</small>
          </span>
        </label>
      </div>

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          disabled={recordMut.isPending}
          onClick={closeOverlays}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          disabled={recordMut.isPending}
          onClick={handleSave}
        >
          {recordMut.isPending ? 'Saving…' : 'Save assessment'}
        </button>
      </div>
    </>
  );
}

/* ===== Revoke Certificate Modal ===== */

function RevokeCertificateModal({ cert }: { cert: AdminCertificate }) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const revokeMut = useRevokeCertificateMutation();

  const [reason, setReason] = useState('');
  const [fieldErrs, setFieldErrs] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState('');

  const handleRevoke = async () => {
    setFieldErrs({});
    setFormErr('');
    if (!reason.trim()) {
      setFieldErrs({ reason: 'Provide a reason for revoking this certificate.' });
      return;
    }
    try {
      await revokeMut.mutateAsync({ id: cert.id, payload: { reason: reason.trim() } });
      closeOverlays();
      toast(`Certificate ${certNumber(cert)} revoked.`);
    } catch (err) {
      if (err instanceof ApiError) {
        const next: Record<string, string> = {};
        for (const [k, msgs] of Object.entries(err.errors || {})) {
          if (msgs[0]) next[k] = msgs[0];
        }
        setFieldErrs(next);
        setFormErr(err.message);
      } else {
        setFormErr('Unable to revoke certificate.');
      }
    }
  };

  return (
    <>
      <p style={{ marginBottom: 12 }}>
        Revoking <b>{certNumber(cert)}</b> ({certHolderName(cert)}) marks it invalid on the public
        verification registry.
      </p>

      {formErr && (
        <div className="callout bad" style={{ marginBottom: 12 }}>
          <Ic name="circle-alert" />
          <span>{formErr}</span>
        </div>
      )}

      <div className="fld">
        <label>Reason for revocation</label>
        <textarea
          className="inp"
          rows={3}
          placeholder="e.g. Issued in error"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        {fieldErrs.reason && <span className="emsg">{fieldErrs.reason}</span>}
      </div>

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          disabled={revokeMut.isPending}
          onClick={closeOverlays}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          disabled={revokeMut.isPending}
          onClick={handleRevoke}
        >
          {revokeMut.isPending ? 'Revoking…' : 'Revoke certificate'}
        </button>
      </div>
    </>
  );
}

/* ===== Reissue Certificate Modal ===== */

function ReissueCertificateModal({ cert }: { cert: AdminCertificate }) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const reissueMut = useReissueCertificateMutation();

  const [reason, setReason] = useState('');
  const [holderName, setHolderName] = useState(certHolderName(cert) === '—' ? '' : certHolderName(cert));
  const [level, setLevel] = useState(cert.level || 'Beginner');
  const [fieldErrs, setFieldErrs] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState('');

  const handleReissue = async () => {
    setFieldErrs({});
    setFormErr('');
    if (!reason.trim()) {
      setFieldErrs({ reason: 'Provide a reason for reissuing this certificate.' });
      return;
    }
    try {
      const nextCert = await reissueMut.mutateAsync({
        id: cert.id,
        payload: {
          reason: reason.trim(),
          holder_name: holderName.trim() || undefined,
          level: level.trim() || undefined,
        },
      });
      closeOverlays();
      toast(`Certificate reissued as ${certNumber(nextCert)}.`);
    } catch (err) {
      if (err instanceof ApiError) {
        const next: Record<string, string> = {};
        for (const [k, msgs] of Object.entries(err.errors || {})) {
          if (msgs[0]) next[k] = msgs[0];
        }
        setFieldErrs(next);
        setFormErr(err.message);
      } else {
        setFormErr('Unable to reissue certificate.');
      }
    }
  };

  return (
    <>
      <div className="callout" style={{ marginBottom: 12 }}>
        <Ic name="info" />
        <span>
          Reissuing <b>{certNumber(cert)}</b> generates a replacement certificate with updated
          details.
        </span>
      </div>

      {formErr && (
        <div className="callout bad" style={{ marginBottom: 12 }}>
          <Ic name="circle-alert" />
          <span>{formErr}</span>
        </div>
      )}

      <div className="fgrid">
        <div className="fld">
          <label>Holder name</label>
          <input
            className="inp"
            placeholder="Full name on certificate"
            value={holderName}
            onChange={(e) => setHolderName(e.target.value)}
          />
          {fieldErrs.holder_name && <span className="emsg">{fieldErrs.holder_name}</span>}
        </div>
        <div className="fld">
          <label>Level</label>
          <CustomDropdown value={level} options={LEVEL_OPTIONS} onChange={setLevel} />
          {fieldErrs.level && <span className="emsg">{fieldErrs.level}</span>}
        </div>
        <div className="fld" style={{ gridColumn: '1 / -1' }}>
          <label>Reason for reissue</label>
          <textarea
            className="inp"
            rows={3}
            placeholder="e.g. Name correction"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          {fieldErrs.reason && <span className="emsg">{fieldErrs.reason}</span>}
        </div>
      </div>

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          disabled={reissueMut.isPending}
          onClick={closeOverlays}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          disabled={reissueMut.isPending}
          onClick={handleReissue}
        >
          {reissueMut.isPending ? 'Reissuing…' : 'Reissue certificate'}
        </button>
      </div>
    </>
  );
}

/* ===== Certificate Detail Drawer ===== */

function CertificateDetailDrawer({ certificateId }: { certificateId: string }) {
  const { openModal } = useOverlay();
  const { toast } = useToast();
  const detailQ = useCertificateDetailQuery(certificateId);
  const [downloading, setDownloading] = useState(false);

  if (detailQ.isLoading) {
    return <Loader label="Loading certificate details…" />;
  }

  if (detailQ.isError) {
    return (
      <div className="callout bad">
        <Ic name="circle-alert" />
        <span>{(detailQ.error as Error)?.message || 'Unable to load certificate details.'}</span>
        <button
          type="button"
          className="btn btn-line btn-sm"
          style={{ marginLeft: 'auto' }}
          onClick={() => detailQ.refetch()}
        >
          Retry
        </button>
      </div>
    );
  }

  const c = detailQ.data;
  if (!c) return null;

  const holder = certHolderName(c);
  const revoked = certIsRevoked(c);
  const issuedBy = actorLabel(c.issued_by);
  const revokedBy = actorLabel(c.revoked_by);
  const revokeReason = c.revocation_reason || c.revoke_reason || c.reason || '';

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const res = await certificatesService.fetchPdf(c.id, certNumber(c));
      if (res.url) {
        window.open(res.url, '_blank', 'noopener,noreferrer');
      } else if (res.blob) {
        triggerPdfDownload(res.blob, res.filename);
      }
      toast('Certificate PDF downloaded.');
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to download certificate PDF.',
        'circle-alert',
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <>
      <div className="dh">
        <Av name={holder} size={52} />
        <div>
          <h3>{certNumber(c)}</h3>
          <small>
            {holder}
            {c.student?.email ? ` · ${c.student.email}` : ''}
          </small>
        </div>
        <Pill status={certStatusLabel(c)} />
      </div>

      <div className="dsec">
        <h5>Certificate details</h5>
        <dl className="kvl">
          <div>
            <dt>Holder name</dt>
            <dd>
              <b>{holder}</b>
            </dd>
          </div>
          <div>
            <dt>Programme</dt>
            <dd>{certProgrammeName(c)}</dd>
          </div>
          {c.cohort?.name || c.cohort_name ? (
            <div>
              <dt>Cohort</dt>
              <dd>{c.cohort?.name || c.cohort_name}</dd>
            </div>
          ) : null}
          {c.level && (
            <div>
              <dt>Level</dt>
              <dd>{c.level}</dd>
            </div>
          )}
          {c.issued_at && (
            <div>
              <dt>Issued</dt>
              <dd>{fDT(safeDate(c.issued_at))}</dd>
            </div>
          )}
          {issuedBy && (
            <div>
              <dt>Issued by</dt>
              <dd>{issuedBy}</dd>
            </div>
          )}
          {revoked && c.revoked_at && (
            <div>
              <dt>Revoked at</dt>
              <dd>{fDT(safeDate(c.revoked_at))}</dd>
            </div>
          )}
          {revoked && revokedBy && (
            <div>
              <dt>Revoked by</dt>
              <dd>{revokedBy}</dd>
            </div>
          )}
          {revoked && revokeReason && (
            <div>
              <dt>Revocation reason</dt>
              <dd>{revokeReason}</dd>
            </div>
          )}
          {c.reissue_reason && (
            <div>
              <dt>Reissue reason</dt>
              <dd>{c.reissue_reason}</dd>
            </div>
          )}
        </dl>
      </div>

      <div className="dsec">
        <h5>Actions</h5>
        <div className="row">
          <button
            type="button"
            className="btn btn-line btn-sm"
            disabled={downloading}
            onClick={handleDownload}
          >
            <Ic name="download" />
            {downloading ? 'Downloading…' : 'Download PDF'}
          </button>

          {!revoked && (
            <button
              type="button"
              className="btn btn-line btn-sm"
              onClick={() =>
                openModal('Revoke certificate', () => <RevokeCertificateModal cert={c} />)
              }
            >
              Revoke
            </button>
          )}

          <button
            type="button"
            className="btn btn-brand btn-sm"
            onClick={() =>
              openModal('Reissue certificate', () => <ReissueCertificateModal cert={c} />)
            }
          >
            Reissue
          </button>
        </div>
      </div>
    </>
  );
}

/* ===== Main Certificates Page ===== */

const CERT_SORT_OPTIONS = [
  { v: '-issued_at', l: 'Newest issued' },
  { v: 'issued_at', l: 'Oldest issued' },
  { v: 'number', l: 'Number (A–Z)' },
  { v: 'holder_name', l: 'Holder (A–Z)' },
];

const READY_SORT_OPTIONS = [
  { v: '-activated_at', l: 'Recently activated' },
  { v: 'activated_at', l: 'Earliest activated' },
  { v: '-created_at', l: 'Newest enrolled' },
];

const READY_STATUS_OPTIONS = [
  { v: '', l: 'All statuses' },
  { v: 'active', l: 'Active' },
  { v: 'completed', l: 'Completed' },
];

export function CertificatesPage() {
  const { openDrawer, openModal } = useOverlay();
  const { toast } = useToast();

  const [tab, setTab] = useState<'registry' | 'eligible' | 'verify' | 'rules'>('registry');

  // Issued tab filters
  const [certStatus, setCertStatus] = useState<'all' | 'valid' | 'revoked'>('all');
  const [certProg, setCertProg] = useState('');
  const [certLevel, setCertLevel] = useState('');
  const [certFrom, setCertFrom] = useState('');
  const [certTo, setCertTo] = useState('');
  const [certSort, setCertSort] = useState('-issued_at');
  const [certQuery, setCertQuery] = useState('');
  const [debouncedCertQuery, setDebouncedCertQuery] = useState('');
  const [certPage, setCertPage] = useState(1);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  // Ready tab filters
  const [readyProg, setReadyProg] = useState('');
  const [readyCohort, setReadyCohort] = useState('');
  const [readyStatus, setReadyStatus] = useState('');
  const [readySort, setReadySort] = useState('-activated_at');
  const [readyQuery, setReadyQuery] = useState('');
  const [debouncedReadyQuery, setDebouncedReadyQuery] = useState('');
  const [readyPage, setReadyPage] = useState(1);

  // Verify tab state
  const [verifyCode, setVerifyCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<AdminCertificate | null>(null);
  const [verifyNotFound, setVerifyNotFound] = useState(false);
  const [verifyError, setVerifyError] = useState('');

  // Rules tab state
  const [comp, setComp] = useState('');
  const [att, setAtt] = useState('');
  const [pass, setPass] = useState('');
  const [capstone, setCapstone] = useState(true);
  const [rulesLoaded, setRulesLoaded] = useState(false);
  const [ruleErrs, setRuleErrs] = useState<Record<string, string>>({});
  const [ruleFormErr, setRuleFormErr] = useState('');

  const perPage = 10;

  useEffect(() => {
    const t = setTimeout(() => setDebouncedCertQuery(certQuery.trim()), 300);
    return () => clearTimeout(t);
  }, [certQuery]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedReadyQuery(readyQuery.trim()), 300);
    return () => clearTimeout(t);
  }, [readyQuery]);

  // Queries
  const certsQ = useCertificatesListQuery(
    {
      page: certPage,
      per_page: perPage,
      q: debouncedCertQuery || undefined,
      status: certStatus === 'all' ? undefined : certStatus,
      programme_id: certProg || undefined,
      level: certLevel || undefined,
      issued_from: certFrom || undefined,
      issued_to: certTo || undefined,
      sort: certSort,
    },
    tab === 'registry',
  );

  const readyQ = useReadyToCertifyQuery(
    {
      page: readyPage,
      per_page: perPage,
      q: debouncedReadyQuery || undefined,
      programme_id: readyProg || undefined,
      cohort_id: readyCohort || undefined,
      status: readyStatus || undefined,
      sort: readySort,
    },
    tab === 'eligible',
  );

  const rulesQ = useCertificateRulesQuery(tab === 'rules');
  const updateRulesMut = useUpdateCertificateRulesMutation();

  const programmesQ = useProgrammesListQuery(
    { per_page: 100 },
    tab === 'registry' || tab === 'eligible',
  );
  const cohortsQ = useCohortsListQuery({ per_page: 100 }, tab === 'eligible');

  useEffect(() => {
    if (rulesQ.data && !rulesLoaded) {
      setComp(String(rulesQ.data.min_completion ?? 90));
      setAtt(String(rulesQ.data.min_attendance ?? 80));
      setPass(String(rulesQ.data.min_grade ?? 60));
      setCapstone(Boolean(rulesQ.data.require_capstone));
      setRulesLoaded(true);
    }
  }, [rulesQ.data, rulesLoaded]);

  const programmeOptions = useMemo(
    () => [
      { v: '', l: 'All programmes' },
      ...(programmesQ.data?.data || []).map((pr) => ({
        v: pr.id,
        l: pr.name || pr.short_name || pr.slug || 'Programme',
      })),
    ],
    [programmesQ.data],
  );

  const cohortOptions = useMemo(
    () => [
      { v: '', l: 'All cohorts' },
      ...(cohortsQ.data?.data || []).map((c) => ({
        v: c.id,
        l: c.name || 'Cohort',
      })),
    ],
    [cohortsQ.data],
  );

  const handleRowDownload = async (c: AdminCertificate) => {
    setDownloadingId(c.id);
    try {
      const res = await certificatesService.fetchPdf(c.id, certNumber(c));
      if (res.url) {
        window.open(res.url, '_blank', 'noopener,noreferrer');
      } else if (res.blob) {
        triggerPdfDownload(res.blob, res.filename);
      }
      toast('Certificate PDF downloaded.');
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to download certificate PDF.',
        'circle-alert',
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const handleVerify = async () => {
    const code = verifyCode.trim();
    if (!code) return;
    setVerifying(true);
    setVerifyResult(null);
    setVerifyNotFound(false);
    setVerifyError('');
    try {
      const res = await certificatesService.verifyPublic(code);
      setVerifyResult(res);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setVerifyNotFound(true);
      } else {
        setVerifyError(
          err instanceof ApiError ? err.message : 'Unable to verify certificate right now.',
        );
      }
    } finally {
      setVerifying(false);
    }
  };

  const handleSaveRules = async () => {
    setRuleErrs({});
    setRuleFormErr('');
    const nextErrs: Record<string, string> = {};
    const cNum = Number(comp);
    const aNum = Number(att);
    const pNum = Number(pass);

    if (!comp.trim() || !Number.isFinite(cNum) || cNum < 0 || cNum > 100) {
      nextErrs.min_completion = 'Enter a value between 0 and 100.';
    }
    if (!att.trim() || !Number.isFinite(aNum) || aNum < 0 || aNum > 100) {
      nextErrs.min_attendance = 'Enter a value between 0 and 100.';
    }
    if (!pass.trim() || !Number.isFinite(pNum) || pNum < 0 || pNum > 100) {
      nextErrs.min_grade = 'Enter a value between 0 and 100.';
    }
    if (Object.keys(nextErrs).length) {
      setRuleErrs(nextErrs);
      return;
    }

    try {
      await updateRulesMut.mutateAsync({
        min_completion: cNum,
        min_attendance: aNum,
        min_grade: pNum,
        require_capstone: capstone,
      });
      toast('Certificate eligibility rules saved.');
    } catch (err) {
      if (err instanceof ApiError) {
        const next: Record<string, string> = {};
        for (const [k, msgs] of Object.entries(err.errors || {})) {
          if (msgs[0]) next[k] = msgs[0];
        }
        setRuleErrs(next);
        setRuleFormErr(err.message);
      } else {
        setRuleFormErr('Unable to save eligibility rules.');
      }
    }
  };

  const certRows = certsQ.data?.data || [];
  const certMeta = certsQ.data?.meta;
  const certTotalPages = Math.max(1, certMeta?.last_page ?? 1);
  const certTotalRows = certMeta?.total ?? certRows.length;
  const certCurrentPage = certMeta?.current_page ?? certPage;

  const readyRows = readyQ.data?.data || [];
  const readyMeta = readyQ.data?.meta;
  const readyTotalPages = Math.max(1, readyMeta?.last_page ?? 1);
  const readyTotalRows = readyMeta?.total ?? readyRows.length;
  const readyCurrentPage = readyMeta?.current_page ?? readyPage;

  return (
    <>
      <PageHeader title="Certificates" sub="Issue, revoke and verify TFN certificates." />

      <TabsBar
        tabs={[
          { id: 'registry', label: 'Issued', count: tab === 'registry' ? certTotalRows : undefined },
          {
            id: 'eligible',
            label: 'Ready to certify',
            count: tab === 'eligible' ? readyTotalRows : undefined,
          },
          { id: 'verify', label: 'Verify' },
          { id: 'rules', label: 'Rules' },
        ]}
        active={tab}
        onChange={(nextTab) => {
          setTab(nextTab as 'registry' | 'eligible' | 'verify' | 'rules');
        }}
      />

      {tab === 'registry' && (
        <>
          <ChipsBar
            chips={[
              { id: 'all', label: 'All' },
              { id: 'valid', label: 'Valid' },
              { id: 'revoked', label: 'Revoked' },
            ]}
            active={certStatus}
            onChange={(f) => {
              setCertStatus(f as 'all' | 'valid' | 'revoked');
              setCertPage(1);
            }}
          />

          <div className="toolbar" style={{ flexWrap: 'wrap', gap: 8 }}>
            <SearchBox
              value={certQuery}
              onChange={(v) => {
                setCertQuery(v);
                setCertPage(1);
              }}
              placeholder="Search certificate number or holder"
            />
            <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
              <div style={{ minWidth: 165 }}>
                <CustomDropdown
                  value={certProg}
                  options={programmeOptions}
                  onChange={(v) => {
                    setCertProg(v);
                    setCertPage(1);
                  }}
                  placeholder="All programmes"
                />
              </div>
              <div style={{ minWidth: 135 }}>
                <CustomDropdown
                  value={certLevel}
                  options={[{ v: '', l: 'All levels' }, ...LEVEL_OPTIONS]}
                  onChange={(v) => {
                    setCertLevel(v);
                    setCertPage(1);
                  }}
                  placeholder="All levels"
                />
              </div>
              <input
                type="date"
                className="inp"
                aria-label="Issued from"
                title="Issued from"
                style={{ width: 138, height: 34, padding: '4px 8px', fontSize: 12.5 }}
                value={certFrom}
                onChange={(e) => {
                  setCertFrom(e.target.value);
                  setCertPage(1);
                }}
              />
              <input
                type="date"
                className="inp"
                aria-label="Issued to"
                title="Issued to"
                style={{ width: 138, height: 34, padding: '4px 8px', fontSize: 12.5 }}
                value={certTo}
                onChange={(e) => {
                  setCertTo(e.target.value);
                  setCertPage(1);
                }}
              />
              <div style={{ minWidth: 145 }}>
                <CustomDropdown
                  value={certSort}
                  options={CERT_SORT_OPTIONS}
                  onChange={(v) => {
                    setCertSort(v);
                    setCertPage(1);
                  }}
                />
              </div>
            </div>
          </div>

          <Card>
            {certsQ.isLoading ? (
              <Loader label="Loading certificates…" />
            ) : certsQ.isError ? (
              <div className="callout bad">
                <Ic name="circle-alert" />
                <span>{(certsQ.error as Error)?.message || 'Unable to load certificates.'}</span>
                <button
                  type="button"
                  className="btn btn-line btn-sm"
                  style={{ marginLeft: 'auto' }}
                  onClick={() => certsQ.refetch()}
                >
                  Retry
                </button>
              </div>
            ) : certRows.length === 0 ? (
              <div className="empty">
                <Ic name="badge-check" />
                <p>No certificates match the current filters.</p>
              </div>
            ) : (
              <>
                <DataTable
                  rows={certRows}
                  rowKey={(c) => c.id}
                  onRowClick={(c) =>
                    openDrawer(certNumber(c), () => (
                      <CertificateDetailDrawer certificateId={c.id} />
                    ))
                  }
                  cols={[
                    {
                      header: 'Certificate',
                      className: 'nowrap',
                      render: (c) => <b>{certNumber(c)}</b>,
                    },
                    {
                      header: 'Holder',
                      className: 'nowrap',
                      render: (c) => (
                        <>
                          <span>{certHolderName(c)}</span>
                          {c.student?.email && <small className="sub">{c.student.email}</small>}
                        </>
                      ),
                    },
                    {
                      header: 'Programme',
                      className: 'nowrap',
                      render: (c) => (
                        <>
                          <span>{certProgrammeName(c)}</span>
                          {c.level && <small className="sub">{c.level}</small>}
                        </>
                      ),
                    },
                    {
                      header: 'Issued',
                      className: 'nowrap',
                      render: (c) => (c.issued_at ? fD(safeDate(c.issued_at)) : '—'),
                    },
                    {
                      header: 'Status',
                      className: 'nowrap',
                      render: (c) => <Pill status={certStatusLabel(c)} />,
                    },
                    {
                      header: '',
                      className: 'ra',
                      render: (c) => {
                        const revoked = certIsRevoked(c);
                        return (
                          <div
                            className="row"
                            style={{ justifyContent: 'flex-end' }}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              className="btn btn-line btn-sm"
                              disabled={downloadingId === c.id}
                              onClick={() => handleRowDownload(c)}
                            >
                              <Ic name="download" />
                              {downloadingId === c.id ? 'Loading…' : 'PDF'}
                            </button>
                            {!revoked ? (
                              <button
                                type="button"
                                className="btn btn-line btn-sm"
                                onClick={() =>
                                  openModal('Revoke certificate', () => (
                                    <RevokeCertificateModal cert={c} />
                                  ))
                                }
                              >
                                Revoke
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="btn btn-line btn-sm"
                                onClick={() =>
                                  openModal('Reissue certificate', () => (
                                    <ReissueCertificateModal cert={c} />
                                  ))
                                }
                              >
                                Reissue
                              </button>
                            )}
                          </div>
                        );
                      },
                    },
                  ]}
                />
                <Pagination
                  page={certCurrentPage}
                  totalPages={certTotalPages}
                  totalRows={certTotalRows}
                  perPage={perPage}
                  onPageChange={setCertPage}
                />
              </>
            )}
          </Card>
        </>
      )}

      {tab === 'eligible' && (
        <>
          <div className="toolbar" style={{ flexWrap: 'wrap', gap: 8 }}>
            <SearchBox
              value={readyQuery}
              onChange={(v) => {
                setReadyQuery(v);
                setReadyPage(1);
              }}
              placeholder="Search student or programme"
            />
            <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
              <div style={{ minWidth: 165 }}>
                <CustomDropdown
                  value={readyProg}
                  options={programmeOptions}
                  onChange={(v) => {
                    setReadyProg(v);
                    setReadyPage(1);
                  }}
                  placeholder="All programmes"
                />
              </div>
              <div style={{ minWidth: 160 }}>
                <CustomDropdown
                  value={readyCohort}
                  options={cohortOptions}
                  onChange={(v) => {
                    setReadyCohort(v);
                    setReadyPage(1);
                  }}
                  placeholder="All cohorts"
                />
              </div>
              <div style={{ minWidth: 140 }}>
                <CustomDropdown
                  value={readyStatus}
                  options={READY_STATUS_OPTIONS}
                  onChange={(v) => {
                    setReadyStatus(v);
                    setReadyPage(1);
                  }}
                  placeholder="All statuses"
                />
              </div>
              <div style={{ minWidth: 155 }}>
                <CustomDropdown
                  value={readySort}
                  options={READY_SORT_OPTIONS}
                  onChange={(v) => {
                    setReadySort(v);
                    setReadyPage(1);
                  }}
                />
              </div>
            </div>
          </div>

          <Card title="Students ready to certify">
            {readyQ.isLoading ? (
              <Loader label="Loading eligible students…" />
            ) : readyQ.isError ? (
              <div className="callout bad">
                <Ic name="circle-alert" />
                <span>
                  {(readyQ.error as Error)?.message || 'Unable to load students ready to certify.'}
                </span>
                <button
                  type="button"
                  className="btn btn-line btn-sm"
                  style={{ marginLeft: 'auto' }}
                  onClick={() => readyQ.refetch()}
                >
                  Retry
                </button>
              </div>
            ) : readyRows.length === 0 ? (
              <div className="empty">
                <Ic name="badge-check" />
                <p>Nobody is waiting. Students appear here once they meet rules or are recommended.</p>
              </div>
            ) : (
              <>
                <DataTable
                  rows={readyRows}
                  rowKey={(e) => readyEnrolmentId(e)}
                  cols={[
                    {
                      header: 'Student',
                      className: 'nowrap',
                      render: (e) => {
                        const name = readyStudentName(e);
                        const email = readyStudentEmail(e);
                        return (
                          <div className="pc">
                            <Av name={name} size={30} />
                            <span>
                              <b>{name}</b>
                              <small>{email || readyProgrammeName(e)}</small>
                            </span>
                          </div>
                        );
                      },
                    },
                    {
                      header: 'Programme',
                      className: 'nowrap',
                      render: (e) => (
                        <>
                          <span>{readyProgrammeName(e)}</span>
                          {readyCohortName(e) && <small className="sub">{readyCohortName(e)}</small>}
                        </>
                      ),
                    },
                    {
                      header: 'Assessment',
                      className: 'nowrap',
                      render: (e) => {
                        const a = e.assessment;
                        const compVal = a?.completion_percent ?? e.completion_percent;
                        const attVal = a?.attendance_percent ?? e.attendance_percent;
                        const gradeVal = a?.average_grade ?? e.average_grade;
                        const parts: string[] = [];
                        if (compVal !== null && compVal !== undefined) parts.push(`Comp ${compVal}%`);
                        if (attVal !== null && attVal !== undefined) parts.push(`Att ${attVal}%`);
                        if (gradeVal !== null && gradeVal !== undefined) parts.push(`Avg ${gradeVal}%`);
                        return parts.length ? parts.join(' · ') : 'Not recorded';
                      },
                    },
                    {
                      header: 'Eligibility',
                      className: 'nowrap',
                      render: (e) => {
                        const a = e.assessment;
                        const rec = a?.facilitator_recommended ?? e.facilitator_recommended;
                        const meets = a?.eligible ?? a?.is_eligible ?? a?.meets_rules ?? e.eligible ?? e.is_eligible ?? e.meets_rules;
                        if (rec) return <Pill status="Active" text="Facilitator recommended" />;
                        if (meets) return <Pill status="Valid" text="Rules met" />;
                        return <Pill status="Pending" text="In progress" />;
                      },
                    },
                    {
                      header: '',
                      className: 'ra',
                      render: (e) => (
                        <div className="row" style={{ justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            className="btn btn-line btn-sm"
                            onClick={() =>
                              openModal('Record assessment', () => <AssessmentModal item={e} />)
                            }
                          >
                            Assessment
                          </button>
                          <button
                            type="button"
                            className="btn btn-brand btn-sm"
                            onClick={() =>
                              openModal('Issue certificate', () => (
                                <IssueCertificateModal item={e} />
                              ))
                            }
                          >
                            <Ic name="badge-check" />
                            Issue
                          </button>
                        </div>
                      ),
                    },
                  ]}
                />
                <Pagination
                  page={readyCurrentPage}
                  totalPages={readyTotalPages}
                  totalRows={readyTotalRows}
                  perPage={perPage}
                  onPageChange={setReadyPage}
                />
              </>
            )}
          </Card>
        </>
      )}

      {tab === 'verify' && (
        <Card title="Verify a certificate">
          <form
            className="vbox"
            onSubmit={(e) => {
              e.preventDefault();
              handleVerify();
            }}
          >
            <input
              className="inp"
              placeholder="e.g. TFN-CERT-2026-0001"
              value={verifyCode}
              onChange={(e) => {
                setVerifyCode(e.target.value);
                setVerifyResult(null);
                setVerifyNotFound(false);
                setVerifyError('');
              }}
              aria-label="Certificate number"
            />
            <button
              type="submit"
              className="btn btn-brand"
              disabled={verifying || !verifyCode.trim()}
            >
              {verifying ? 'Verifying…' : 'Verify'}
            </button>
          </form>

          {verifyResult && (
            <div className={`callout ${certIsRevoked(verifyResult) ? 'bad' : 'ok'}`}>
              <Ic name={certIsRevoked(verifyResult) ? 'circle-alert' : 'circle-check'} />
              <span>
                <b>{certNumber(verifyResult)}</b> was issued to{' '}
                <b>{certHolderName(verifyResult)}</b> for {certProgrammeName(verifyResult)}
                {verifyResult.level ? ` (${verifyResult.level})` : ''}
                {verifyResult.issued_at ? ` on ${fDY(safeDate(verifyResult.issued_at))}` : ''}.
                Status: <b>{certStatusLabel(verifyResult)}</b>.
                {certIsRevoked(verifyResult) &&
                (verifyResult.revocation_reason || verifyResult.revoke_reason || verifyResult.reason)
                  ? ` Reason: ${
                      verifyResult.revocation_reason ||
                      verifyResult.revoke_reason ||
                      verifyResult.reason
                    }`
                  : ''}
              </span>
            </div>
          )}

          {verifyNotFound && (
            <div className="callout warn">
              <Ic name="triangle-alert" />
              <span>No certificate matches that number.</span>
            </div>
          )}

          {verifyError && (
            <div className="callout bad">
              <Ic name="circle-alert" />
              <span>{verifyError}</span>
            </div>
          )}

          <p className="muted small" style={{ marginTop: 14 }}>
            This uses the live public certificate verification endpoint.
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
              disabled={rulesQ.isLoading || updateRulesMut.isPending}
              onClick={handleSaveRules}
            >
              {updateRulesMut.isPending ? 'Saving…' : 'Save rules'}
            </button>
          }
        >
          {rulesQ.isLoading ? (
            <Loader label="Loading eligibility rules…" />
          ) : rulesQ.isError ? (
            <div className="callout bad">
              <Ic name="circle-alert" />
              <span>{(rulesQ.error as Error)?.message || 'Unable to load eligibility rules.'}</span>
              <button
                type="button"
                className="btn btn-line btn-sm"
                style={{ marginLeft: 'auto' }}
                onClick={() => rulesQ.refetch()}
              >
                Retry
              </button>
            </div>
          ) : (
            <>
              <p className="muted" style={{ marginBottom: 14 }}>
                A certificate can be issued when every rule below is met. Facilitators see each
                student's status against these rules.
              </p>

              {ruleFormErr && (
                <div className="callout bad" style={{ marginBottom: 12 }}>
                  <Ic name="circle-alert" />
                  <span>{ruleFormErr}</span>
                </div>
              )}

              <div className="fgrid">
                <div className="fld">
                  <label htmlFor="r-completion">Minimum completion (%)</label>
                  <input
                    id="r-completion"
                    type="number"
                    min={0}
                    max={100}
                    className="inp"
                    value={comp}
                    onChange={(e) => setComp(e.target.value)}
                  />
                  {ruleErrs.min_completion && (
                    <span className="emsg">{ruleErrs.min_completion}</span>
                  )}
                </div>
                <div className="fld">
                  <label htmlFor="r-attendance">Minimum attendance (%)</label>
                  <input
                    id="r-attendance"
                    type="number"
                    min={0}
                    max={100}
                    className="inp"
                    value={att}
                    onChange={(e) => setAtt(e.target.value)}
                  />
                  {ruleErrs.min_attendance && (
                    <span className="emsg">{ruleErrs.min_attendance}</span>
                  )}
                </div>
                <div className="fld">
                  <label htmlFor="r-pass">Minimum average grade (%)</label>
                  <input
                    id="r-pass"
                    type="number"
                    min={0}
                    max={100}
                    className="inp"
                    value={pass}
                    onChange={(e) => setPass(e.target.value)}
                  />
                  {ruleErrs.min_grade && <span className="emsg">{ruleErrs.min_grade}</span>}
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
            </>
          )}
        </Card>
      )}
    </>
  );
}
