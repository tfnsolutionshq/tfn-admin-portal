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

  const [space, setSpace] = useState(db.spaces[0]?.id || '');
  const [client, setClient] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [plan, setPlan] = useState('Hourly');
  const [date, setDate] = useState(ymd(new Date()));
  const [fromHour, setFromHour] = useState('9');
  const [toHour, setToHour] = useState('11');
  const [guests, setGuests] = useState('1');
  const [errs, setErrs] = useState<Record<string, string>>({});

  const sp = db.spaces.find((s) => s.id === space);
  const gNum = sp?.id === 'flexi' ? Number(guests) || 1 : 1;
  const estAmount = sp
    ? plan === 'Daily'
      ? (sp.rates.d || 0) * gNum
      : (sp.rates.h || (sp.rates.d || 0) / 8) *
        Math.max(1, (Number(toHour) || 0) - (Number(fromHour) || 0)) *
        gNum
    : 0;

  const handleSave = () => {
    const nextErrs: Record<string, string> = {};
    if (!space) nextErrs.space = 'Choose a space';
    if (!client.trim()) nextErrs.client = 'Enter a client name';
    if (!email.trim()) nextErrs.email = 'Enter an email';
    if (!phone.trim()) nextErrs.phone = 'Enter a phone number';
    if (!date) nextErrs.date = 'Choose a date';

    if (sp) {
      const h1 = Number(fromHour);
      const h2 = plan === 'Daily' ? 18 : Number(toHour);
      const g = Number(guests) || 1;
      if (h2 <= h1 || h1 < 8 || h2 > 18) {
        nextErrs.toHour = 'Hours must be between 08:00 and 18:00 and end after the start';
      }
      if (g > sp.maxGuests) {
        nextErrs.guests = `${sp.name} allows at most ${sp.maxGuests} guests per booking`;
      }
      if (!Object.keys(nextErrs).length) {
        const d = new Date(`${date}T00:00:00`);
        const st = new Date(d);
        st.setHours(plan === 'Daily' ? 9 : h1, 0, 0, 0);
        const en = new Date(d);
        en.setHours(h2, 0, 0, 0);
        const clash = db.bookings.filter(
          (b) =>
            b.space === sp.id &&
            !['Cancelled', 'Completed'].includes(b.status) &&
            b.start < en &&
            b.end > st
        );
        if (sp.id !== 'flexi' && clash.length) {
          nextErrs.space = 'That time is already booked';
        }
        if (sp.id === 'flexi' && clash.reduce((a, b) => a + b.guests, g) > sp.cap) {
          nextErrs.guests = 'Not enough vacant desks at that time';
        }
        if (!Object.keys(nextErrs).length) {
          updateDb((draft) => {
            draft.bookings.push({
              id: `BK-${2100 + draft.bookings.length}`,
              space: sp.id,
              client: client.trim(),
              email: email.trim(),
              phone: phone.trim(),
              plan,
              start: st,
              end: en,
              guests: g,
              status: 'Confirmed',
              amount: estAmount,
            });
          });
          logAct('Sule Garba', `created booking for ${client.trim()} in ${sp.name}`, 'door-closed', 'hub');
          closeOverlays();
          toast(
            `Booking created. Confirmation will be sent to ${email.trim()} and ${phone.trim()}.`
          );
          return;
        }
      }
    }
    setErrs(nextErrs);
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
          {errs.space && <span className="emsg">{errs.space}</span>}
        </div>
        <div className="fld">
          <label>Client name</label>
          <input className="inp" value={client} onChange={(e) => setClient(e.target.value)} />
          {errs.client && <span className="emsg">{errs.client}</span>}
        </div>
        <div className="fld">
          <label>Client email</label>
          <input
            type="email"
            className="inp"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {errs.email && <span className="emsg">{errs.email}</span>}
        </div>
        <div className="fld">
          <label>Client phone / WhatsApp</label>
          <input className="inp" value={phone} onChange={(e) => setPhone(e.target.value)} />
          {errs.phone && <span className="emsg">{errs.phone}</span>}
        </div>
        <div className="fld">
          <label>Plan</label>
          <CustomDropdown
            value={plan}
            options={['Hourly', 'Daily'].map((p) => ({ v: p, l: p }))}
            onChange={setPlan}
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
          <label>From (hour, 24h)</label>
          <input
            type="number"
            className="inp"
            value={fromHour}
            onChange={(e) => setFromHour(e.target.value)}
          />
        </div>
        <div className="fld">
          <label>To (hour, 24h)</label>
          <input
            type="number"
            className="inp"
            value={toHour}
            onChange={(e) => setToHour(e.target.value)}
          />
          {errs.toHour && <span className="emsg">{errs.toHour}</span>}
        </div>
        <div className="fld">
          <label>Guests{sp ? ` (max ${sp.maxGuests})` : ''}</label>
          <input
            type="number"
            className="inp"
            value={guests}
            onChange={(e) => setGuests(e.target.value)}
          />
          {errs.guests && <span className="emsg">{errs.guests}</span>}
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

const RATE_LABELS: Record<string, string> = {
  h: 'Per hour',
  d: 'Per day',
  m: 'Per month',
  y: 'Per year',
};

export function HubPage() {
  const { db, updateDb, logAct } = usePlatformData();
  const { openModal } = useOverlay();
  const { toast } = useToast();

  const [tab, setTab] = useState('overview');
  const [filter, setFilter] = useState('all');

  const now = new Date();
  const todayBks = db.bookings
    .filter((b) => sameDay(b.start, now))
    .sort((a, b) => a.start.getTime() - b.start.getTime());
  const reqCount = db.bookings.filter((b) => b.status === 'Requested').length;
  const flexiSpace = db.spaces.find((s) => s.id === 'flexi');
  const desksVacant = flexiSpace ? spaceNow(db, flexiSpace).label.split(' ')[0] : '0';
  const hubRev = db.bookings
    .filter((b) => ['Paid', 'Completed', 'Checked in', 'Confirmed'].includes(b.status))
    .reduce((a, b) => a + b.amount, 0);

  const spaceName = (id: string) => db.spaces.find((s) => s.id === id)?.name || id;
  const filteredBks = db.bookings
    .filter((b) => filter === 'all' || b.status === filter)
    .sort((a, b) => a.start.getTime() - b.start.getTime());

  const setStatus = (bk: HubBooking, status: HubBooking['status']) => {
    updateDb((draft) => {
      const target = draft.bookings.find((x) => x.id === bk.id);
      if (target) target.status = status;
    });
    logAct(
      'Sule Garba',
      `${status === 'Cancelled' ? 'declined' : status.toLowerCase()} hub booking ${bk.id}`,
      'door-closed',
      'hub'
    );
    toast(`Booking ${bk.id}: ${status}`);
  };

  return (
    <>
      <PageHeader
        title="TFN Hub"
        sub="Spaces, bookings and availability for the Awka co-working hub."
      />

      <TabsBar
        tabs={[
          { id: 'overview', label: 'Overview' },
          { id: 'bookings', label: 'Bookings', count: db.bookings.length },
          { id: 'spaces', label: 'Spaces and rates' },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === 'overview' && (
        <>
          <div className="kpis">
            <KpiCard
              label="Bookings today"
              value={todayBks.length}
              sub="Across all spaces"
              icon="calendar-days"
            />
            <KpiCard
              label="Requests to review"
              value={reqCount}
              sub="Waiting for you"
              icon="inbox"
              tone="accent"
            />
            <KpiCard
              label="Desks vacant now"
              value={desksVacant}
              sub="Flexi working desks"
              icon="laptop"
            />
            <KpiCard
              label="Hub revenue (7 days)"
              value={ngn(hubRev)}
              sub="Booked value"
              icon="wallet"
              tone="accent"
            />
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
                          {fT(b.start)} to {fT(b.end)} · {b.guests} guest
                          {b.guests > 1 ? 's' : ''} · {b.status}
                        </small>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState title="Nothing booked today" icon="calendar-days" />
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
              ...(
                [
                  'Requested',
                  'Confirmed',
                  'Paid',
                  'Checked in',
                  'Completed',
                  'Cancelled',
                ] as const
              ).map((k) => ({
                id: k,
                label: k,
                count: db.bookings.filter((b) => b.status === k).length,
              })),
            ]}
            active={filter}
            onChange={setFilter}
          />
          <div className="toolbar">
            <span />
            <button
              type="button"
              className="btn btn-brand btn-sm"
              onClick={() => openModal('New booking', () => <NewBookingModal />)}
            >
              <Ic name="plus" />
              New booking
            </button>
          </div>
          <Card>
            <DataTable
              rows={filteredBks}
              rowKey={(b) => b.id}
              cols={[
                {
                  header: 'Booking',
                  render: (b) => (
                    <>
                      <b>{b.id}</b>
                      <small className="sub">{b.client}</small>
                      <small className="sub">
                        {b.email}
                        {b.phone ? ` · ${b.phone}` : ''}
                      </small>
                    </>
                  ),
                },
                { header: 'Space', className: 'nowrap', render: (b) => spaceName(b.space) },
                {
                  header: 'When',
                  className: 'col-when',
                  render: (b) => (
                    <>
                      <div className="nowrap">{fD(b.start)}</div>
                      <small className="sub nowrap">
                        {fT(b.start)} to {fT(b.end)}
                      </small>
                    </>
                  ),
                },
                { header: 'Plan', className: 'nowrap', render: (b) => b.plan },
                { header: 'Guests', className: 'c nowrap', render: (b) => b.guests },
                { header: 'Amount', className: 'nowrap', render: (b) => ngn(b.amount) },
                { header: 'Status', className: 'nowrap', render: (b) => <Pill status={b.status} /> },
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
                            onClick={() => setStatus(b, 'Confirmed')}
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            className="btn btn-line btn-sm"
                            onClick={() => setStatus(b, 'Cancelled')}
                          >
                            Decline
                          </button>
                        </>
                      )}
                      {['Confirmed', 'Paid'].includes(b.status) && (
                        <button
                          type="button"
                          className="btn btn-line btn-sm"
                          onClick={() => setStatus(b, 'Checked in')}
                        >
                          Check in
                        </button>
                      )}
                      {b.status === 'Checked in' && (
                        <button
                          type="button"
                          className="btn btn-line btn-sm"
                          onClick={() => setStatus(b, 'Completed')}
                        >
                          Complete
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
            <Card key={sp.id} title={sp.name} right={<Pill status={sp.status} />}>
              <p className="muted" style={{ marginBottom: 12 }}>
                Up to {sp.cap} {sp.id === 'meeting' ? 'guests' : 'seats'}
              </p>
              {Object.entries(sp.rates).map(([k, val]) => (
                <div key={k} className="fld">
                  <label htmlFor={`rate-${sp.id}-${k}`}>
                    {RATE_LABELS[k] || k} (NGN){sp.id === 'flexi' ? ' per seat' : ''}
                  </label>
                  <input
                    id={`rate-${sp.id}-${k}`}
                    type="number"
                    className="inp"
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
              <button
                type="button"
                className="btn btn-brand btn-sm"
                onClick={() => {
                  logAct('Sule Garba', `updated ${sp.name} rates`, 'door-closed', 'hub');
                  toast('Rates saved. The website reads the new prices.');
                }}
              >
                Save rates
              </button>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
