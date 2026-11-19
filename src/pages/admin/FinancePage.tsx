import { useState } from 'react';
import { useOverlay } from '@/app/providers/OverlayContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import { COURSE_FEE, SCHOLS } from '@/data/constants';
import { getCohort, getProg, getStudent, pendingPay, progTitle, revenue, seatsLeft } from '@/data/selectors';
import { Ic } from '@/shared/components/Icon';
import { Av } from '@/shared/components/ui/Avatar';
import { HorizontalBars } from '@/shared/components/ui/Charts';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { DataTable, Pagination, SearchBox } from '@/shared/components/ui/DataTable';
import { KpiCard } from '@/shared/components/ui/KpiCard';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ChipsBar, TabsBar } from '@/shared/components/ui/TabsBar';
import { exportPaymentsCsv } from '@/shared/utils/csv';
import { downloadReceiptHtml } from '@/shared/utils/documents';
import { fD, fDT, ngn } from '@/shared/utils/format';

function ConfirmTransferModal({ payId }: { payId: string }) {
  const { db, updateDb, logAct } = usePlatformData();
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const p = db.payments.find((x) => x.id === payId);
  const s = p ? getStudent(db, p.sid) : undefined;
  if (!p || !s) return null;

  const handleConfirm = () => {
    let placedCohortName = '';
    updateDb((draft) => {
      const target = draft.payments.find((x) => x.id === payId);
      if (target) target.status = 'Confirmed';
      const e = draft.enrols.find((x) => x.sid === p.sid && x.status === 'Awaiting payment');
      if (e) {
        e.status = 'Paid';
        e.paid = true;
        e.hold = undefined;
        const pc = e.preferredCohort ? getCohort(draft, e.preferredCohort) : undefined;
        if (pc && seatsLeft(draft, pc) > 0) {
          e.cohort = pc.id;
          e.status = 'Active';
          placedCohortName = pc.name;
        }
      }
    });
    logAct('Bayo Alabi', `confirmed payment ${p.id} (${ngn(p.amount)})`, 'banknote', 'payment');
    closeOverlays();
    toast(
      placedCohortName
        ? `Payment confirmed. ${s.name} is placed in ${placedCohortName}.`
        : `Payment confirmed. ${s.name} moves to the allocation queue.`
    );
  };

  return (
    <>
      <div className="pc big">
        <Av name={s.name} size={44} />
        <span>
          <b>{s.name}</b>
          <small>{progTitle(db, p.prog)}</small>
        </span>
      </div>
      <dl className="kvl">
        <div>
          <dt>Expected amount</dt>
          <dd>{ngn(p.amount)}</dd>
        </div>
        {p.discount > 0 && (
          <div>
            <dt>Discount</dt>
            <dd>
              {p.code} −{ngn(p.discount)}
            </dd>
          </div>
        )}
        <div>
          <dt>Narration reference</dt>
          <dd>{p.ref}</dd>
        </div>
        <div>
          <dt>Claimed</dt>
          <dd>{fDT(p.at)}</dd>
        </div>
      </dl>
      <div className="callout">
        <Ic name="info" />
        <span>
          Check your bank statement for {ngn(p.amount)} with narration <b>{p.ref}</b> before
          confirming.
        </span>
      </div>
      <div className="mf">
        <button type="button" className="btn btn-line" onClick={closeOverlays}>
          Cancel
        </button>
        <button type="button" className="btn btn-brand" onClick={handleConfirm}>
          Amount and reference match
        </button>
      </div>
    </>
  );
}

