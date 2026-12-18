import { useEffect, useMemo, useRef, useState } from 'react';
import { Ic } from '../Icon';

export interface DropdownOption {
  v: string;
  l: string;
  r?: string;
}

export function CustomDropdown({
  value,
  options,
  onChange,
  placeholder = 'Choose',
  ariaLabel,
  searchable = false,
  searchPlaceholder = 'Search…',
}: {
  value: string;
  options: DropdownOption[];
  onChange: (v: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const current = options.find((o) => o.v === value);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    if (!open) {
      setQuery('');
    } else if (searchable) {
      const t = setTimeout(() => searchInputRef.current?.focus(), 0);
      return () => clearTimeout(t);
    }
  }, [open, searchable]);

  const filteredOptions = useMemo(() => {
    if (!searchable || !query.trim()) return options;
    const q = query.trim().toLowerCase();
    return options.filter(
      (o) =>
        o.l.toLowerCase().includes(q) ||
        (o.r && o.r.toLowerCase().includes(q)),
    );
  }, [options, searchable, query]);

  return (
    <div ref={ref} className={`dd ${open ? 'open' : ''}`}>
      <button
        type="button"
        className="dd-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((o) => !o)}
      >
        <span className={`dd-val ${current ? '' : 'ph'}`}>
          {current ? current.l : placeholder}
        </span>
        <Ic name="chevron-down" />
      </button>
      {open && (
        <div className="dd-list" role="listbox">
          {searchable && (
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                position: 'sticky',
                top: -6,
                zIndex: 2,
                background: 'var(--card)',
                padding: '6px 4px 8px',
                borderBottom: '1px solid var(--line)',
                marginBottom: 4,
              }}
            >
              <div style={{ position: 'relative' }}>
                <span
                  style={{
                    position: 'absolute',
                    left: 10,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--muted)',
                    pointerEvents: 'none',
                    display: 'inline-flex',
                  }}
                >
                  <Ic name="search" />
                </span>
                <input
                  ref={searchInputRef}
                  type="text"
                  className="inp sm"
                  placeholder={searchPlaceholder}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  style={{ paddingLeft: 32, width: '100%' }}
                />
              </div>
            </div>
          )}
          {filteredOptions.length === 0 ? (
            <div
              className="muted small"
              style={{ padding: '10px 12px', textAlign: 'center' }}
            >
              No matching options
            </div>
          ) : (
            filteredOptions.map((o) => (
              <button
                key={o.v}
                type="button"
                className={`dd-opt ${o.v === value ? 'on' : ''}`}
                role="option"
                aria-selected={o.v === value}
                onClick={() => {
                  onChange(o.v);
                  setOpen(false);
                }}
              >
                <span>{o.l}</span>
                {o.r && <span className="r">{o.r}</span>}
                {o.v === value && (
                  <span className="ck">
                    <Ic name="check" />
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

