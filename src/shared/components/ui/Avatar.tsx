import { avColor, initials } from '@/shared/utils/format';

export function Av({ name, size = 36 }: { name: string; size?: number }) {
  return (
    <span
      className="av"
      style={{ '--s': `${size}px`, background: avColor(name) } as React.CSSProperties}
    >
      {initials(name)}
    </span>
  );
}

