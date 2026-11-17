import { useState } from 'react';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { Ic } from '@/shared/components/Icon';
import { Pagination, SearchBox } from '@/shared/components/ui/DataTable';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { ChipsBar } from '@/shared/components/ui/TabsBar';
import { ago } from '@/shared/utils/format';

export function ActivityPage() {
  const { db } = usePlatformData();
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const kinds = Array.from(new Set(db.activity.map((a) => a.kind)));
  const q = query.trim().toLowerCase();
  const rows = db.activity
    .filter((a) => filter === 'all' || a.kind === filter)
    .filter((a) => !q || `${a.actor} ${a.text}`.toLowerCase().includes(q));

  const perPage = 14;
  const totalPages = Math.max(1, Math.ceil(rows.length / perPage));
  const safePage = Math.min(page, totalPages);
  const pageRows = rows.slice((safePage - 1) * perPage, safePage * perPage);

  return (
    <>
      <PageHeader
        title="Activity"
        sub="Everything happening in the system, newest first."
      />

      <ChipsBar
        chips={[
          { id: 'all', label: 'All' },
          ...kinds.map((k) => ({ id: k, label: k[0].toUpperCase() + k.slice(1) })),
        ]}
        active={filter}
        onChange={(f) => {
          setFilter(f);
          setPage(1);
        }}
      />

      <div className="toolbar">
        <SearchBox
          value={query}
          onChange={(v) => {
            setQuery(v);
            setPage(1);
          }}
          placeholder="Search activity"
        />
      </div>

      <Card>
        <ul className="feed big">
          {pageRows.map((a) => (
            <li key={a.id}>
              <Ic name={a.ic} />
              <span>
                <b>{a.actor}</b> {a.text}
                <small>
                  {ago(a.at)} · {a.kind}
                </small>
              </span>
            </li>
          ))}
        </ul>
        <Pagination
          page={safePage}
          totalPages={totalPages}
          totalRows={rows.length}
          perPage={perPage}
          onPageChange={setPage}
        />
      </Card>
    </>
  );
}

