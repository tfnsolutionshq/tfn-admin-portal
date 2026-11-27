import { useEffect, useState } from 'react';
import { useOverlay } from '@/app/providers/OverlayContext';
import { useToast } from '@/app/providers/ToastContext';
import { ApiError } from '@/core/api';
import { formatRoleLabel } from '@/core/api/auth.types';
import type { InboxNote, InboxRequestItem, InboxRequestStatus } from '@/core/api/inbox.types';
import { RT } from '@/data/constants';
import {
  useAddInboxNoteMutation,
  useAssignInboxOwnerMutation,
  useChangeInboxStatusMutation,
  useInboxDetailQuery,
  useInboxListQuery,
  useInboxOwnersQuery,
  useRunInboxActionMutation,
} from '@/hooks/queries';
import { Ic } from '@/shared/components/Icon';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { DataTable, Pagination, SearchBox } from '@/shared/components/ui/DataTable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ChipsBar } from '@/shared/components/ui/TabsBar';
import { ago } from '@/shared/utils/format';
import { safeDate } from './generalHelpers';

const STATUS_LABELS: Record<string, string> = {
  new: 'New',
  in_progress: 'In progress',
  resolved: 'Resolved',
};

function normalizeStatusKey(status?: string): InboxRequestStatus {
  const s = (status || 'new').toLowerCase().replace(/\s+/g, '_');
  if (s === 'in_progress') return 'in_progress';
  if (s === 'resolved') return 'resolved';
  return 'new';
}

function displayStatus(status?: string): string {
  const key = normalizeStatusKey(status);
  return STATUS_LABELS[key] || status || 'New';
}

function requestTypeMeta(type?: string): [string, string] {
  const key = (type || 'contact').toLowerCase();
  if (RT[key]) return RT[key];
  return [key.charAt(0).toUpperCase() + key.slice(1), 'inbox'];
}

function senderName(r: InboxRequestItem): string {
  return r.from?.name || r.name || 'Unknown';
}

function senderEmail(r: InboxRequestItem): string {
  return r.from?.email || r.email || '';
}

function senderPhone(r: InboxRequestItem): string {
  return r.from?.phone || r.phone || '';
}

function ownerNameOf(r: InboxRequestItem): string | null {
  if (typeof r.owner === 'string' && r.owner.trim()) return r.owner;
  if (r.owner && typeof r.owner === 'object' && r.owner.name) return r.owner.name;
  if (r.owner_name) return r.owner_name;
  return null;
}

function ownerIdOf(r: InboxRequestItem): string {
  if (r.owner && typeof r.owner === 'object' && r.owner.id) return r.owner.id;
  if (r.owner_id) return r.owner_id;
  return '';
}

function noteAuthor(n: InboxNote): string {
  if (typeof n.author === 'string' && n.author.trim()) return n.author;
  if (n.author && typeof n.author === 'object' && n.author.name) return n.author.name;
  if (n.author_name) return n.author_name;
  if (n.user?.name) return n.user.name;
  return 'Staff';
}

function humanizeKey(k: string): string {
  return k
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/^\w/, (c) => c.toUpperCase());
}

const ACTIONS_BY_TYPE: Record<string, { label: string; action: string; cls: string; msg: string }[]> = {
  application: [
    {
      label: 'Approve and hold seat',
      action: 'approve',
      cls: 'btn-brand',
      msg: 'Approved. Seat held and applicant notified.',
    },
    {
      label: 'Decline',
      action: 'decline',
      cls: 'btn-line',
      msg: 'Application declined.',
    },
  ],
  scholarship: [
    {
      label: 'Send aptitude test',
      action: 'send-test',
      cls: 'btn-brand',
      msg: 'Aptitude test sent to the applicant.',
    },
    {
      label: 'Decline',
      action: 'decline',
      cls: 'btn-line',
      msg: 'Scholarship request declined.',
    },
  ],
  consultation: [
    {
      label: 'Mark proposal sent',
      action: 'mark-proposal-sent',
      cls: 'btn-brand',
      msg: 'Marked as proposal sent.',
    },
  ],
  proposal: [
    {
      label: 'Mark proposal sent',
      action: 'mark-proposal-sent',
      cls: 'btn-brand',
      msg: 'Marked as proposal sent.',
    },
  ],
  contact: [
    {
      label: 'Mark replied',
      action: 'mark-replied',
      cls: 'btn-brand',
      msg: 'Marked as replied.',
    },
  ],
  career: [
    {
      label: 'Shortlist',
      action: 'shortlist',
      cls: 'btn-brand',
      msg: 'Candidate shortlisted.',
    },
    {
      label: 'Reject',
      action: 'reject',
      cls: 'btn-line',
      msg: 'Candidate rejected.',
    },
  ],
  hub: [
    {
      label: 'Confirm booking',
      action: 'confirm',
      cls: 'btn-brand',
      msg: 'Booking confirmed.',
    },
    {
      label: 'Decline',
      action: 'decline',
      cls: 'btn-line',
      msg: 'Booking declined.',
    },
  ],
  kids: [
    {
      label: 'Add to holiday waitlist',
      action: 'waitlist',
      cls: 'btn-brand',
      msg: 'Added to the holiday waitlist.',
    },
  ],
};

