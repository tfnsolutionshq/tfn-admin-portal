import { useState } from 'react';
import { useOverlay } from '@/app/providers/OverlayContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import { SCHOLS } from '@/data/constants';
import { getStudent, pendingPay, progTitle, revenue } from '@/data/selectors';
import { Ic } from '@/shared/components/Icon';
import { HorizontalBars } from '@/shared/components/ui/Charts';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { DataTable, Pagination, SearchBox } from '@/shared/components/ui/DataTable';
import { KpiCard } from '@/shared/components/ui/KpiCard';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ChipsBar, TabsBar } from '@/shared/components/ui/TabsBar';
import { exportPaymentsCsv } from '@/shared/utils/csv';
import { downloadReceiptHtml } from '@/shared/utils/documents';
import { fD, fDY, ngn } from '@/shared/utils/format';

function ConfirmTransferModal({ payId }: { payId: string }) {
  const { db, updateDb, logAct } = usePlatformData();
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const p = db.payments.find((x) => x.id === payId);
  const s = p ? getStudent(db, p.sid) : undefined;
  if (!p || !s) return null;

  return (
    <>
      <dl className="kvl">
        <div>
          <dt>Student</dt>
          <dd>{s.name}</dd>
        </div>
        <div>
          <dt>Programme</dt>
          <dd>{progTitle(db, p.prog)}</dd>
        </div>
        <div>
          <dt>Amount</dt>
          <dd>{ngn(p.amount)}</dd>
        </div>
        <div>
          <dt>Reference</dt>
          <dd>{p.ref}</dd>
        </div>
        <div>
          <dt>Submitted</dt>
          <dd>{fDY(p.at)}</dd>
        </div>
      </dl>
      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          onClick={() => {
            updateDb((draft) => {
              const target = draft.payments.find((x) => x.id === payId);
              if (target) target.status = 'Failed';
            });
            closeOverlays();
            toast('Marked as not received');
          }}
        >
          Not received
        </button>
        <button
          type="button"
          className="btn btn-brand"
          onClick={() => {
            updateDb((draft) => {
              const target = draft.payments.find((x) => x.id === payId);
              if (target) target.status = 'Confirmed';
              const e = draft.enrols.find((x) => x.sid === p.sid && x.prog === p.prog);
              if (e) {
                e.paid = true;
                if (e.status === 'Awaiting payment') e.status = 'Paid';
              }
            });
            logAct('Bayo Alabi', `confirmed transfer ${p.id} (${ngn(p.amount)})`, 'banknote', 'payment');
            closeOverlays();
            toast('Payment confirmed and student moved to allocation queue');
          }}
        >
          Confirm transfer
        </button>
      </div>
    </>
  );
}

