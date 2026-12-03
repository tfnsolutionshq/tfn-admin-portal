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
  useInboxDetailQuery,
  useInboxListQuery,
  useInboxOwnersQuery,
  useRunInboxActionMutation,
} from '@/hooks/queries';
import { Ic } from '@/shared/components/Icon';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { DataTable, Pagination, SearchBox } from '@/shared/components/ui/DataTable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { Loader } from '@/shared/components/ui/Loader';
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

interface InboxActionDef {
  label: string;
  pendingLabel: string;
  action: string;
  cls: string;
  msg: string;
  /** True when this action is only valid while the request is still 'new' (untouched) */
  onlyWhenNew: boolean;
  /** True when performing this action resolves/closes out all other workflow actions on the request */
  closesAll?: boolean;
}

const ACTIONS_BY_TYPE: Record<string, InboxActionDef[]> = {
  application: [
    {
      label: 'Approve and hold seat',
      pendingLabel: 'Approving…',
      action: 'approve',
      cls: 'btn-brand',
      msg: 'Approved. Seat held and applicant notified.',
      onlyWhenNew: true,
      closesAll: true,
    },
    {
      label: 'Decline',
      pendingLabel: 'Declining…',
      action: 'decline',
      cls: 'btn-line',
      msg: 'Application declined.',
      onlyWhenNew: true,
      closesAll: true,
    },
  ],
  scholarship: [
    {
      label: 'Send aptitude test',
      pendingLabel: 'Sending…',
      action: 'send-test',
      cls: 'btn-brand',
      msg: 'Aptitude test sent to the applicant.',
      onlyWhenNew: true,
    },
    {
      label: 'Decline',
      pendingLabel: 'Declining…',
      action: 'decline',
      cls: 'btn-line',
      msg: 'Scholarship request declined.',
      onlyWhenNew: false,
      closesAll: true,
    },
  ],
  consultation: [
    {
      label: 'Mark proposal sent',
      pendingLabel: 'Updating…',
      action: 'mark-proposal-sent',
      cls: 'btn-brand',
      msg: 'Marked as proposal sent.',
      onlyWhenNew: true,
      closesAll: true,
    },
  ],
  proposal: [
    {
      label: 'Mark proposal sent',
      pendingLabel: 'Updating…',
      action: 'mark-proposal-sent',
      cls: 'btn-brand',
      msg: 'Marked as proposal sent.',
      onlyWhenNew: true,
      closesAll: true,
    },
  ],
  contact: [
    {
      label: 'Mark replied',
      pendingLabel: 'Updating…',
      action: 'mark-replied',
      cls: 'btn-brand',
      msg: 'Marked as replied.',
      onlyWhenNew: true,
      closesAll: true,
    },
  ],
  career: [
    {
      label: 'Shortlist',
      pendingLabel: 'Shortlisting…',
      action: 'shortlist',
      cls: 'btn-brand',
      msg: 'Candidate shortlisted.',
      onlyWhenNew: true,
    },
    {
      label: 'Reject',
      pendingLabel: 'Rejecting…',
      action: 'reject',
      cls: 'btn-line',
      msg: 'Candidate rejected.',
      onlyWhenNew: false,
      closesAll: true,
    },
  ],
  hub: [
    {
      label: 'Confirm booking',
      pendingLabel: 'Confirming…',
      action: 'confirm',
      cls: 'btn-brand',
      msg: 'Booking confirmed.',
      onlyWhenNew: true,
      closesAll: true,
    },
    {
      label: 'Decline',
      pendingLabel: 'Declining…',
      action: 'decline',
      cls: 'btn-line',
      msg: 'Booking declined.',
      onlyWhenNew: true,
      closesAll: true,
    },
  ],
  kids: [
    {
      label: 'Add to holiday waitlist',
      pendingLabel: 'Adding…',
      action: 'waitlist',
      cls: 'btn-brand',
      msg: 'Added to the holiday waitlist.',
      onlyWhenNew: true,
      closesAll: true,
    },
  ],
};

function getAvailableActions(
  r: InboxRequestItem,
  completedActions: Set<string>,
  allClosedInSession: boolean,
): InboxActionDef[] {
  if (allClosedInSession) return [];

  const statusKey = normalizeStatusKey(r.status);
  if (statusKey === 'resolved') return [];

  const typeKey = (r.type || '').toLowerCase();
  const defs = ACTIONS_BY_TYPE[typeKey] || [];

  const takenSet = new Set<string>(completedActions);
  if (Array.isArray(r.actions_taken)) {
    for (const a of r.actions_taken) {
      if (typeof a === 'string') takenSet.add(a);
    }
  }
  if (typeof r.action_taken === 'string' && r.action_taken) takenSet.add(r.action_taken);
  if (typeof r.last_action === 'string' && r.last_action) takenSet.add(r.last_action);

  const backendAllowed = Array.isArray(r.available_actions)
    ? new Set(r.available_actions)
    : null;

  return defs.filter((act) => {
    if (backendAllowed && !backendAllowed.has(act.action)) return false;
    if (takenSet.has(act.action)) return false;
    if (act.onlyWhenNew && statusKey !== 'new') return false;
    return true;
  });
}