function RequestDetailDrawer({
  reqId,
  initialItem,
}: {
  reqId: string;
  initialItem?: InboxRequestItem;
}) {
  const { toast } = useToast();
  const [noteInput, setNoteInput] = useState('');

  const detailQ = useInboxDetailQuery(reqId);
  const ownersQ = useInboxOwnersQuery(reqId);
  const assignOwnerMut = useAssignInboxOwnerMutation(reqId);
  const changeStatusMut = useChangeInboxStatusMutation(reqId);
  const addNoteMut = useAddInboxNoteMutation(reqId);
  const runActionMut = useRunInboxActionMutation(reqId);

  const r = detailQ.data || initialItem;

  if (detailQ.isLoading && !r) {
    return <p className="muted">Loading request details…</p>;
  }

  if (detailQ.isError && !r) {
    return (
      <div className="callout bad">
        <Ic name="circle-alert" />
        <span>{(detailQ.error as Error)?.message || 'Unable to load request details.'}</span>
      </div>
    );
  }

  if (!r) return null;

  const [typeLabel, typeIcon] = requestTypeMeta(r.type);
  const statusKey = normalizeStatusKey(r.status);
  const title = r.title || r.subject || `${typeLabel} request`;
  const email = senderEmail(r);
  const phone = senderPhone(r);
  const summary = r.summary || r.message || '';
  const detailsObj = r.details || r.payload || r.meta || null;
  const notes = Array.isArray(r.notes) ? r.notes : [];
  const owners = Array.isArray(ownersQ.data) ? ownersQ.data : [];
  const actions = ACTIONS_BY_TYPE[(r.type || '').toLowerCase()] || [];

  const detailEntries = detailsObj
    ? Object.entries(detailsObj).filter(
        ([, v]) => v !== null && v !== undefined && v !== '' && typeof v !== 'object',
      )
    : [];

  const handleStatusChange = async (st: string) => {
    try {
      await changeStatusMut.mutateAsync(st as InboxRequestStatus);
      toast(`Marked as ${STATUS_LABELS[st] || st}`);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to update status', 'circle-alert');
    }
  };

  const handleOwnerChange = async (nextId: string) => {
    try {
      await assignOwnerMut.mutateAsync(nextId || null);
      const chosen = owners.find((o) => o.id === nextId);
      toast(chosen ? `Assigned to ${chosen.name}` : 'Owner removed');
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to assign owner', 'circle-alert');
    }
  };

  const handleRunAction = async (action: string, successMsg: string) => {
    try {
      await runActionMut.mutateAsync({ action });
      toast(successMsg);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to complete action', 'circle-alert');
    }
  };

  const handleAddNote = async () => {
    const body = noteInput.trim();
    if (!body) return;
    try {
      await addNoteMut.mutateAsync(body);
      setNoteInput('');
      toast('Note added');
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to add note', 'circle-alert');
    }
  };

  return (
    <>
      <div className="dh">
        <span className="rt big">
          <Ic name={typeIcon} />
        </span>
        <div>
          <h3>{title}</h3>
          <small>
            {typeLabel} · received {ago(safeDate(r.created_at))}
          </small>
        </div>
        <Pill status={displayStatus(r.status)} />
      </div>

      <div className="dsec">
        <h5>From</h5>
        <p>
          <b>{senderName(r)}</b>
          {email && (
            <>
              <br />
              <a href={`mailto:${email}`}>{email}</a>
            </>
          )}
          {phone && (
            <>
              <br />
              {phone}
            </>
          )}
        </p>
      </div>

      {summary && (
        <div className="dsec">
          <h5>Summary</h5>
          <p>{summary}</p>
        </div>
      )}

      {detailEntries.length > 0 && (
        <div className="dsec">
          <h5>Request details</h5>
          <div className="kvl">
            {detailEntries.map(([k, v]) => (
              <div key={k}>
                <dt>{humanizeKey(k)}</dt>
                <dd>{String(v)}</dd>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="dsec">
        <h5>Status</h5>
        <ChipsBar
          chips={[
            { id: 'new', label: 'New' },
            { id: 'in_progress', label: 'In progress' },
            { id: 'resolved', label: 'Resolved' },
          ]}
          active={statusKey}
          onChange={handleStatusChange}
        />
      </div>

      <div className="dsec">
        <h5>Owner</h5>
        <CustomDropdown
          value={ownerIdOf(r)}
          options={[
            { v: '', l: 'Unassigned' },
            ...owners.map((u) => ({
              v: u.id,
              l: u.name,
              r: u.role || (u.roles?.length ? formatRoleLabel(u.roles) : undefined),
            })),
          ]}
          onChange={handleOwnerChange}
          placeholder={ownersQ.isLoading ? 'Loading staff…' : 'Assign an owner'}
        />
      </div>

      <div className="dsec">
        <h5>Actions</h5>
        <div className="row">
          {actions.map((act) => (
            <button
              key={act.action}
              type="button"
              className={`btn ${act.cls} btn-sm`}
              disabled={runActionMut.isPending}
              onClick={() => handleRunAction(act.action, act.msg)}
            >
              {act.label}
            </button>
          ))}
          {email && (
            <a className="btn btn-line btn-sm" href={`mailto:${email}`}>
              <Ic name="mail" />
              Reply by email
            </a>
          )}
        </div>
      </div>

      <div className="dsec">
        <h5>Internal notes</h5>
        {notes.length ? (
          notes.map((n, idx) => (
            <div key={n.id || idx} className="note">
              <b>{noteAuthor(n)}</b>
              {n.created_at && <small> {ago(safeDate(n.created_at))}</small>}
              <p>{n.body || n.text || ''}</p>
            </div>
          ))
        ) : (
          <p className="muted" style={{ marginBottom: 8 }}>
            No notes yet.
          </p>
        )}
        <div className="reply-box">
          <input
            className="inp sm"
            placeholder="Add a note for your team"
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddNote();
              }
            }}
            disabled={addNoteMut.isPending}
            aria-label="Add a note"
          />
          <button
            type="button"
            className="btn btn-line btn-sm"
            disabled={addNoteMut.isPending || !noteInput.trim()}
            onClick={handleAddNote}
          >
            {addNoteMut.isPending ? 'Adding…' : 'Add'}
          </button>
        </div>
      </div>
    </>
  );
}

export function InboxPage() {
  const { openDrawer } = useOverlay();

  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [page, setPage] = useState(1);
  const perPage = 15;

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const listQ = useInboxListQuery({
    page,
    per_page: perPage,
    q: debouncedQuery || undefined,
    type: typeFilter === 'all' ? undefined : typeFilter,
    status: statusFilter === 'all' ? undefined : statusFilter,
    sort: '-created_at',
  });

  const rows = listQ.data?.data || [];
  const meta = listQ.data?.meta;
  const totalPages = Math.max(1, meta?.last_page ?? 1);
  const totalRows = meta?.total ?? rows.length;
  const currentPage = meta?.current_page ?? page;

  return (
    <>
      <PageHeader
        title="Inbox"
        sub="Every application, enquiry, proposal and booking request in one place."
      />

      <ChipsBar
        chips={[
          { id: 'all', label: 'All' },
          ...Object.entries(RT).map(([k, v]) => ({
            id: k,
            label: v[0],
          })),
        ]}
        active={typeFilter}
        onChange={(f) => {
          setTypeFilter(f);
          setPage(1);
        }}
      />

      <ChipsBar
        chips={[
          { id: 'all', label: 'All statuses' },
          { id: 'new', label: 'New' },
          { id: 'in_progress', label: 'In progress' },
          { id: 'resolved', label: 'Resolved' },
        ]}
        active={statusFilter}
        onChange={(s) => {
          setStatusFilter(s);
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
          placeholder="Search requests"
        />
        <span className="muted">
          {listQ.isLoading ? 'Loading…' : `${totalRows} request${totalRows === 1 ? '' : 's'}`}
        </span>
      </div>

      {listQ.isError && (
        <div className="callout bad" style={{ marginBottom: 16 }}>
          <Ic name="circle-alert" />
          <span>{(listQ.error as Error)?.message || 'Unable to load inbox requests.'}</span>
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

      <Card>
        {listQ.isLoading ? (
          <p className="muted">Loading requests…</p>
        ) : rows.length ? (
          <>
            <DataTable
              rows={rows}
              rowKey={(r) => r.id}
              onRowClick={(r) =>
                openDrawer('Request', () => <RequestDetailDrawer reqId={r.id} initialItem={r} />)
              }
              emptyTitle="No requests match"
              emptyText="Try a different filter or search."
              cols={[
                {
                  header: 'Request',
                  className: 'col-title',
                  render: (r) => {
                    const [typeLabel, typeIcon] = requestTypeMeta(r.type);
                    const title = r.title || r.subject || `${typeLabel} request`;
                    const urgent = Boolean(r.urgent || r.is_urgent);
                    return (
                      <>
                        <span className="rt">
                          <Ic name={typeIcon} />
                        </span>
                        <b>{title}</b>
                        {urgent && (
                          <>
                            {' '}
                            <Pill status="Urgent" />
                          </>
                        )}
                        <small className="sub">{senderName(r)}</small>
                      </>
                    );
                  },
                },
                {
                  header: 'Type',
                  className: 'nowrap',
                  render: (r) => requestTypeMeta(r.type)[0],
                },
                {
                  header: 'Status',
                  className: 'nowrap',
                  render: (r) => <Pill status={displayStatus(r.status)} />,
                },
                {
                  header: 'Owner',
                  className: 'nowrap',
                  render: (r) => {
                    const name = ownerNameOf(r);
                    return name || <span className="muted">Unassigned</span>;
                  },
                },
                {
                  header: 'Received',
                  className: 'nowrap',
                  render: (r) => ago(safeDate(r.created_at)),
                },
              ]}
            />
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
            title="No requests match"
            text="Try a different filter or search."
            icon="inbox"
          />
        )}
      </Card>
    </>
  );
}