function NewCodeModal() {
  const { updateDb, logAct } = usePlatformData();
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const [type, setType] = useState<'campaign' | 'scholarship'>('campaign');
  const [code, setCode] = useState('');
  const [pct, setPct] = useState('15');
  const [schol, setSchol] = useState(SCHOLS[0].id);
  const [owner, setOwner] = useState('');
  const [limit, setLimit] = useState('');
  const [err, setErr] = useState('');

  const handleSave = () => {
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) {
      setErr('Enter a code');
      return;
    }
    const pctNum = Number(pct) || 10;
    const sc = type === 'scholarship' ? SCHOLS.find((s) => s.id === schol) : null;
    updateDb((draft) => {
      draft.discounts.unshift({
        code: cleanCode,
        label: sc ? `${pctNum}% ${sc.n}` : `${pctNum}% off`,
        pct: pctNum,
        flat: 0,
        uses: 0,
        limit: limit ? Number(limit) : null,
        expires: null,
        status: 'Active',
        type,
        scholarship: sc ? sc.id : null,
        owner: owner.trim() || null,
      });
    });
    logAct('Bayo Alabi', `created ${type} code ${cleanCode}`, 'tag', 'payment');
    closeOverlays();
    toast(`Code ${cleanCode} created`);
  };

  return (
    <>
      <div className="fld">
        <label>Code type</label>
        <CustomDropdown
          value={type}
          options={[
            { v: 'campaign', l: 'Campaign promo (anyone can use)' },
            { v: 'scholarship', l: 'Scholarship code (tied to a scholarship)' },
          ]}
          onChange={(v) => setType(v as 'campaign' | 'scholarship')}
        />
      </div>
      <div className="fgrid">
        <div className="fld">
          <label>Code</label>
          <input
            className="inp"
            placeholder={type === 'scholarship' ? 'e.g. SCH-WOMEN-4X9' : 'e.g. NEWYEAR15'}
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          {err && <span className="emsg">{err}</span>}
        </div>
        <div className="fld">
          <label>Percent off</label>
          <input
            type="number"
            className="inp"
            value={pct}
            onChange={(e) => setPct(e.target.value)}
          />
        </div>
      </div>
      {type === 'scholarship' ? (
        <div className="fgrid" style={{ marginTop: 12 }}>
          <div className="fld">
            <label>Scholarship scheme</label>
            <CustomDropdown
              value={schol}
              options={SCHOLS.map((s) => ({ v: s.id, l: s.n, r: `${s.pct}%` }))}
              onChange={setSchol}
            />
          </div>
          <div className="fld">
            <label>Recipient email (optional)</label>
            <input
              className="inp"
              placeholder="applicant@mail.com"
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
            />
          </div>
        </div>
      ) : (
        <div className="fld" style={{ marginTop: 12 }}>
          <label>Max uses (optional)</label>
          <input
            type="number"
            className="inp"
            placeholder="Unlimited"
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
          />
        </div>
      )}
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

  const q = query.trim().toLowerCase();
  const filteredPays = db.payments
    .filter((p) => filter === 'all' || p.status === filter)
    .filter((p) => {
      const sName = getStudent(db, p.sid)?.name || '';
      return !q || `${p.id} ${p.ref} ${sName}`.toLowerCase().includes(q);
    });

  const perPage = 12;
  const totalPages = Math.max(1, Math.ceil(filteredPays.length / perPage));
  const safePage = Math.min(page, totalPages);
  const pagePays = filteredPays.slice((safePage - 1) * perPage, safePage * perPage);

  const discTotal = db.payments
    .filter((p) => p.status === 'Confirmed')
    .reduce((a, p) => a + p.discount, 0);
  const hubRev = db.bookings
    .filter((b) => ['Paid', 'Checked in', 'Completed'].includes(b.status))
    .reduce((a, b) => a + b.amount, 0);

  return (
    <>
      <PageHeader
        title="Finance"
        sub="Payments, bank transfers to confirm, discount codes and scholarship funding."
        actions={
          <button
            type="button"
            className="btn btn-line btn-sm"
            onClick={() => {
              exportPaymentsCsv(db);
              toast('Payments CSV downloaded');
            }}
          >
            <Ic name="download" />
            Export CSV
          </button>
        }
      />

      <div className="kpis">
        <KpiCard label="Course revenue" value={ngn(revenue(db))} icon="wallet" />
        <KpiCard
          label="Hub revenue"
          value={ngn(hubRev)}
          icon="door-closed"
          tone="accent"
        />
        <KpiCard label="Discounts given" value={ngn(discTotal)} icon="tag" />
        <KpiCard
          label="To confirm"
          value={pendingPay(db).length}
          icon="banknote"
          tone="accent"
        />
      </div>

      <TabsBar
        tabs={[
          { id: 'payments', label: 'Payments', count: db.payments.length },
          { id: 'codes', label: 'Discount and scholarship codes', count: db.discounts.length },
          { id: 'funding', label: 'Funding summary' },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === 'payments' && (
        <>
          <ChipsBar
            chips={[
              { id: 'all', label: 'All' },
              { id: 'Confirmed', label: 'Confirmed' },
              { id: 'Awaiting confirmation', label: 'Awaiting confirmation' },
              { id: 'Failed', label: 'Failed' },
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
              placeholder="Search student or reference"
            />
          </div>
          <Card>
            <DataTable
              rows={pagePays}
              rowKey={(p) => p.id}
              cols={[
                {
                  header: 'Student',
                  render: (p) => (
                    <>
                      <b>{getStudent(db, p.sid)?.name || p.sid}</b>
                      <small className="sub">{progTitle(db, p.prog)}</small>
                    </>
                  ),
                },
                {
                  header: 'Amount',
                  render: (p) => (
                    <>
                      <b>{ngn(p.amount)}</b>
                      {p.discount > 0 && (
                        <small className="sub">
                          −{ngn(p.discount)} ({p.code})
                        </small>
                      )}
                    </>
                  ),
                },
                { header: 'Method', render: (p) => p.method },
                { header: 'Reference', render: (p) => p.ref },
                { header: 'Status', render: (p) => <Pill status={p.status} /> },
                { header: 'Date', render: (p) => fD(p.at) },
                {
                  header: '',
                  className: 'ra',
                  render: (p) =>
                    p.status === 'Awaiting confirmation' ? (
                      <button
                        type="button"
                        className="btn btn-brand btn-sm"
                        onClick={() =>
                          openModal('Confirm bank transfer', () => (
                            <ConfirmTransferModal payId={p.id} />
                          ))
                        }
                      >
                        Review
                      </button>
                    ) : p.status === 'Confirmed' ? (
                      <button
                        type="button"
                        className="btn btn-line btn-sm"
                        onClick={() => {
                          downloadReceiptHtml(
                            p,
                            getStudent(db, p.sid),
                            db.progs.find((x) => x.id === p.prog)
                          );
                          toast('Receipt downloaded');
                        }}
                      >
                        Receipt
                      </button>
                    ) : null,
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
        <Card
          title="Discount and scholarship codes"
          right={
            <button
              type="button"
              className="btn btn-brand btn-sm"
              onClick={() => openModal('New discount or scholarship code', () => <NewCodeModal />)}
            >
              <Ic name="plus" />
              New code
            </button>
          }
        >
          <DataTable
            rows={db.discounts}
            rowKey={(d) => d.code}
            cols={[
              {
                header: 'Code',
                render: (d) => (
                  <>
                    <b>{d.code}</b>
                    <small className="sub">{d.label}</small>
                  </>
                ),
              },
              {
                header: 'Kind',
                render: (d) =>
                  d.type === 'scholarship' ? (
                    <span className="pl info">Scholarship</span>
                  ) : (
                    <span className="pl mute">Campaign</span>
                  ),
              },
              {
                header: 'Discount',
                render: (d) => (d.pct ? `${d.pct}%` : ngn(d.flat)),
              },
              {
                header: 'Uses',
                render: (d) => `${d.uses}${d.limit ? ` / ${d.limit}` : ''}`,
              },
              { header: 'Status', render: (d) => <Pill status={d.status} /> },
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
                      toast(`${d.code} ${d.status === 'Active' ? 'disabled' : 'enabled'}`);
                    }}
                  >
                    {d.status === 'Active' ? 'Disable' : 'Enable'}
                  </button>
                ),
              },
            ]}
          />
        </Card>
      )}

      {tab === 'funding' && (
        <Card title="How students are funded">
          <HorizontalBars
            data={[
              { l: 'Full fee paid', v: db.payments.filter((p) => !p.discount).length },
              { l: 'Discount code', v: db.payments.filter((p) => p.discount > 0).length },
              {
                l: 'Scholarship',
                v: db.awards.filter((a) => a.status === 'Awarded').length,
              },
            ]}
          />
        </Card>
      )}
    </>
  );
}