function RequestDetailDrawer({ reqId }: { reqId: string }) {
  const { toast } = useToast();
  const [noteInput, setNoteInput] = useState('');
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [completedActions, setCompletedActions] = useState<Set<string>>(() => new Set());
  const [allClosedInSession, setAllClosedInSession] = useState(false);

  useEffect(() => {
    setCompletedActions(new Set());
    setAllClosedInSession(false);
    setPendingAction(null);
  }, [reqId]);

  const detailQ = useInboxDetailQuery(reqId);
  const ownersQ = useInboxOwnersQuery(reqId);
  const assignOwnerMut = useAssignInboxOwnerMutation(reqId);
  const addNoteMut = useAddInboxNoteMutation(reqId);
  const runActionMut = useRunInboxActionMutation(reqId);

  if (detailQ.isLoading) {
    return <Loader label="Loading request details…" />;
  }

  if (detailQ.isError) {
    return (
      <div className="callout bad">
        <Ic name="circle-alert" />
        <span>{(detailQ.error as Error)?.message || 'Unable to load request details.'}</span>
        <button
          type="button"
          className="btn btn-line btn-sm"
          style={{ marginLeft: 'auto' }}
          onClick={() => detailQ.refetch()}
        >
          Retry
        </button>
      </div>
    );
  }

  const r = detailQ.data;
  if (!r) return null;

  const [typeLabel, typeIcon] = requestTypeMeta(r.type);
  const title = r.title || r.subject || `${typeLabel} request`;
  const email = senderEmail(r);
  const phone = senderPhone(r);
  const summary = r.summary || r.message || '';
  const detailsObj = r.details || r.payload || r.meta || null;
  const notes = Array.isArray(r.notes) ? r.notes : [];
  const rawOwners = ownersQ.data as unknown;
  const owners = Array.isArray(rawOwners)
    ? rawOwners
    : rawOwners && typeof rawOwners === 'object'
    ? ((rawOwners as Record<string, unknown>).owners as typeof ownersQ.data) ||
      ((rawOwners as Record<string, unknown>).items as typeof ownersQ.data) ||
      ((rawOwners as Record<string, unknown>).data as typeof ownersQ.data) ||
      []
    : [];
  const actions = getAvailableActions(r, completedActions, allClosedInSession);

  const detailEntries = detailsObj
    ? Object.entries(detailsObj).filter(
        ([, v]) => v !== null && v !== undefined && v !== '' && typeof v !== 'object',
      )
    : [];

  const handleOwnerChange = async (nextId: string) => {
    try {
      await assignOwnerMut.mutateAsync(nextId || null);
      const chosen = owners.find((o) => o.id === nextId);
      toast(chosen ? `Assigned to ${chosen.name}` : 'Owner removed');
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to assign owner', 'circle-alert');
    }
  };

  const handleRunAction = async (act: InboxActionDef) => {
    setPendingAction(act.action);
    try {
      await runActionMut.mutateAsync({ action: act.action });
      setCompletedActions((prev) => {
        const next = new Set(prev);
        next.add(act.action);
        return next;
      });
      if (act.closesAll) {
        setAllClosedInSession(true);
      }
      toast(act.msg);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to complete action', 'circle-alert');
    } finally {
      setPendingAction(null);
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
        <Pill status={displayStatus(r.status)} />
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
        {actions.length > 0 || email ? (
          <div className="row">
            {actions.map((act) => (
              <button
                key={act.action}
                type="button"
                className={`btn ${act.cls} btn-sm`}
                disabled={runActionMut.isPending}
                onClick={() => handleRunAction(act)}
              >
                {pendingAction === act.action ? act.pendingLabel : act.label}
              </button>
            ))}
            {email && (
              <a className="btn btn-line btn-sm" href={`mailto:${email}`}>
                <Ic name="mail" />
                Reply by email
              </a>
            )}
          </div>
        ) : (
          <p className="muted small">All actions completed for this request.</p>
        )}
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
          <Loader label="Loading requests…" />
        ) : rows.length ? (
          <>
            <DataTable
              rows={rows}
              rowKey={(r) => r.id}
              onRowClick={(r) =>
                openDrawer('Request', () => <RequestDetailDrawer reqId={r.id} />)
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
