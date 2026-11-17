export interface TabItem {
  id: string;
  label: string;
  count?: number | string | null;
}

export function TabsBar({
  tabs,
  active,
  onChange,
}: {
  tabs: TabItem[];
  active: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={t.id === active}
          className={t.id === active ? 'on' : ''}
          onClick={() => onChange(t.id)}
        >
          {t.label}
          {t.count !== undefined && t.count !== null && t.count !== '' && (
            <span className="tn">{t.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

export interface ChipItem {
  id: string;
  label: string;
  count?: number | string | null;
}

export function ChipsBar({
  chips,
  active,
  onChange,
}: {
  chips: ChipItem[];
  active: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="chips">
      {chips.map((c) => (
        <button
          key={c.id}
          type="button"
          className={`chip ${c.id === active ? 'on' : ''}`}
          aria-pressed={c.id === active}
          onClick={() => onChange(c.id)}
        >
          {c.label}
          {c.count !== undefined && c.count !== null && c.count !== '' && (
            <span className="n">{c.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

