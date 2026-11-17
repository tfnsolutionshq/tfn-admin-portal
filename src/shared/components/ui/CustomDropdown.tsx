import { useEffect, useRef, useState } from 'react';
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
}: {
  value: string;
  options: DropdownOption[];
  onChange: (v: string) => void;
  placeholder?: string;
  ariaLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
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
          {options.map((o) => (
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
          ))}
        </div>
      )}
    </div>
  );
}

