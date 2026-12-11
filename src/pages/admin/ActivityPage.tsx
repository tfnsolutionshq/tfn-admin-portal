import { useEffect, useState } from 'react';
import { ACTIVITY_KINDS } from '@/core/api/general.types';
import { useActivityLogQuery } from '@/hooks/queries';
import { Ic } from '@/shared/components/Icon';
import { Pagination, SearchBox } from '@/shared/components/ui/DataTable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { Loader } from '@/shared/components/ui/Loader';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { ChipsBar } from '@/shared/components/ui/TabsBar';
import { ago } from '@/shared/utils/format';
import { activityActorName, activityText, iconForKind, safeDate } from './generalHelpers';

export function ActivityPage() {
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [page, setPage] = useState(1);
  const perPage = 10;

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const activityQ = useActivityLogQuery({
    page,
    per_page: perPage,
    q: debouncedQuery || undefined,
    kind: filter === 'all' ? undefined : filter,
    sort: '-created_at',
  });

  const rows = activityQ.data?.data || [];
  const meta = activityQ.data?.meta;
  const totalPages = Math.max(1, meta?.last_page ?? 1);
  const totalRows = meta?.total ?? rows.length;
  const currentPage = meta?.current_page ?? page;

  return (
    <>
      <PageHeader
        title="Activity"
        sub="Everything happening in the system, newest first."
      />

      <ChipsBar
        chips={[
          { id: 'all', label: 'All' },
          ...ACTIVITY_KINDS.map((k) => ({ id: k, label: k[0].toUpperCase() + k.slice(1) })),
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

      {activityQ.isError && (
        <div className="callout bad" style={{ marginBottom: 16 }}>
          <Ic name="circle-alert" />
          <span>{(activityQ.error as Error)?.message || 'Unable to load activity log.'}</span>
          <button
            type="button"
            className="btn btn-line btn-sm"
            style={{ marginLeft: 'auto' }}
            onClick={() => activityQ.refetch()}
          >
            Retry
          </button>
        </div>
      )}

      <Card>
        {activityQ.isLoading ? (
          <Loader label="Loading activity…" />
        ) : rows.length ? (
          <>
            <ul className="feed big">
              {rows.map((a) => (
                <li key={a.id}>
                  <Ic name={a.icon || iconForKind(a.kind)} />
                  <span>
                    <b>{activityActorName(a)}</b> {activityText(a)}
                    <small>
                      {ago(safeDate(a.created_at))}
                      {a.kind ? ` · ${a.kind}` : ''}
                    </small>
                  </span>
                </li>
              ))}
            </ul>
            <Pagination
              page={currentPage}
              totalPages={totalPages}
              totalRows={totalRows}
              perPage={meta?.per_page ?? perPage}
              onPageChange={setPage}
            />
          </>
        ) : (
          <EmptyState
            title="No activity found"
            text="Try clearing your search or selecting another category."
            icon="activity"
          />
        )}
      </Card>
    </>
  );
}
