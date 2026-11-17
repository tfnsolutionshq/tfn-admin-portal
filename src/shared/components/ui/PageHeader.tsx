import React from 'react';
import { Link } from 'react-router-dom';
import { Ic } from '../Icon';

export interface Crumb {
  label: string;
  to?: string;
}

export function PageHeader({
  title,
  sub,
  actions,
  crumbs,
}: {
  title: string;
  sub?: string;
  actions?: React.ReactNode;
  crumbs?: Crumb[];
}) {
  return (
    <div className="phd">
      <div>
        {crumbs && crumbs.length > 0 && (
          <nav className="crumbs" aria-label="Breadcrumb">
            {crumbs.map((c, i) => (
              <React.Fragment key={c.label}>
                {i > 0 && <Ic name="chevron-right" />}
                {c.to ? <Link to={c.to}>{c.label}</Link> : <span>{c.label}</span>}
              </React.Fragment>
            ))}
          </nav>
        )}
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {actions && <div className="pha">{actions}</div>}
    </div>
  );
}

export function Card({
  title,
  right,
  children,
  className = '',
}: {
  title?: React.ReactNode;
  right?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`card ${className}`}>
      {(title || right) && (
        <div className="ch">
          <h3>{title}</h3>
          {right && <div className="row">{right}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function Bar({ pct, tone = '' }: { pct: number; tone?: '' | 'warn' }) {
  return (
    <span className={`bar ${tone}`}>
      <i style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
    </span>
  );
}

