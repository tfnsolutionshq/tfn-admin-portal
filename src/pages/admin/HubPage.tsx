import { useEffect, useState } from 'react';
import { useOverlay } from '@/app/providers/OverlayContext';
import { useToast } from '@/app/providers/ToastContext';
import type { AdminHubSpace, UpdateHubSpaceRatesPayload } from '@/core/api/hub.types';
import { ApiError } from '@/core/api/types';
import {
  useHubHoursQuery,
  useHubOverviewQuery,
  useHubSpacesListQuery,
  useUpdateHubHoursMutation,
  useUpdateHubSpaceMutation,
  useUpdateHubSpaceRatesMutation,
} from '@/hooks/queries';
import { asArray, asRecord, pickStr, safeDate } from '@/pages/admin/generalHelpers';
import { HubBookingsTab } from '@/pages/admin/HubBookingsTab';
import { Ic } from '@/shared/components/Icon';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { Pagination, SearchBox } from '@/shared/components/ui/DataTable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { KpiCard } from '@/shared/components/ui/KpiCard';
import { Loader } from '@/shared/components/ui/Loader';
import { Bar, Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ChipsBar, TabsBar } from '@/shared/components/ui/TabsBar';
import { fT, ngn } from '@/shared/utils/format';

/* ===== Helpers ===== */

