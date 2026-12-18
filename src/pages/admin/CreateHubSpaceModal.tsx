import { useState } from 'react';
import { useOverlay } from '@/app/providers/OverlayContext';
import { useToast } from '@/app/providers/ToastContext';
import type { UpdateHubSpaceRatesPayload } from '@/core/api/hub.types';
import { ApiError } from '@/core/api/types';
import { useCreateHubSpaceMutation } from '@/hooks/queries';
import { Ic } from '@/shared/components/Icon';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { HubFeaturesField } from './HubFeaturesField';
import { formatNairaInput, RATE_PLANS, toDecimalString, withDraftFeature } from './hubHelpers';

// Every icon here also exists on the public website.
const ICON_OPTIONS = [
  { v: 'door-closed', l: 'Room (door)' },
  { v: 'presentation', l: 'Training (board)' },
  { v: 'laptop', l: 'Desk (laptop)' },
  { v: 'users', l: 'Group (people)' },
  { v: 'briefcase', l: 'Office (briefcase)' },
  { v: 'building-2', l: 'Building' },
  { v: 'video', l: 'Studio (video)' },
];

const BOOKING_OPTIONS = [
  { v: 'whole', l: 'Whole space: one booking at a time' },
  { v: 'seat', l: 'Per seat: shared, priced for each person' },
];

export function CreateHubSpaceModal({ onCreated }: { onCreated: () => void }) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const createMut = useCreateHubSpaceMutation();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [capacity, setCapacity] = useState('');
  const [booking, setBooking] = useState('whole');
  const [icon, setIcon] = useState('door-closed');
  const [features, setFeatures] = useState<string[]>([]);
  const [newFeature, setNewFeature] = useState('');
  const [rates, setRates] = useState<Record<string, string>>({});
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState('');

  const perSeat = booking === 'seat';

  const handleCreate = async () => {
    setFormErr('');
    const next: Record<string, string> = {};
    const capNum = Number(capacity);
    if (!name.trim()) next.name = 'Enter a name for the space.';
    if (!description.trim()) next.description = 'Enter a short description.';
    if (!capacity.trim() || !Number.isInteger(capNum) || capNum < 1) {
      next.capacity = 'Enter a valid capacity (at least 1).';
    }
    const ratePayload: UpdateHubSpaceRatesPayload = {};
    for (const p of RATE_PLANS) {
      const dec = toDecimalString(rates[p.key] || '');
      if (dec !== undefined && Number(dec) > 0) ratePayload[p.key] = dec;
    }
    if (!Object.keys(ratePayload).length) next.rates = 'Enter at least one rate.';
    setErrs(next);
    if (Object.keys(next).length) return;

    try {
      await createMut.mutateAsync({
        name: name.trim(),
        description: description.trim(),
        capacity: capNum,
        features: withDraftFeature(features, newFeature),
        icon,
        price_per_seat: perSeat,
        is_exclusive: !perSeat,
        rates: ratePayload,
      });
      closeOverlays();
      toast(`${name.trim()} created.`);
      onCreated();
    } catch (err) {
      if (!(err instanceof ApiError)) {
        setFormErr('Unable to create the space.');
        return;
      }
      // The address exists for listing spaces, so 405 means creating isn't supported there yet.
      if (err.status === 404 || err.status === 405) {
        setFormErr('The server doesn’t support creating spaces yet. Nothing was saved.');
        return;
      }
      const serverErrs: Record<string, string> = {};
      for (const [k, msgs] of Object.entries(err.errors)) {
        // e.g. "features.0" belongs under Features, "rates.daily" under its own rate.
        const key = k.startsWith('features.') ? 'features' : k;
        if (msgs[0]) serverErrs[key] = msgs[0];
      }
      setErrs(serverErrs);
      setFormErr(err.message);
    }
  };

  return (
    <>
      {formErr && (
        <div className="callout bad" style={{ marginBottom: 12 }} role="alert">
          <Ic name="circle-alert" />
          <span>{formErr}</span>
        </div>
      )}

      <div className="fld">
        <label htmlFor="new-space-name">Name</label>
        <input
          id="new-space-name"
          className="inp"
          placeholder="e.g. Podcast studio"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        {errs.name && <span className="emsg">{errs.name}</span>}
      </div>

      <div className="fld">
        <label htmlFor="new-space-description">Description</label>
        <textarea
          id="new-space-description"
          className="inp"
          rows={3}
          placeholder="Shown on the website"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        {errs.description && <span className="emsg">{errs.description}</span>}
      </div>

      <div className="fgrid">
        <div className="fld">
          <label htmlFor="new-space-capacity">Capacity (seats / guests)</label>
          <input
            id="new-space-capacity"
            type="number"
            min={1}
            className="inp"
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
          />
          {errs.capacity && <span className="emsg">{errs.capacity}</span>}
        </div>
        <div className="fld">
          <label>Icon</label>
          <CustomDropdown
            value={icon}
            options={ICON_OPTIONS}
            onChange={setIcon}
            ariaLabel="Icon"
          />
          {errs.icon && <span className="emsg">{errs.icon}</span>}
        </div>
      </div>

      <div className="fld" style={{ marginTop: 12 }}>
        <label>How it’s booked</label>
        <CustomDropdown
          value={booking}
          options={BOOKING_OPTIONS}
          onChange={setBooking}
          ariaLabel="How it’s booked"
        />
        {(errs.price_per_seat || errs.is_exclusive) && (
          <span className="emsg">{errs.price_per_seat || errs.is_exclusive}</span>
        )}
      </div>

      <HubFeaturesField
        features={features}
        onChange={setFeatures}
        draft={newFeature}
        onDraftChange={setNewFeature}
        error={errs.features}
      />

      <p className="muted" style={{ margin: '14px 0 8px' }}>
        Rates: leave blank any plan you don’t offer.
      </p>
      <div className="fgrid">
        {RATE_PLANS.map((p) => {
          const err = errs[`rates.${p.key}`] || errs[p.key];
          return (
            <div key={p.key} className="fld">
              <label htmlFor={`new-space-${p.key}`}>
                {p.label} (NGN){perSeat ? ' per seat' : ''}
              </label>
              <input
                id={`new-space-${p.key}`}
                className="inp"
                inputMode="decimal"
                placeholder="Not offered"
                value={rates[p.key] ?? ''}
                onChange={(e) =>
                  setRates((prev) => ({ ...prev, [p.key]: formatNairaInput(e.target.value) }))
                }
              />
              {err && <span className="emsg">{err}</span>}
            </div>
          );
        })}
      </div>
      {errs.rates && <span className="emsg">{errs.rates}</span>}

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          disabled={createMut.isPending}
          onClick={closeOverlays}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          disabled={createMut.isPending}
          onClick={handleCreate}
        >
          {createMut.isPending ? 'Creating…' : 'Create space'}
        </button>
      </div>
    </>
  );
}
