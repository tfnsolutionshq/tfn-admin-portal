import { useEffect, useState } from 'react';
import { useOverlay } from '@/app/providers/OverlayContext';
import { useToast } from '@/app/providers/ToastContext';
import type { WaitlistEntry } from '@/core/api/admissions.types';
import { useWaitlistQuery } from '@/hooks/queries';
import { admissionsService } from '@/services/admissions.service';
import { Ic } from '@/shared/components/Icon';
import { Av } from '@/shared/components/ui/Avatar';
import { DataTable, Pagination, SearchBox } from '@/shared/components/ui/DataTable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { Loader } from '@/shared/components/ui/Loader';
import { Card } from '@/shared/components/ui/PageHeader';
import { downloadCsv } from '@/shared/utils/csv';
import { fDY } from '@/shared/utils/format';
import { safeDate } from './generalHelpers';

export const WAITLIST_PER_PAGE = 10;

const ENV_LABELS: Record<string, string> = {
  inperson: 'In-person',
  remote: 'Remote',
};

const START_LABELS: Record<string, string> = {
  Beginner: 'New to this',
  Advanced: 'Already experienced',
  Unsure: 'Not sure yet',
};

function programmeOf(w: WaitlistEntry): string {
  return w.programme?.name || '—';
}

function startOf(w: WaitlistEntry): string {
  return w.starting_point ? START_LABELS[w.starting_point] || w.starting_point : '';
}

/** Spaced out with the code in brackets, or Excel shows +2348031234567 as 2.34803E+12. */
function csvPhone(phone: string | null): string {
  const m = /^\+234(\d{3})(\d{3})(\d{4})$/.exec(phone || '');
  return m ? `(+234) ${m[1]} ${m[2]} ${m[3]}` : phone || '';
}

const CSV_COLUMNS: [header: string, value: (w: WaitlistEntry) => string | null][] = [
  ['Name', (w) => w.name],
  ['Email', (w) => w.email],
  ['Phone', (w) => csvPhone(w.phone)],
  ['WhatsApp', (w) => csvPhone(w.whatsapp)],
  ['Programme', (w) => w.programme?.name ?? ''],
  ['Starting point', startOf],
  ['Environment', (w) => (w.environment ? environmentOf(w) : '')],
  ['Gender', (w) => w.gender],
  ['Date of birth', (w) => w.dob],
  ['State', (w) => w.state],
  ['Heard about us from', (w) => w.heard_about],
  ['Guardian', (w) => w.guardian_name],
  ['Guardian phone', (w) => csvPhone(w.guardian_phone)],
  ['Joined', (w) => (w.joined_at ? joinedOf(w) : '')],
];

function environmentOf(w: WaitlistEntry): string {
  return w.environment ? ENV_LABELS[w.environment] || w.environment : '—';
}

function joinedOf(w: WaitlistEntry): string {
  return w.joined_at ? fDY(safeDate(w.joined_at)) : '—';
}

function WaitlistDrawer({ entry: w }: { entry: WaitlistEntry }) {
  const rows: [label: string, value: string | null | undefined][] = [
    ['Programme', programmeOf(w)],
    ['Starting point', startOf(w)],
    ['Training environment', environmentOf(w)],
    ['Gender', w.gender],
    ['Date of birth', w.dob ? fDY(safeDate(w.dob)) : ''],
    ['State', w.state],
    ['Heard about us from', w.heard_about],
    ['Guardian', w.guardian_name],
    ['Guardian phone', w.guardian_phone],
    ['Joined', joinedOf(w)],
  ];

  return (
    <>
      <div className="dh">
        <Av name={w.name || 'Applicant'} size={42} />
        <div>
          <h3>{w.name || 'Applicant'}</h3>
          <small>{programmeOf(w)}</small>
        </div>
      </div>

      <div className="dsec">
        <h5>Contact</h5>
        <div className="kvl">
          {w.email && (
            <div>
              <dt>Email</dt>
              <dd>
                <a href={`mailto:${w.email}`}>{w.email}</a>
              </dd>
            </div>
          )}
          {w.phone && (
            <div>
              <dt>Phone</dt>
              <dd>
                <a href={`tel:${w.phone}`}>{w.phone}</a>
              </dd>
            </div>
          )}
          {w.whatsapp && (
            <div>
              <dt>WhatsApp</dt>
              <dd>{w.whatsapp}</dd>
            </div>
          )}
        </div>
      </div>

      <div className="dsec">
        <h5>Waitlist details</h5>
        <div className="kvl">
          {rows
            .filter(([, v]) => v && v !== '—')
            .map(([label, v]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{v}</dd>
              </div>
            ))}
        </div>
      </div>
    </>
  );
}