function toNum(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim()) {
    const n = Number(v.replace(/,/g, '').trim());
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function readMoney(
  obj: Record<string, unknown> | null | undefined,
  ngnKeys: string[],
  koboKeys: string[] = [],
): number {
  if (!obj) return 0;
  for (const k of ngnKeys) {
    const val = obj[k];
    const direct = toNum(val);
    if (direct !== null) return direct;
    if (val && typeof val === 'object') {
      const sub = val as Record<string, unknown>;
      const nestedNgn =
        toNum(sub.amount) ?? toNum(sub.amount_ngn) ?? toNum(sub.total) ?? toNum(sub.value);
      if (nestedNgn !== null) return nestedNgn;
      const nestedKobo = toNum(sub.amount_kobo) ?? toNum(sub.total_kobo);
      if (nestedKobo !== null) return nestedKobo / 100;
    }
  }
  for (const k of koboKeys) {
    const kobo = toNum(obj[k]);
    if (kobo !== null) return kobo / 100;
  }
  return 0;
}

function readCount(obj: Record<string, unknown> | null | undefined, keys: string[]): number {
  if (!obj) return 0;
  for (const k of keys) {
    const val = obj[k];
    const direct = toNum(val);
    if (direct !== null) return direct;
    if (val && typeof val === 'object') {
      const sub = val as Record<string, unknown>;
      const nested = toNum(sub.count) ?? toNum(sub.vacant) ?? toNum(sub.available) ?? toNum(sub.total);
      if (nested !== null) return nested;
    }
  }
  return 0;
}

function formatNairaInput(val: string): string {
  const clean = val.replace(/[^0-9.]/g, '');
  const parts = clean.split('.');
  const intPart = parts[0] ? parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') : '';
  return parts.length > 1 ? `${intPart}.${parts[1].slice(0, 2)}` : intPart;
}

function toDecimalString(val: string): string | undefined {
  const clean = val.replace(/,/g, '').trim();
  if (!clean) return undefined;
  const n = Number(clean);
  if (!Number.isFinite(n) || n < 0) return undefined;
  return n.toFixed(2);
}

function isFlexiSpace(sp: AdminHubSpace): boolean {
  if (sp.supports_hourly === false) return true;
  const slug = String(sp.slug || '').toLowerCase();
  const name = String(sp.name || '').toLowerCase();
  return slug.includes('flexi') || name.includes('flexi');
}

function extractRateValue(entry: unknown): number | null {
  const direct = toNum(entry);
  if (direct !== null) return direct;
  if (entry && typeof entry === 'object') {
    const obj = entry as Record<string, unknown>;
    const ngnVal =
      toNum(obj.amount) ??
      toNum(obj.amount_ngn) ??
      toNum(obj.price) ??
      toNum(obj.rate) ??
      toNum(obj.value);
    if (ngnVal !== null) return ngnVal;
    const koboVal =
      toNum(obj.amount_kobo) ??
      toNum(obj.price_kobo) ??
      toNum(obj.rate_kobo) ??
      toNum(obj.value_kobo);
    if (koboVal !== null) return koboVal / 100;
  }
  return null;
}

function readSpaceRate(
  sp: AdminHubSpace,
  plan: 'hourly' | 'daily' | 'monthly' | 'annual',
): number | null {
  const aliases = plan === 'annual' ? ['annual', 'yearly', 'year'] : [plan];
  const containers = [sp.rates, sp.plans, sp.pricing];

  for (const container of containers) {
    if (!container) continue;
    if (Array.isArray(container)) {
      const found = container.find((item) => {
        if (!item || typeof item !== 'object') return false;
        const rec = item as Record<string, unknown>;
        const key = String(rec.plan ?? rec.period ?? rec.type ?? rec.key ?? '').toLowerCase();
        return aliases.includes(key);
      });
      if (found) {
        const val = extractRateValue(found);
        if (val !== null) return val;
      }
    } else if (typeof container === 'object') {
      const rec = container as Record<string, unknown>;
      for (const alias of aliases) {
        const val = extractRateValue(rec[alias]);
        if (val !== null) return val;
        const ngnVal = toNum(rec[`${alias}_amount`]) ?? toNum(rec[`${alias}_ngn`]);
        if (ngnVal !== null) return ngnVal;
        const koboVal = toNum(rec[`${alias}_kobo`]) ?? toNum(rec[`${alias}_amount_kobo`]);
        if (koboVal !== null) return koboVal / 100;
      }
    }
  }

  for (const alias of aliases) {
    const topNgn =
      toNum(sp[`${alias}_rate`]) ??
      toNum(sp[`${alias}_price`]) ??
      toNum(sp[`rate_${alias}`]) ??
      toNum(sp[alias]);
    if (topNgn !== null) return topNgn;
    const topKobo =
      toNum(sp[`${alias}_rate_kobo`]) ??
      toNum(sp[`${alias}_price_kobo`]) ??
      toNum(sp[`${alias}_kobo`]);
    if (topKobo !== null) return topKobo / 100;
  }

  return null;
}

function spaceStatusLabel(sp: AdminHubSpace): string {
  if (typeof sp.is_active === 'boolean') return sp.is_active ? 'Active' : 'Disabled';
  const st = String(sp.status || '').toLowerCase();
  if (st === 'available' || st === 'active') return 'Active';
  if (st) return st.replace(/^\w/, (c) => c.toUpperCase());
  return 'Active';
}

/* ===== Edit Space Capacity & Features Modal ===== */

function EditSpaceModal({ space }: { space: AdminHubSpace }) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const updateMut = useUpdateHubSpaceMutation();

  const [capacity, setCapacity] = useState(
    space.capacity !== null && space.capacity !== undefined ? String(space.capacity) : '',
  );
  const [features, setFeatures] = useState<string[]>(
    Array.isArray(space.features) ? space.features.filter(Boolean) : [],
  );
  const [newFeature, setNewFeature] = useState('');
  const [fieldErrs, setFieldErrs] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState('');

  const addFeature = () => {
    const trimmed = newFeature.trim();
    if (!trimmed) return;
    if (!features.some((f) => f.toLowerCase() === trimmed.toLowerCase())) {
      setFeatures((prev) => [...prev, trimmed]);
    }
    setNewFeature('');
  };

  const removeFeature = (idx: number) => {
    setFeatures((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    setFieldErrs({});
    setFormErr('');
    const capNum = Number(capacity);
    if (!capacity.trim() || !Number.isInteger(capNum) || capNum < 1) {
      setFieldErrs({ capacity: 'Enter a valid capacity (at least 1).' });
      return;
    }

    // Include any pending typed feature if user didn't click Add
    const finalFeatures = [...features];
    if (
      newFeature.trim() &&
      !finalFeatures.some((f) => f.toLowerCase() === newFeature.trim().toLowerCase())
    ) {
      finalFeatures.push(newFeature.trim());
    }

    try {
      await updateMut.mutateAsync({
        id: space.id,
        payload: {
          capacity: capNum,
          features: finalFeatures,
        },
      });
      closeOverlays();
      toast(`Updated ${space.name}.`);
    } catch (err) {
      if (err instanceof ApiError) {
        const next: Record<string, string> = {};
        for (const [k, msgs] of Object.entries(err.errors || {})) {
          if (msgs[0]) next[k] = msgs[0];
        }
        setFieldErrs(next);
        setFormErr(err.message);
      } else {
        setFormErr('Unable to update space details.');
      }
    }
  };

  return (
    <>
      {formErr && (
        <div className="callout bad" style={{ marginBottom: 12 }}>
          <Ic name="circle-alert" />
          <span>{formErr}</span>
        </div>
      )}

      <div className="fld">
        <label>Capacity (seats / guests)</label>
        <input
          type="number"
          min={1}
          className="inp"
          value={capacity}
          onChange={(e) => setCapacity(e.target.value)}
        />
        {fieldErrs.capacity && <span className="emsg">{fieldErrs.capacity}</span>}
      </div>

      <div className="fld" style={{ marginTop: 12 }}>
        <label>Features</label>
        <div className="row" style={{ gap: 8 }}>
          <input
            className="inp"
            placeholder="e.g. Projector, Whiteboard, Fibre Wi-Fi"
            value={newFeature}
            onChange={(e) => setNewFeature(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addFeature();
              }
            }}
          />
          <button type="button" className="btn btn-line btn-sm" onClick={addFeature}>
            <Ic name="plus" />
            Add
          </button>
        </div>
        {fieldErrs.features && <span className="emsg">{fieldErrs.features}</span>}
        {features.length > 0 && (
          <div className="tagl" style={{ marginTop: 10 }}>
            {features.map((feat, idx) => (
              <span
                key={`${feat}-${idx}`}
                className="tg"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                {feat}
                <button
                  type="button"
                  aria-label={`Remove ${feat}`}
                  onClick={() => removeFeature(idx)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'inherit',
                    cursor: 'pointer',
                    padding: 0,
                    lineHeight: 1,
                    fontSize: 13,
                  }}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          disabled={updateMut.isPending}
          onClick={closeOverlays}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          disabled={updateMut.isPending}
          onClick={handleSave}
        >
          {updateMut.isPending ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </>
  );
}

/* ===== Space Card (Rates + Details) ===== */

const RATE_PLANS: { key: 'hourly' | 'daily' | 'monthly' | 'annual'; label: string }[] = [
  { key: 'hourly', label: 'Per hour' },
  { key: 'daily', label: 'Per day' },
  { key: 'monthly', label: 'Per month' },
  { key: 'annual', label: 'Per year' },
];

function HubSpaceCard({ space }: { space: AdminHubSpace }) {
  const { openModal } = useOverlay();
  const { toast } = useToast();
  const ratesMut = useUpdateHubSpaceRatesMutation();

  const flexi = isFlexiSpace(space);
  const plans = flexi ? RATE_PLANS.filter((p) => p.key !== 'hourly') : RATE_PLANS;

  const [values, setValues] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const p of plans) {
      const v = readSpaceRate(space, p.key);
      init[p.key] = v !== null && v > 0 ? formatNairaInput(String(v)) : '';
    }
    return init;
  });
  const [fieldErrs, setFieldErrs] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState('');

  // Re-sync if space rates change from server
  const ratesSig = JSON.stringify([
    readSpaceRate(space, 'hourly'),
    readSpaceRate(space, 'daily'),
    readSpaceRate(space, 'monthly'),
    readSpaceRate(space, 'annual'),
  ]);

  useEffect(() => {
    const next: Record<string, string> = {};
    for (const p of plans) {
      const v = readSpaceRate(space, p.key);
      next[p.key] = v !== null && v > 0 ? formatNairaInput(String(v)) : '';
    }
    setValues(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ratesSig]);

  const handleSaveRates = async () => {
    setFieldErrs({});
    setFormErr('');
    const payload: UpdateHubSpaceRatesPayload = {};
    for (const p of plans) {
      const dec = toDecimalString(values[p.key] || '');
      if (dec !== undefined) {
        payload[p.key] = dec;
      }
    }

    if (Object.keys(payload).length === 0) {
      setFormErr('Enter at least one rate before saving.');
      return;
    }

    try {
      await ratesMut.mutateAsync({ id: space.id, payload });
      toast(`Rates saved for ${space.name}.`);
    } catch (err) {
      if (err instanceof ApiError) {
        const next: Record<string, string> = {};
        for (const [k, msgs] of Object.entries(err.errors || {})) {
          if (msgs[0]) next[k] = msgs[0];
        }
        setFieldErrs(next);
        setFormErr(err.message);
      } else {
        setFormErr('Unable to save rates.');
      }
    }
  };

  const features = Array.isArray(space.features) ? space.features.filter(Boolean) : [];

  return (
    <Card
      title={space.name}
      right={
        <div className="row" style={{ gap: 6 }}>
          <Pill status={spaceStatusLabel(space)} />
          <button
            type="button"
            className="btn btn-line btn-sm"
            onClick={() => openModal(`Edit ${space.name}`, () => <EditSpaceModal space={space} />)}
          >
            <Ic name="pencil" />
            Details
          </button>
        </div>
      }
    >
      <p className="muted" style={{ marginBottom: features.length ? 8 : 12 }}>
        Capacity: <b>{space.capacity ?? '—'}</b> {flexi ? 'desks' : 'guests / seats'}
      </p>

      {features.length > 0 && (
        <div className="tagl" style={{ marginBottom: 12 }}>
          {features.map((f, i) => (
            <span key={`${f}-${i}`} className="tg">
              {f}
            </span>
          ))}
        </div>
      )}

      {formErr && (
        <div className="callout bad" style={{ marginBottom: 10 }}>
          <Ic name="circle-alert" />
          <span>{formErr}</span>
        </div>
      )}

      {plans.map((p) => (
        <div key={p.key} className="fld">
          <label htmlFor={`rate-${space.id}-${p.key}`}>
            {p.label} (NGN){flexi ? ' per seat' : ''}
          </label>
          <input
            id={`rate-${space.id}-${p.key}`}
            className="inp"
            inputMode="decimal"
            placeholder="Not set"
            value={values[p.key] ?? ''}
            onChange={(e) =>
              setValues((prev) => ({
                ...prev,
                [p.key]: formatNairaInput(e.target.value),
              }))
            }
          />
          {fieldErrs[p.key] && <span className="emsg">{fieldErrs[p.key]}</span>}
        </div>
      ))}

      <button
        type="button"
        className="btn btn-brand btn-sm"
        disabled={ratesMut.isPending}
        onClick={handleSaveRates}
      >
        {ratesMut.isPending ? 'Saving…' : 'Save rates'}
      </button>
    </Card>
  );
}

/* ===== Main Hub Page ===== */

const SPACES_SORT_OPTIONS = [
  { v: 'sort_order', l: 'Display order' },
  { v: 'name', l: 'Name (A–Z)' },
  { v: '-capacity', l: 'Capacity (high–low)' },
  { v: 'capacity', l: 'Capacity (low–high)' },
];

export function HubPage() {
  const { toast } = useToast();

  const [tab, setTab] = useState<'overview' | 'bookings' | 'spaces'>('overview');

  // Opening hours state
  const [openingTime, setOpeningTime] = useState('');
  const [closingTime, setClosingTime] = useState('');
  const [hoursLoaded, setHoursLoaded] = useState(false);
  const [hoursErrs, setHoursErrs] = useState<Record<string, string>>({});
  const [hoursFormErr, setHoursFormErr] = useState('');

  // Spaces filter state
  const [spaceStatus, setSpaceStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [spaceSort, setSpaceSort] = useState('sort_order');
  const [spaceQuery, setSpaceQuery] = useState('');
  const [debouncedSpaceQuery, setDebouncedSpaceQuery] = useState('');
  const [spacePage, setSpacePage] = useState(1);
  const perPage = 15;

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSpaceQuery(spaceQuery.trim()), 300);
    return () => clearTimeout(t);
  }, [spaceQuery]);

  // Queries
  const overviewQ = useHubOverviewQuery(tab === 'overview');
  const hoursQ = useHubHoursQuery(tab === 'spaces');
  const spacesQ = useHubSpacesListQuery(
    {
      page: spacePage,
      per_page: perPage,
      q: debouncedSpaceQuery || undefined,
      is_active:
        spaceStatus === 'active' ? true : spaceStatus === 'inactive' ? false : undefined,
      sort: spaceSort,
    },
    tab === 'spaces',
  );

  const updateHoursMut = useUpdateHubHoursMutation();

  useEffect(() => {
    if (hoursQ.data && !hoursLoaded) {
      setOpeningTime(String(hoursQ.data.opening_time || '08:00').slice(0, 5));
      setClosingTime(String(hoursQ.data.closing_time || '18:00').slice(0, 5));
      setHoursLoaded(true);
    }
  }, [hoursQ.data, hoursLoaded]);

  const handleSaveHours = async () => {
    setHoursErrs({});
    setHoursFormErr('');
    const next: Record<string, string> = {};
    if (!openingTime) next.opening_time = 'Enter opening time.';
    if (!closingTime) next.closing_time = 'Enter closing time.';
    if (openingTime && closingTime && closingTime <= openingTime) {
      next.closing_time = 'Closing time must be after opening time.';
    }
    if (Object.keys(next).length) {
      setHoursErrs(next);
      return;
    }

    try {
      await updateHoursMut.mutateAsync({
        opening_time: openingTime,
        closing_time: closingTime,
      });
      toast(`Opening hours updated (${openingTime} – ${closingTime}).`);
    } catch (err) {
      if (err instanceof ApiError) {
        const errs: Record<string, string> = {};
        for (const [k, msgs] of Object.entries(err.errors || {})) {
          if (msgs[0]) errs[k] = msgs[0];
        }
        setHoursErrs(errs);
        setHoursFormErr(err.message);
      } else {
        setHoursFormErr('Unable to update opening hours.');
      }
    }
  };

  // Parse Overview
  const ov = asRecord(overviewQ.data);
  const ovKpis = asRecord(ov?.kpis) || ov;
  const occupancyList = asArray<Record<string, unknown>>(
    ov?.spaces || ov?.occupancy || ov?.space_occupancy || ov?.availability,
  );
  const scheduleList = asArray<Record<string, unknown>>(
    ov?.today_schedule || ov?.schedule || ov?.today_bookings || ov?.bookings_today_list,
  );

  const flexiOverview = occupancyList.find((sp) => {
    const slug = pickStr(sp, ['slug']).toLowerCase();
    const name = pickStr(sp, ['name', 'space_name']).toLowerCase();
    return slug.includes('flexi') || name.includes('flexi');
  });
  const derivedFlexiVacant = flexiOverview
    ? Math.max(0, (toNum(flexiOverview.capacity) ?? 0) - (toNum(flexiOverview.seats_in_use) ?? 0))
    : 0;

  const bookingsTodayCount =
    readCount(ovKpis, [
      'bookings_today',
      'today_bookings_count',
      'today_count',
      'bookings_today_count',
    ]) || scheduleList.length;
  const requestsCount = readCount(ovKpis, [
    'requests_to_review',
    'pending_requests',
    'pending_requests_count',
    'requested_count',
    'pending_count',
    'requests_count',
  ]);
  const desksVacant =
    readCount(ovKpis, [
      'desks_vacant',
      'vacant_desks',
      'desks_vacant_now',
      'flexi_vacant',
      'flexi_desks_vacant',
    ]) || derivedFlexiVacant;
  const revenue7d = readMoney(
    ovKpis,
    [
      'revenue_7_days',
      'revenue_last_7_days',
      'revenue_7d',
      'hub_revenue',
      'revenue',
      'revenue_7d_ngn',
    ],
    [
      'revenue_7_days_kobo',
      'revenue_last_7_days_kobo',
      'revenue_7d_kobo',
      'hub_revenue_kobo',
      'revenue_kobo',
    ],
  );

  const spacesRows = spacesQ.data?.data || [];
  const spacesMeta = spacesQ.data?.meta;
  const spacesTotalPages = Math.max(1, spacesMeta?.last_page ?? 1);
  const spacesTotalRows = spacesMeta?.total ?? spacesRows.length;
  const spacesCurrentPage = spacesMeta?.current_page ?? spacePage;

  return (
    <>
      <PageHeader
        title="TFN Hub"
        sub="Spaces, opening hours, rates and bookings for the Awka co-working hub."
      />

      <TabsBar
        tabs={[
          { id: 'overview', label: 'Overview' },
          { id: 'bookings', label: 'Bookings' },
          { id: 'spaces', label: 'Spaces, hours & rates' },
        ]}
        active={tab}
        onChange={(id) => setTab(id as 'overview' | 'bookings' | 'spaces')}
      />

      {tab === 'overview' && (
        <>
          {overviewQ.isLoading ? (
            <Card>
              <Loader label="Loading hub overview…" />
            </Card>
          ) : overviewQ.isError ? (
            <div className="callout bad">
              <Ic name="circle-alert" />
              <span>{(overviewQ.error as Error)?.message || 'Unable to load hub overview.'}</span>
              <button
                type="button"
                className="btn btn-line btn-sm"
                style={{ marginLeft: 'auto' }}
                onClick={() => overviewQ.refetch()}
              >
                Retry
              </button>
            </div>
          ) : (
            <>
              <div className="kpis">
                <KpiCard
                  label="Bookings today"
                  value={bookingsTodayCount}
                  sub="Across all spaces"
                  icon="calendar-days"
                />
                <KpiCard
                  label="Requests to review"
                  value={requestsCount}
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
                  value={ngn(revenue7d)}
                  sub="Booked value"
                  icon="wallet"
                  tone="accent"
                />
              </div>

              <div className="cols c2">
                <Card title="Vacant and reserved right now">
                  {occupancyList.length > 0 ? (
                    <div className="hubnow">
                      {occupancyList.map((sp, idx) => {
                        const name =
                          pickStr(sp, ['name', 'space_name', 'title']) || `Space ${idx + 1}`;
                        const slug = pickStr(sp, ['slug']).toLowerCase();
                        const isFlexi =
                          slug.includes('flexi') || name.toLowerCase().includes('flexi');
                        const cap = toNum(sp.capacity);
                        const inUse = toNum(sp.seats_in_use) ?? 0;
                        const pct =
                          toNum(sp.occupancy_percent) ??
                          toNum(sp.booked_percent) ??
                          toNum(sp.pct) ??
                          0;
                        const rawState = pickStr(sp, [
                          'status_label',
                          'availability_label',
                          'label',
                          'state',
                          'status',
                        ]).toLowerCase();

                        let statusText = 'Vacant';
                        let tone: 'ok' | 'warn' | 'bad' = 'ok';

                        if (isFlexi && cap !== null && cap > 0) {
                          const vacantCount = Math.max(0, cap - inUse);
                          if (vacantCount === 0) {
                            statusText = 'Full';
                            tone = 'bad';
                          } else {
                            statusText = `${vacantCount} of ${cap} desks vacant`;
                            tone = 'ok';
                          }
                        } else if (
                          rawState.includes('in_use') ||
                          rawState.includes('in use') ||
                          rawState.includes('occupied') ||
                          rawState.includes('reserved') ||
                          rawState.includes('busy')
                        ) {
                          statusText = 'In use now';
                          tone = 'warn';
                        } else if (rawState.includes('full')) {
                          statusText = 'Full';
                          tone = 'bad';
                        } else if (rawState === 'vacant' || rawState === 'available' || !rawState) {
                          statusText = pct === 0 ? 'Vacant all day' : 'Vacant';
                          tone = 'ok';
                        } else {
                          statusText = rawState
                            .replace(/_/g, ' ')
                            .replace(/^\w/, (c) => c.toUpperCase());
                        }

                        return (
                          <div key={pickStr(sp, ['id', 'slug']) || idx}>
                            <b>{name}</b>
                            <span className={`pl ${tone}`}>{statusText}</span>
                            <Bar pct={Math.min(100, Math.max(0, pct))} />
                            <small>{Math.round(pct)}% booked today</small>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <EmptyState title="No space occupancy data yet" icon="door-closed" />
                  )}
                </Card>

                <Card title="Today's schedule">
                  {scheduleList.length > 0 ? (
                    <ul className="feed">
                      {scheduleList.map((b, idx) => {
                        const client =
                          pickStr(b, ['name', 'client_name', 'client']) || 'Guest';
                        const spaceLabel =
                          pickStr(b, ['space_name', 'space']) ||
                          pickStr(asRecord(b.space), ['name']) ||
                          'Hub space';
                        const startRaw = pickStr(b, ['start_at', 'start_time', 'starts_at']);
                        const endRaw = pickStr(b, ['end_at', 'end_time', 'ends_at']);
                        const timeRange =
                          startRaw && endRaw
                            ? startRaw.includes('T')
                              ? `${fT(safeDate(startRaw))} to ${fT(safeDate(endRaw))}`
                              : `${startRaw.slice(0, 5)} to ${endRaw.slice(0, 5)}`
                            : startRaw || '';
                        const guests = toNum(b.guests);
                        const st = pickStr(b, ['status']);
                        return (
                          <li key={pickStr(b, ['id', 'reference']) || idx}>
                            <Ic name="door-closed" />
                            <span>
                              <b>{client}</b> · {spaceLabel}
                              <small>
                                {[
                                  timeRange,
                                  guests ? `${guests} guest${guests > 1 ? 's' : ''}` : '',
                                  st ? st.replace(/_/g, ' ') : '',
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </small>
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <EmptyState title="Nothing booked today" icon="calendar-days" />
                  )}
                </Card>
              </div>
            </>
          )}
        </>
      )}

      {tab === 'bookings' && <HubBookingsTab />}

      {tab === 'spaces' && (
        <>
          <Card
            title="Opening hours"
            right={
              <button
                type="button"
                className="btn btn-brand btn-sm"
                disabled={hoursQ.isLoading || updateHoursMut.isPending}
                onClick={handleSaveHours}
              >
                {updateHoursMut.isPending ? 'Saving…' : 'Save hours'}
              </button>
            }
          >
            {hoursQ.isLoading ? (
              <Loader label="Loading opening hours…" />
            ) : hoursQ.isError ? (
              <div className="callout bad">
                <Ic name="circle-alert" />
                <span>{(hoursQ.error as Error)?.message || 'Unable to load opening hours.'}</span>
                <button
                  type="button"
                  className="btn btn-line btn-sm"
                  style={{ marginLeft: 'auto' }}
                  onClick={() => hoursQ.refetch()}
                >
                  Retry
                </button>
              </div>
            ) : (
              <>
                {hoursFormErr && (
                  <div className="callout bad" style={{ marginBottom: 12 }}>
                    <Ic name="circle-alert" />
                    <span>{hoursFormErr}</span>
                  </div>
                )}
                <div className="fgrid">
                  <div className="fld">
                    <label htmlFor="hub-open">Opening time</label>
                    <input
                      id="hub-open"
                      type="time"
                      className="inp"
                      value={openingTime}
                      onChange={(e) => setOpeningTime(e.target.value)}
                    />
                    {hoursErrs.opening_time && (
                      <span className="emsg">{hoursErrs.opening_time}</span>
                    )}
                  </div>
                  <div className="fld">
                    <label htmlFor="hub-close">Closing time</label>
                    <input
                      id="hub-close"
                      type="time"
                      className="inp"
                      value={closingTime}
                      onChange={(e) => setClosingTime(e.target.value)}
                    />
                    {hoursErrs.closing_time && (
                      <span className="emsg">{hoursErrs.closing_time}</span>
                    )}
                  </div>
                </div>
              </>
            )}
          </Card>

          <div style={{ marginTop: 18 }}>
            <ChipsBar
              chips={[
                { id: 'all', label: 'All' },
                { id: 'active', label: 'Active' },
                { id: 'inactive', label: 'Inactive' },
              ]}
              active={spaceStatus}
              onChange={(f) => {
                setSpaceStatus(f as 'all' | 'active' | 'inactive');
                setSpacePage(1);
              }}
            />

            <div className="toolbar" style={{ flexWrap: 'wrap', gap: 8 }}>
              <SearchBox
                value={spaceQuery}
                onChange={(v) => {
                  setSpaceQuery(v);
                  setSpacePage(1);
                }}
                placeholder="Search spaces"
              />
              <div style={{ minWidth: 170 }}>
                <CustomDropdown
                  value={spaceSort}
                  options={SPACES_SORT_OPTIONS}
                  onChange={(v) => {
                    setSpaceSort(v);
                    setSpacePage(1);
                  }}
                />
              </div>
            </div>

            {spacesQ.isLoading ? (
              <Card>
                <Loader label="Loading hub spaces…" />
              </Card>
            ) : spacesQ.isError ? (
              <div className="callout bad">
                <Ic name="circle-alert" />
                <span>{(spacesQ.error as Error)?.message || 'Unable to load hub spaces.'}</span>
                <button
                  type="button"
                  className="btn btn-line btn-sm"
                  style={{ marginLeft: 'auto' }}
                  onClick={() => spacesQ.refetch()}
                >
                  Retry
                </button>
              </div>
            ) : spacesRows.length === 0 ? (
              <Card>
                <EmptyState title="No spaces match the current filters" icon="door-closed" />
              </Card>
            ) : (
              <>
                <div
                  className="grid3"
                  style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}
                >
                  {spacesRows.map((sp) => (
                    <HubSpaceCard key={sp.id} space={sp} />
                  ))}
                </div>
                {spacesTotalPages > 1 && (
                  <Card>
                    <Pagination
                      page={spacesCurrentPage}
                      totalPages={spacesTotalPages}
                      totalRows={spacesTotalRows}
                      perPage={perPage}
                      onPageChange={setSpacePage}
                    />
                  </Card>
                )}
              </>
            )}
          </div>
        </>
      )}
    </>
  );
}
