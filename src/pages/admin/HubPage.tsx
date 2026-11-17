import { useState } from 'react';
import { useOverlay } from '@/app/providers/OverlayContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import { occToday, spaceNow } from '@/data/selectors';
import type { HubBooking } from '@/data/types';
import { Ic } from '@/shared/components/Icon';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { DataTable } from '@/shared/components/ui/DataTable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { KpiCard } from '@/shared/components/ui/KpiCard';
import { Bar, Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ChipsBar, TabsBar } from '@/shared/components/ui/TabsBar';
import { fD, fT, ngn, sameDay, ymd } from '@/shared/utils/format';

function NewBookingModal() {
  const { db, updateDb, logAct } = usePlatformData();
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const [space, setSpace] = useState(db.spaces[0].id);
  const [plan, setPlan] = useState('Hourly');
  const [client, setClient] = useState('');
  const [email, setEmail] = useState('');
  const [date, setDate] = useState(ymd(new Date()));
  const [guests, setGuests] = useState('4');
  const [h1, setH1] = useState('10');
  const [h2, setH2] = useState('13');
  const [errs, setErrs] = useState<Record<string, string>>({});

  const spaceObj = db.spaces.find((s) => s.id === space) || db.spaces[0];

  const handleSave = () => {
    const nextErrs: Record<string, string> = {};
    if (!client.trim()) nextErrs.client = 'Enter a name';
    const g = Number(guests) || 1;
    if (g > spaceObj.maxGuests) {
      nextErrs.guests = `${spaceObj.name} allows up to ${spaceObj.maxGuests} guests`;
    }
    const startH = Number(h1) || 10;
    const endH = Number(h2) || 13;
    if (endH <= startH) {
      nextErrs.h2 = 'End hour must be after start hour';
    }

    const baseDate = date ? new Date(`${date}T00:00:00`) : new Date();
    const start = new Date(baseDate);
    start.setHours(startH, 0, 0, 0);
    const end = new Date(baseDate);
    end.setHours(endH, 0, 0, 0);

    const clash = db.bookings.find(
      (b) =>
        b.space === space &&
        b.status !== 'Cancelled' &&
        b.start < end &&
        b.end > start
    );
    if (clash && space !== 'flexi') {
      nextErrs.date = `${spaceObj.name} is already booked at that time (${clash.client})`;
    }

    setErrs(nextErrs);
    if (Object.keys(nextErrs).length) return;

    const rate =
      plan === 'Hourly'
        ? (spaceObj.rates.h || 5000) * (endH - startH)
        : spaceObj.rates.d || 50000;

    updateDb((draft) => {
      draft.bookings.unshift({
        id: `BK-${2100 + draft.bookings.length}`,
        space,
        client: client.trim(),
        plan,
        start,
        end,
        guests: g,
        status: 'Confirmed',
        amount: rate,
        email: email.trim() || 'guest@mail.com',
        phone: '',
      });
    });
    logAct('Sule Garba', `booked ${spaceObj.name} for ${client.trim()}`, 'door-closed', 'hub');
    closeOverlays();
    toast('Booking created');
  };

  return (
    <>
      <div className="fgrid">
        <div className="fld">
          <label>Space</label>
          <CustomDropdown
            value={space}
            options={db.spaces.map((s) => ({ v: s.id, l: s.name }))}
            onChange={setSpace}
          />
        </div>
        <div className="fld">
          <label>Plan</label>
          <CustomDropdown
            value={plan}
            options={[
              { v: 'Hourly', l: 'Hourly' },
              { v: 'Daily', l: 'Daily' },
              { v: 'Monthly', l: 'Monthly' },
            ]}
            onChange={setPlan}
          />
        </div>
        <div className="fld">
          <label>Client or organisation</label>
          <input className="inp" value={client} onChange={(e) => setClient(e.target.value)} />
          {errs.client && <span className="emsg">{errs.client}</span>}
        </div>
        <div className="fld">
          <label>Email</label>
          <input
            type="email"
            className="inp"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="fld">
          <label>Date</label>
          <input
            type="date"
            className="inp"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
          {errs.date && <span className="emsg">{errs.date}</span>}
        </div>
        <div className="fld">
          <label>Guests</label>
          <input
            type="number"
            className="inp"
            value={guests}
            onChange={(e) => setGuests(e.target.value)}
          />
          {errs.guests && <span className="emsg">{errs.guests}</span>}
        </div>
        <div className="fld">
          <label>Start hour (24h)</label>
          <input
            type="number"
            className="inp"
            value={h1}
            onChange={(e) => setH1(e.target.value)}
          />
        </div>
        <div className="fld">
          <label>End hour (24h)</label>
          <input
            type="number"
            className="inp"
            value={h2}
            onChange={(e) => setH2(e.target.value)}
          />
          {errs.h2 && <span className="emsg">{errs.h2}</span>}
        </div>
      </div>
      <div className="mf">
        <button type="button" className="btn btn-line" onClick={closeOverlays}>
          Cancel
        </button>
        <button type="button" className="btn btn-brand" onClick={handleSave}>
          Create booking
        </button>
      </div>
    </>
  );
}