function NewCodeModal() {
  const { updateDb, logAct } = usePlatformData();
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const [purpose, setPurpose] = useState<'campaign' | 'scholarship'>('campaign');
  const [scheme, setScheme] = useState(SCHOLS[0].id);
  const [owner, setOwner] = useState('');
  const [code, setCode] = useState('');
  const [type, setType] = useState<'pct' | 'flat'>('pct');
  const [val, setVal] = useState('');
  const [limit, setLimit] = useState('');
  const [exp, setExp] = useState('');
  const [errs, setErrs] = useState<Record<string, string>>({});

  const handleSave = () => {
    const cleanCode = code.trim().toUpperCase();
    const nextErrs: Record<string, string> = {};
    if (!cleanCode) nextErrs.code = 'Enter a code';
    if (purpose === 'scholarship') {
      if (!owner.trim()) nextErrs.owner = "Enter the applicant's email";
    } else if (!val.trim() || Number(val) <= 0) {
      nextErrs.val = 'Enter a value';
    }
    setErrs(nextErrs);
    if (Object.keys(nextErrs).length) return;

    if (purpose === 'scholarship') {
      const sch = SCHOLS.find((x) => x.id === scheme)!;
      const defaultExp = new Date();
      defaultExp.setDate(defaultExp.getDate() + 30);
      updateDb((draft) => {
        draft.discounts.push({
          code: cleanCode,
          label: `${sch.pct}% off your course fee (scholarship)`,
          pct: sch.pct,
          flat: 0,
          uses: 0,
          limit: 1,
          expires: exp ? new Date(exp) : defaultExp,
          status: 'Active',
          type: 'scholarship',
          scholarship: sch.id,
          owner: owner.trim(),
        });
      });
      logAct('Bayo Alabi', `issued a one-off scholarship code ${cleanCode} for ${owner.trim()}`, 'award', 'payment');
      closeOverlays();
      toast('Scholarship code created');
      return;
    }

    const isPct = type === 'pct';
    const numVal = Number(val);
    updateDb((draft) => {
      draft.discounts.push({
        code: cleanCode,
        label: isPct ? `${numVal}% off your course fee` : `${ngn(numVal)} off your course fee`,
        pct: isPct ? numVal : 0,
        flat: isPct ? 0 : numVal,
        uses: 0,
        limit: limit ? Number(limit) : null,
        expires: exp ? new Date(exp) : null,
        status: 'Active',
        type: 'campaign',
        scholarship: null,
        owner: null,
      });
    });
    logAct('Bayo Alabi', `created campaign code ${cleanCode}`, 'percent', 'payment');
    closeOverlays();
    toast('Code created');
  };

  return (
    <>
      <div className="fld">
        <label>Purpose</label>
        <CustomDropdown
          value={purpose}
          options={[
            { v: 'campaign', l: 'General campaign code' },
            { v: 'scholarship', l: 'Tied to a scholarship' },
          ]}
          onChange={(v) => setPurpose(v as 'campaign' | 'scholarship')}
        />
      </div>

      {purpose === 'scholarship' && (
        <>
          <div className="callout">
            <Ic name="info" />
            <span>
              Scholarship codes are normally created automatically when you award an applicant in
              Admissions &gt; Scholarships. Use this only to issue a one-off replacement code.
            </span>
          </div>
          <div className="fld">
            <label>Scholarship</label>
            <CustomDropdown
              value={scheme}
              options={SCHOLS.map((sc) => ({ v: sc.id, l: `${sc.n} (${sc.pct}%)` }))}
              onChange={setScheme}
            />
          </div>
          <div className="fld">
            <label>Applicant's email (this code only works for them)</label>
            <input
              className="inp"
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
            />
            {errs.owner && <span className="emsg">{errs.owner}</span>}
          </div>
        </>
      )}

      <div className="fgrid">
        <div className="fld">
          <label>Code</label>
          <input
            className="inp"
            placeholder="e.g. ALUMNI20"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          {errs.code && <span className="emsg">{errs.code}</span>}
        </div>
        {purpose === 'campaign' && (
          <>
            <div className="fld">
              <label>Type</label>
              <CustomDropdown
                value={type}
                options={[
                  { v: 'pct', l: 'Percentage off' },
                  { v: 'flat', l: 'Fixed amount off' },
                ]}
                onChange={(v) => setType(v as 'pct' | 'flat')}
              />
            </div>
            <div className="fld">
              <label>{type === 'pct' ? 'Percent' : 'Amount (NGN)'}</label>
              <input
                type="number"
                className="inp"
                value={val}
                onChange={(e) => setVal(e.target.value)}
              />
              {errs.val && <span className="emsg">{errs.val}</span>}
            </div>
            <div className="fld">
              <label>Usage limit (optional)</label>
              <input
                type="number"
                className="inp"
                value={limit}
                onChange={(e) => setLimit(e.target.value)}
              />
            </div>
          </>
        )}
        <div className="fld">
          <label>Expiry date (optional)</label>
          <input
            type="date"
            className="inp"
            value={exp}
            onChange={(e) => setExp(e.target.value)}
          />
        </div>
      </div>

      <div className="mf">
        <button type="button" className="btn btn-line" onClick={closeOverlays}>
          Cancel
        </button>
        <button type="button" className="btn btn-brand" onClick={handleSave}>
          Create code
        </button>
      </div>
    </>
  );
}

