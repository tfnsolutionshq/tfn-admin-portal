import { Ic } from '@/shared/components/Icon';
import { withDraftFeature } from './hubHelpers';

export function HubFeaturesField({
  features,
  onChange,
  draft,
  onDraftChange,
  error,
}: {
  features: string[];
  onChange: (features: string[]) => void;
  draft: string;
  onDraftChange: (draft: string) => void;
  error?: string;
}) {
  const addFeature = () => {
    onChange(withDraftFeature(features, draft));
    onDraftChange('');
  };

  const removeFeature = (idx: number) => onChange(features.filter((_, i) => i !== idx));

  return (
    <div className="fld" style={{ marginTop: 12 }}>
      <label htmlFor="hub-space-feature">Features</label>
      <div className="row" style={{ gap: 8 }}>
        <input
          id="hub-space-feature"
          className="inp"
          placeholder="e.g. Projector, Whiteboard, Fibre Wi-Fi"
          value={draft}
          onChange={(e) => onDraftChange(e.target.value)}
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
      {error && <span className="emsg">{error}</span>}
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
  );
}