export function HubPage() {
  const { db, updateDb, logAct } = usePlatformData();
  const { openModal } = useOverlay();
  const { toast } = useToast();

  const [tab, setTab] = useState('overview');
  const [filter, setFilter] = useState('all');

  const now = new Date();
  const todayBks = db.bookings.filter(
    (b) => sameDay(b.start, now) && b.status !== 'Cancelled'
  );
  const checkedIn = db.bookings.filter((b) => b.status === 'Checked in').length;
  const requests = db.bookings.filter((b) => b.status === 'Requested').length;
  const hubRev = db.bookings
    .filter((b) => ['Paid', 'Checked in', 'Completed'].includes(b.status))
    .reduce((a, b) => a + b.amount, 0);

  const spaceName = (id: string) => db.spaces.find((s) => s.id === id)?.name || id;
  const filteredBks = db.bookings.filter((b) => filter === 'all' || b.status === filter);

  const setStatus = (bk: HubBooking, status: HubBooking['status'], msg: string) => {
    updateDb((draft) => {
      const target = draft.bookings.find((x) => x.id === bk.id);
      if (target) target.status = status;
    });
    logAct('Sule Garba', `${msg.toLowerCase()} (${bk.id})`, 'door-closed', 'hub');
    toast(msg);
  };

  return (
    <>
      <PageHeader
        title="TFN Hub"
        sub="Bookings, walk-ins, check-ins and space rates."
        actions={
          <button
            type="button"
            className="btn btn-brand btn-sm"
            onClick={() => openModal('New hub booking', () => <NewBookingModal />)}
          >
            <Ic name="plus" />
            New booking
          </button>
        }
      />

      <TabsBar
        tabs={[
          { id: 'overview', label: 'Today' },
          { id: 'bookings', label: 'Bookings', count: db.bookings.length },
          { id: 'spaces', label: 'Spaces and rates' },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === 'overview' && (
        <>
          <div className="kpis">
            <KpiCard label="Bookings today" value={todayBks.length} icon="door-closed" />
            <KpiCard label="Checked in now" value={checkedIn} icon="user-check" tone="accent" />
            <KpiCard label="Requests" value={requests} icon="inbox" />
            <KpiCard label="Hub revenue" value={ngn(hubRev)} icon="wallet" tone="accent" />
          </div>

          <div className="cols c2">
            <Card title="Vacant and reserved right now">
              <div className="hubnow">
                {db.spaces.map((sp) => {
                  const nowInfo = spaceNow(db, sp);
                  const pct = occToday(db, sp.id, sp.cap);
                  return (
                    <div key={sp.id}>
                      <b>{sp.name}</b>
                      <span className={`pl ${nowInfo.tone}`}>{nowInfo.label}</span>
                      <Bar pct={pct} />
                      <small>{pct}% booked today</small>
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card title="Today's schedule">
              {todayBks.length ? (
                <ul className="feed">
                  {todayBks.map((b) => (
                    <li key={b.id}>
                      <Ic name="door-closed" />
                      <span>
                        <b>{b.client}</b> · {spaceName(b.space)}
                        <small>
                          {fT(b.start)} to {fT(b.end)} · {b.guests} guests
                        </small>
                      </span>
                      <Pill status={b.status} />
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState title="No bookings today" icon="door-closed" />
              )}
            </Card>
          </div>
        </>
      )}

      {tab === 'bookings' && (
        <>
          <ChipsBar
            chips={[
              { id: 'all', label: 'All' },
              { id: 'Requested', label: 'Requested' },
              { id: 'Confirmed', label: 'Confirmed' },
              { id: 'Paid', label: 'Paid' },
              { id: 'Checked in', label: 'Checked in' },
              { id: 'Completed', label: 'Completed' },
              { id: 'Cancelled', label: 'Cancelled' },
            ]}
            active={filter}
            onChange={setFilter}
          />
          <Card>
            <DataTable
              rows={filteredBks}
              rowKey={(b) => b.id}
              cols={[
                {
                  header: 'Client',
                  render: (b) => (
                    <>
                      <b>{b.client}</b>
                      <small className="sub">
                        {b.id} · {b.guests} guests
                      </small>
                    </>
                  ),
                },
                { header: 'Space', render: (b) => spaceName(b.space) },
                { header: 'Plan', render: (b) => b.plan },
                {
                  header: 'When',
                  render: (b) => `${fD(b.start)}, ${fT(b.start)}`,
                },
                { header: 'Amount', render: (b) => ngn(b.amount) },
                { header: 'Status', render: (b) => <Pill status={b.status} /> },
                {
                  header: '',
                  className: 'ra',
                  render: (b) => (
                    <div className="row" style={{ justifyContent: 'flex-end' }}>
                      {b.status === 'Requested' && (
                        <>
                          <button
                            type="button"
                            className="btn btn-brand btn-sm"
                            onClick={() => setStatus(b, 'Confirmed', 'Booking confirmed')}
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            className="btn btn-line btn-sm"
                            onClick={() => setStatus(b, 'Cancelled', 'Booking declined')}
                          >
                            Decline
                          </button>
                        </>
                      )}
                      {['Confirmed', 'Paid'].includes(b.status) && (
                        <button
                          type="button"
                          className="btn btn-brand btn-sm"
                          onClick={() => setStatus(b, 'Checked in', 'Guest checked in')}
                        >
                          Check in
                        </button>
                      )}
                      {b.status === 'Checked in' && (
                        <button
                          type="button"
                          className="btn btn-line btn-sm"
                          onClick={() => setStatus(b, 'Completed', 'Guest checked out')}
                        >
                          Check out
                        </button>
                      )}
                    </div>
                  ),
                },
              ]}
            />
          </Card>
        </>
      )}

      {tab === 'spaces' && (
        <div className="grid3">
          {db.spaces.map((sp) => (
            <Card
              key={sp.id}
              title={sp.name}
              right={<Pill status={sp.status} />}
            >
              <p className="muted small" style={{ marginBottom: 12 }}>
                Up to {sp.cap} seats · max {sp.maxGuests} guests per booking
              </p>
              <div className="fgrid one">
                {Object.entries(sp.rates).map(([k, val]) => (
                  <div key={k} className="fld">
                    <label>
                      {k === 'h'
                        ? 'Hourly'
                        : k === 'd'
                        ? 'Daily'
                        : k === 'm'
                        ? 'Monthly'
                        : 'Annual'}{' '}
                      rate (NGN)
                    </label>
                    <input
                      type="number"
                      className="inp sm"
                      value={val}
                      onChange={(e) => {
                        const num = Number(e.target.value) || 0;
                        updateDb((draft) => {
                          const target = draft.spaces.find((x) => x.id === sp.id);
                          if (target) target.rates[k] = num;
                        });
                      }}
                    />
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}