export function FinancePage() {
  const { db, updateDb } = usePlatformData();
  const { openModal } = useOverlay();
  const { toast } = useToast();

  const [tab, setTab] = useState('payments');
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const pend = pendingPay(db);
  const q = query.trim().toLowerCase();
  const filteredPays = db.payments
    .filter((p) => filter === 'all' || p.status === filter)
    .filter((p) => {
      const sName = getStudent(db, p.sid)?.name || '';
      return !q || `${p.id} ${sName} ${p.ref}`.toLowerCase().includes(q);
    })
    .sort((a, b) => b.at.getTime() - a.at.getTime());

  const perPage = 10;
  const totalPages = Math.max(1, Math.ceil(filteredPays.length / perPage));
  const safePage = Math.min(page, totalPages);
  const pagePays = filteredPays.slice((safePage - 1) * perPage, safePage * perPage);

  const discTotal = db.payments.reduce((a, p) => a + p.discount, 0);
  const failedCount = db.payments.filter((p) => p.status === 'Failed').length;

  const fundingRows = SCHOLS.map((s) => {
    const n = db.awards.filter((a) => a.scheme === s.id && a.status === 'Awarded').length;
    const amt = Math.round((n * COURSE_FEE * s.pct) / 100);
    return {
      l: s.n.replace(' Scholarship', '').replace(' Award', ''),
      v: amt,
      t: ngn(amt),
    };
  });

  return (
    <>
      <PageHeader title="Finance" sub="Payments, discount codes and scholarship funding." />

      <div className="kpis">
        <KpiCard
          label="Collected"
          value={ngn(revenue(db))}
          sub="Confirmed payments"
          icon="wallet"
        />
        <KpiCard
          label="Awaiting confirmation"
          value={ngn(pend.reduce((a, p) => a + p.amount, 0))}
          sub={`${pend.length} bank transfers`}
          icon="banknote"
          tone="accent"
        />
        <KpiCard
          label="Discounts given"
          value={ngn(discTotal)}
          sub="Across all payments"
          icon="percent"
        />
        <KpiCard
          label="Failed"
          value={failedCount}
          sub="Online attempts"
          icon="triangle-alert"
          tone="accent"
        />
      </div>

      <TabsBar
        tabs={[
          { id: 'payments', label: 'Payments', count: db.payments.length },
          { id: 'codes', label: 'Discount codes', count: db.discounts.length },
          { id: 'funding', label: 'Scholarship funding' },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === 'payments' && (
        <>
          <ChipsBar
            chips={[
              { id: 'all', label: 'All', count: db.payments.length },
              ...(
                ['Confirmed', 'Awaiting confirmation', 'Failed'] as const
              ).map((k) => ({
                id: k,
                label: k,
                count: db.payments.filter((x) => x.status === k).length,
              })),
            ]}
            active={filter}
            onChange={(f) => {
              setFilter(f);
              setPage(1);
            }}
          />
          <div className="toolbar">
            <SearchBox
              value={query}
              onChange={(v) => {
                setQuery(v);
                setPage(1);
              }}
              placeholder="Search payments"
            />
            <button
              type="button"
              className="btn btn-line btn-sm"
              onClick={() => {
                exportPaymentsCsv(db);
                toast('Payments exported');
              }}
            >
              <Ic name="download" />
              Export CSV
            </button>
          </div>
          <Card>
            <DataTable
              rows={pagePays}
              rowKey={(p) => p.id}
              cols={[
                {
                  header: 'Payment',
                  className: 'nowrap',
                  render: (p) => (
                    <>
                      <b>{p.id}</b>
                      <small className="sub">{p.ref}</small>
                    </>
                  ),
                },
                {
                  header: 'Student',
                  className: 'nowrap',
                  render: (p) => getStudent(db, p.sid)?.name || p.sid,
                },
                { header: 'Programme', className: 'nowrap', render: (p) => progTitle(db, p.prog) },
                {
                  header: 'Amount',
                  className: 'nowrap',
                  render: (p) => (
                    <>
                      <b>{ngn(p.amount)}</b>
                      {p.discount > 0 && (
                        <small className="sub">
                          {p.code} −{ngn(p.discount)}
                        </small>
                      )}
                    </>
                  ),
                },
                { header: 'Method', className: 'nowrap', render: (p) => p.method },
                { header: 'Status', className: 'nowrap', render: (p) => <Pill status={p.status} /> },
                { header: 'Date', className: 'nowrap', render: (p) => fD(p.at) },
                {
                  header: '',
                  className: 'ra',
                  render: (p) => (
                    <div className="row" style={{ justifyContent: 'flex-end' }}>
                      {p.status === 'Awaiting confirmation' && (
                        <button
                          type="button"
                          className="btn btn-brand btn-sm"
                          onClick={() =>
                            openModal('Confirm bank transfer', () => (
                              <ConfirmTransferModal payId={p.id} />
                            ))
                          }
                        >
                          Confirm
                        </button>
                      )}
                      {p.status === 'Confirmed' && (
                        <button
                          type="button"
                          className="btn btn-line btn-sm"
                          onClick={() => {
                            downloadReceiptHtml(
                              p,
                              getStudent(db, p.sid),
                              getProg(db, p.prog)
                            );
                            toast('Receipt downloaded');
                          }}
                        >
                          <Ic name="download" />
                          Receipt
                        </button>
                      )}
                    </div>
                  ),
                },
              ]}
            />
            <Pagination
              page={safePage}
              totalPages={totalPages}
              totalRows={filteredPays.length}
              perPage={perPage}
              onPageChange={setPage}
            />
          </Card>
        </>
      )}

      {tab === 'codes' && (
        <>
          <div className="callout">
            <Ic name="info" />
            <span>
              Campaign codes are shared and reusable. Scholarship codes are generated automatically
              when a partial scholarship is awarded (Admissions &gt; Scholarships) — one code, one
              applicant, single use.
            </span>
          </div>
          <div className="toolbar">
            <span className="muted">Codes are validated when a student pays.</span>
            <button
              type="button"
              className="btn btn-brand btn-sm"
              onClick={() => openModal('New discount code', () => <NewCodeModal />)}
            >
              <Ic name="plus" />
              New campaign code
            </button>
          </div>
          <Card>
            <DataTable
              rows={db.discounts}
              rowKey={(d) => d.code}
              cols={[
                { header: 'Code', className: 'nowrap', render: (d) => <b>{d.code}</b> },
                {
                  header: 'Purpose',
                  className: 'nowrap',
                  render: (d) =>
                    d.type === 'scholarship' ? (
                      <>
                        <span className="pl info">
                          <Ic name="award" />
                          {SCHOLS.find((s) => s.id === d.scholarship)?.n || 'Scholarship'}
                        </span>
                        {d.owner && <small className="sub">{d.owner}</small>}
                      </>
                    ) : (
                      <span className="pl mute">Campaign</span>
                    ),
                },
                { header: 'Offer', className: 'col-offer', render: (d) => d.label },
                {
                  header: 'Used',
                  className: 'nowrap',
                  render: (d) => (d.limit ? `${d.uses} of ${d.limit}` : d.uses),
                },
                {
                  header: 'Expires',
                  className: 'nowrap',
                  render: (d) => (d.expires ? fD(d.expires) : 'Never'),
                },
                { header: 'Status', className: 'nowrap', render: (d) => <Pill status={d.status} /> },
                {
                  header: '',
                  className: 'ra',
                  render: (d) => (
                    <button
                      type="button"
                      className="btn btn-line btn-sm"
                      onClick={() => {
                        updateDb((draft) => {
                          const target = draft.discounts.find((x) => x.code === d.code);
                          if (target) {
                            target.status = target.status === 'Active' ? 'Disabled' : 'Active';
                          }
                        });
                      }}
                    >
                      {d.status === 'Active' ? 'Disable' : 'Enable'}
                    </button>
                  ),
                },
              ]}
            />
          </Card>
        </>
      )}

      {tab === 'funding' && (
        <div className="cols c2">
          <Card title="Awarded value by scholarship">
            <HorizontalBars data={fundingRows} />
          </Card>
          <Card title="How funding works">
            <p style={{ marginBottom: 12 }}>
              Scholarships and discount codes sit on the order as funding lines, so every naira is
              traceable.
            </p>
            <ul className="plain">
              <li>
                Standard fee: <b>{ngn(COURSE_FEE)}</b>
              </li>
              <li>
                Awards granted:{' '}
                <b>{db.awards.filter((a) => a.status === 'Awarded').length}</b>
              </li>
              <li>
                Pending decisions:{' '}
                <b>
                  {db.awards.filter((a) => ['Test passed', 'Awaiting test'].includes(a.status)).length}
                </b>
              </li>
            </ul>
          </Card>
        </div>
      )}
    </>
  );
}
