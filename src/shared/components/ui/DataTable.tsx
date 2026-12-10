import React from 'react';
import { Ic } from '../Icon';
import { EmptyState } from './EmptyState';

export interface TableCol<T> {
  header: string;
  className?: string;
  render: (row: T) => React.ReactNode;
}

export function DataTable<T>({
  cols,
  rows,
  rowKey,
  onRowClick,
  emptyTitle = 'Nothing here yet',
  emptyText = '',
  emptyIcon = 'inbox',
}: {
  cols: TableCol<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  emptyTitle?: string;
  emptyText?: string;
  emptyIcon?: string;
}) {
  if (!rows.length) {
    return <EmptyState title={emptyTitle} text={emptyText} icon={emptyIcon} />;
  }
  return (
    <div className="tw">
      <table className="tbl">
        <thead>
          <tr>
            {cols.map((c, i) => (
              <th key={i} className={c.className}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={rowKey(r)}
              className={onRowClick ? 'clk' : undefined}
              onClick={onRowClick ? () => onRowClick(r) : undefined}
            >
              {cols.map((c, i) => (
                <td key={i} className={c.className}>
                  {c.render(r)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SearchBox({
  value,
  onChange,
  placeholder = 'Search',
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="search">
      <Ic name="search" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
      />
    </label>
  );
}

export function Pagination({
  page,
  totalPages,
  totalRows,
  perPage,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  totalRows: number;
  perPage: number;
  onPageChange: (p: number) => void;
}) {
  if (totalRows <= 0) return null;
  const safeTotalPages = Math.max(1, totalPages);
  const start = (page - 1) * perPage + 1;
  const end = Math.min(page * perPage, totalRows);
  return (
    <div className="pager">
      <span>
        Showing {start}–{end} of {totalRows}
      </span>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
        <button
          type="button"
          className="btn btn-line btn-sm"
          aria-label="Previous page"
          title="Previous page"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          style={{ padding: '5px 8px' }}
        >
          <Ic name="chevron-left" />
        </button>
        <span style={{ fontSize: 12.5, padding: '0 6px', color: 'var(--muted)' }}>
          {page} / {safeTotalPages}
        </span>
        <button
          type="button"
          className="btn btn-line btn-sm"
          aria-label="Next page"
          title="Next page"
          disabled={page >= safeTotalPages}
          onClick={() => onPageChange(page + 1)}
          style={{ padding: '5px 8px' }}
        >
          <Ic name="chevron-right" />
        </button>
      </div>
    </div>
  );
}

