import type { CSSProperties } from 'react';

export type LoaderSize = 'sm' | 'md' | 'lg';

interface LoaderProps {
  label?: string;
  size?: LoaderSize;
  /** Render centered with generous vertical padding (for cards, drawers, sections) */
  centered?: boolean;
  /** Fill the viewport height (for auth/route hydration) */
  fullScreen?: boolean;
  /** Compact inline layout (for popovers or toolbars) */
  inline?: boolean;
  style?: CSSProperties;
}

export function Loader({
  label,
  size = 'md',
  centered = true,
  fullScreen = false,
  inline = false,
  style,
}: LoaderProps) {
  const modeClass = fullScreen
    ? 'tfn-loader-full'
    : inline
    ? 'tfn-loader-inline'
    : centered
    ? 'tfn-loader-center'
    : 'tfn-loader-block';

  return (
    <div
      className={`tfn-loader ${modeClass} tfn-loader-${size}`}
      role="status"
      aria-live="polite"
      style={style}
    >
      <span className="tfn-spinner" aria-hidden="true">
        <span className="tfn-spinner-ring" />
        <span className="tfn-spinner-arc" />
        <span className="tfn-spinner-dot" />
      </span>
      {label && <span className="tfn-loader-label">{label}</span>}
    </div>
  );
}