export function WaitlistTab() {
  const { openDrawer } = useOverlay();
  const { toast } = useToast();
  const [exporting, setExporting] = useState(false);
  const [query, setQuery] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const listQ = useWaitlistQuery({
    page,
    per_page: WAITLIST_PER_PAGE,
    q: debouncedQ || undefined,
  });

  const rows = listQ.data?.data || [];
  const meta = listQ.data?.meta;
  const total = meta?.total ?? rows.length;

  const handleExport = async () => {
    setExporting(true);
    try {
      const entries = await admissionsService.listAllWaitlist(query.trim() || undefined);
      if (!entries.length) {
        toast('There is nobody to export.');
        return;
      }
      const now = new Date();
      const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
        .map((n) => String(n).padStart(2, '0'))
        .join('-');
      downloadCsv(`tfn-waitlist-${day}.csv`, [
        CSV_COLUMNS.map(([header]) => header),
        ...entries.map((w) => CSV_COLUMNS.map(([, value]) => value(w))),
      ]);
      toast(`Exported ${entries.length} ${entries.length === 1 ? 'person' : 'people'}.`);
    } catch (err) {
      toast((err as Error)?.message || 'Unable to export the waitlist.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <div className="toolbar">
        <SearchBox
          value={query}
          onChange={(v) => {
            setQuery(v);
            setPage(1);
          }}
          placeholder="Search the waitlist"
        />
        <div className="row" style={{ gap: 12 }}>
          {!listQ.isError && (
            <span className="muted">
              {listQ.isLoading ? 'Loading…' : `${total} ${total === 1 ? 'person' : 'people'}`}
            </span>
          )}
          <button
            type="button"
            className="btn btn-line btn-sm"
            disabled={exporting || !total}
            onClick={handleExport}
          >
            <Ic name="download" />
            {exporting ? 'Exporting…' : 'Export CSV'}
          </button>
        </div>
      </div>

      {listQ.isError && (
        <div className="callout bad" style={{ marginBottom: 16 }}>
          <Ic name="circle-alert" />
          <span>{(listQ.error as Error)?.message || 'Unable to load the waitlist.'}</span>
          <button
            type="button"
            className="btn btn-line btn-sm"
            style={{ marginLeft: 'auto' }}
            onClick={() => listQ.refetch()}
          >
            Retry
          </button>
        </div>
      )}

      {listQ.isError && !rows.length ? null : (
        <Card title="People waiting for a place">
          {listQ.isLoading ? (
            <Loader label="Loading the waitlist…" />
          ) : rows.length ? (
            <>
              <DataTable
                rows={rows}
                rowKey={(w) => w.id}
                onRowClick={(w) =>
                  openDrawer('Waitlist applicant', () => <WaitlistDrawer entry={w} />)
                }
                cols={[
                  {
                    header: 'Applicant',
                    className: 'col-user',
                    render: (w) => (
                      <div className="pc">
                        <Av name={w.name || 'Applicant'} size={32} />
                        <span>
                          <b>{w.name || 'Applicant'}</b>
                          {w.email && <small>{w.email}</small>}
                        </span>
                      </div>
                    ),
                  },
                  { header: 'Programme', className: 'nowrap', render: programmeOf },
                  { header: 'Environment', className: 'nowrap', render: environmentOf },
                  { header: 'Phone', className: 'nowrap', render: (w) => w.phone || '—' },
                  { header: 'Joined', className: 'nowrap', render: joinedOf },
                ]}
              />
              <Pagination
                page={meta?.current_page ?? page}
                totalPages={Math.max(1, meta?.last_page ?? 1)}
                totalRows={total}
                perPage={meta?.per_page ?? WAITLIST_PER_PAGE}
                onPageChange={setPage}
              />
            </>
          ) : (
            <EmptyState
              title={debouncedQ ? 'No matches' : 'The waitlist is empty'}
              text={
                debouncedQ
                  ? 'Try a different name or email.'
                  : 'People who join the waitlist on the website appear here.'
              }
              icon="users"
            />
          )}
        </Card>
      )}
    </>
  );
}
