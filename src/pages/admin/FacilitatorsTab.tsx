import { useEffect, useMemo, useState } from 'react';
import { useOverlay } from '@/app/providers/OverlayContext';
import { useToast } from '@/app/providers/ToastContext';
import { ApiError } from '@/core/api';
import type {
  FacilitatorAssignRole,
  FacilitatorCohortAssignment,
  FacilitatorItem,
} from '@/core/api/people.types';
import {
  useActivateFacilitatorMutation,
  useAssignFacilitatorToCohortMutation,
  useCohortsListQuery,
  useDeactivateFacilitatorMutation,
  useFacilitatorDetailQuery,
  useFacilitatorsListQuery,
  useInviteFacilitatorMutation,
  useResendFacilitatorInviteMutation,
  useUnassignFacilitatorMutation,
} from '@/hooks/queries';
import { Ic } from '@/shared/components/Icon';
import { Av } from '@/shared/components/ui/Avatar';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { DataTable, Pagination, SearchBox } from '@/shared/components/ui/DataTable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { Loader } from '@/shared/components/ui/Loader';
import { Card } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ChipsBar } from '@/shared/components/ui/TabsBar';
import { ago, fD } from '@/shared/utils/format';
import { safeDate } from './generalHelpers';

/* ===== Normalization Helpers ===== */

const ROLE_LABELS: Record<string, string> = {
  lead: 'Lead',
  co_facilitator: 'Co-facilitator',
  assistant: 'Assistant',
  mentor: 'Mentor',
};

function isFacilitatorActive(f: FacilitatorItem): boolean {
  if (typeof f.is_active === 'boolean') return f.is_active;
  return (f.status || 'active').toLowerCase() !== 'deactivated';
}

function facilitatorStatusLabel(f: FacilitatorItem): string {
  return isFacilitatorActive(f) ? 'Active' : 'Deactivated';
}

function assignmentsOf(f: FacilitatorItem): FacilitatorCohortAssignment[] {
  if (Array.isArray(f.cohorts)) return f.cohorts;
  if (Array.isArray(f.assignments)) return f.assignments;
  return [];
}

function assignmentCohortId(a: FacilitatorCohortAssignment): string {
  return a.cohort_id || a.cohort?.id || a.id;
}

function assignmentCohortName(a: FacilitatorCohortAssignment): string {
  return a.cohort?.name || a.name || 'Cohort';
}

function assignmentRoleLabel(a: FacilitatorCohortAssignment): string {
  const raw = (a.role || a.pivot?.role || 'lead').toLowerCase().replace(/[\s-]+/g, '_');
  return ROLE_LABELS[raw] || a.role || a.pivot?.role || 'Facilitator';
}

function assignmentStudentsCount(a: FacilitatorCohortAssignment): number | null {
  const n =
    a.seats_taken ??
    a.enrolled_count ??
    a.members_count ??
    a.cohort?.seats_taken ??
    a.cohort?.enrolled_count ??
    a.cohort?.members_count;
  return typeof n === 'number' && !Number.isNaN(n) ? n : null;
}

function skillsOf(f: FacilitatorItem): string[] {
  if (Array.isArray(f.skills) && f.skills.length) return f.skills;
  if (Array.isArray(f.expertise) && f.expertise.length) return f.expertise;
  if (typeof f.expertise === 'string' && f.expertise.trim()) {
    return f.expertise
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

/* ===== Modals ===== */

export function InviteFacilitatorModal() {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const inviteMut = useInviteFacilitatorMutation();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [errMsg, setErrMsg] = useState('');
  const [fieldErrs, setFieldErrs] = useState<Record<string, string[]>>({});

  const handleSubmit = async () => {
    setErrMsg('');
    setFieldErrs({});

    const nextErrs: Record<string, string[]> = {};
    if (!name.trim()) nextErrs.name = ['Enter the facilitator’s full name.'];
    if (!email.trim()) nextErrs.email = ['Enter an email address.'];
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrs.email = ['Enter a valid email address.'];
    }
    if (Object.keys(nextErrs).length) {
      setFieldErrs(nextErrs);
      return;
    }

    try {
      await inviteMut.mutateAsync({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
      });
      closeOverlays();
      toast(`Invitation sent to ${email.trim()}`, 'mail');
    } catch (err) {
      if (err instanceof ApiError) {
        setErrMsg(err.message);
        setFieldErrs(err.errors);
      } else {
        setErrMsg('Unable to invite facilitator right now.');
      }
    }
  };

  return (
    <>
      {errMsg && (
        <div className="callout bad" style={{ marginBottom: 14 }}>
          <Ic name="circle-alert" />
          <span>{errMsg}</span>
        </div>
      )}

      <div className="fgrid">
        <div className="fld">
          <label htmlFor="fac-name">Full name</label>
          <input
            id="fac-name"
            className="inp"
            placeholder="e.g. Tunde Bello"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={inviteMut.isPending}
            autoFocus
          />
          {fieldErrs.name?.[0] && <span className="emsg">{fieldErrs.name[0]}</span>}
        </div>

        <div className="fld">
          <label htmlFor="fac-email">Email address</label>
          <input
            id="fac-email"
            type="email"
            className="inp"
            placeholder="e.g. tunde.bello@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={inviteMut.isPending}
          />
          {fieldErrs.email?.[0] && <span className="emsg">{fieldErrs.email[0]}</span>}
        </div>

        <div className="fld">
          <label htmlFor="fac-phone">Phone number</label>
          <input
            id="fac-phone"
            className="inp"
            placeholder="e.g. 08031234567"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            disabled={inviteMut.isPending}
          />
          {fieldErrs.phone?.[0] && <span className="emsg">{fieldErrs.phone[0]}</span>}
        </div>
      </div>

      <div className="callout" style={{ marginTop: 12 }}>
        <Ic name="mail" />
        <span>
          They will receive an email invitation to set up their facilitator account and access
          assigned cohorts.
        </span>
      </div>

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          onClick={closeOverlays}
          disabled={inviteMut.isPending}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          onClick={handleSubmit}
          disabled={inviteMut.isPending}
        >
          {inviteMut.isPending ? 'Sending…' : 'Send invitation'}
        </button>
      </div>
    </>
  );
}

function AssignFacilitatorCohortModal({ facilitator }: { facilitator: FacilitatorItem }) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const cohortsQ = useCohortsListQuery({ per_page: 100, sort: 'name' });
  const assignMut = useAssignFacilitatorToCohortMutation();

  const assignedIds = useMemo(
    () => new Set(assignmentsOf(facilitator).map(assignmentCohortId)),
    [facilitator],
  );

  const availableCohorts = useMemo(
    () =>
      (cohortsQ.data?.data || []).filter((c) => {
        if (assignedIds.has(c.id)) return false;
        return (c.status || '').toLowerCase() !== 'completed';
      }),
    [cohortsQ.data, assignedIds],
  );

  const [cohortId, setCohortId] = useState('');
  const [role, setRole] = useState<FacilitatorAssignRole>('lead');
  const [errMsg, setErrMsg] = useState('');
  const [fieldErrs, setFieldErrs] = useState<Record<string, string[]>>({});

  const handleAssign = async () => {
    setErrMsg('');
    setFieldErrs({});
    if (!cohortId) {
      setFieldErrs({ cohort_id: ['Choose a cohort.'] });
      return;
    }

    try {
      await assignMut.mutateAsync({
        facilitatorId: facilitator.id,
        payload: { cohort_id: cohortId, role },
      });
      const chosen = availableCohorts.find((c) => c.id === cohortId);
      closeOverlays();
      toast(chosen ? `Assigned to ${chosen.name}` : 'Assigned to cohort');
    } catch (err) {
      if (err instanceof ApiError) {
        setErrMsg(err.message);
        setFieldErrs(err.errors);
      } else {
        setErrMsg('Unable to assign facilitator right now.');
      }
    }
  };

  return (
    <>
      <div className="pc big">
        <Av name={facilitator.name} size={42} />
        <span>
          <b>{facilitator.name}</b>
          <small>{facilitator.email}</small>
        </span>
      </div>

      {errMsg && (
        <div className="callout bad" style={{ marginBottom: 14 }}>
          <Ic name="circle-alert" />
          <span>{errMsg}</span>
        </div>
      )}

      {cohortsQ.isError && (
        <div className="callout warn" style={{ marginBottom: 14 }}>
          <Ic name="circle-alert" />
          <span>Unable to load cohorts list.</span>
          <button
            type="button"
            className="btn btn-line btn-sm"
            style={{ marginLeft: 'auto' }}
            onClick={() => cohortsQ.refetch()}
          >
            Retry
          </button>
        </div>
      )}

      {cohortsQ.isLoading ? (
        <Loader label="Loading cohorts…" />
      ) : availableCohorts.length === 0 ? (
        <div className="callout">
          <Ic name="info" />
          <span>No unassigned active cohorts are available.</span>
        </div>
      ) : (
        <>
          <div className="fld">
            <label>Cohort</label>
            <CustomDropdown
              value={cohortId}
              options={availableCohorts.map((c) => ({
                v: c.id,
                l: c.name,
                r: c.status ? c.status.charAt(0).toUpperCase() + c.status.slice(1) : undefined,
              }))}
              onChange={(v) => {
                setCohortId(v);
                if (fieldErrs.cohort_id) setFieldErrs({});
              }}
              placeholder="Choose a cohort"
            />
            {fieldErrs.cohort_id?.[0] && <span className="emsg">{fieldErrs.cohort_id[0]}</span>}
          </div>

          <div className="fld">
            <label>Role</label>
            <CustomDropdown
              value={role}
              options={[
                { v: 'lead', l: 'Lead' },
                { v: 'co_facilitator', l: 'Co-facilitator' },
                { v: 'assistant', l: 'Assistant' },
                { v: 'mentor', l: 'Mentor' },
              ]}
              onChange={(v) => setRole(v as FacilitatorAssignRole)}
            />
            {fieldErrs.role?.[0] && <span className="emsg">{fieldErrs.role[0]}</span>}
          </div>
        </>
      )}

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          onClick={closeOverlays}
          disabled={assignMut.isPending}
        >
          Cancel
        </button>
        {availableCohorts.length > 0 && (
          <button
            type="button"
            className="btn btn-brand"
            onClick={handleAssign}
            disabled={assignMut.isPending || cohortsQ.isLoading}
          >
            {assignMut.isPending ? 'Assigning…' : 'Assign'}
          </button>
        )}
      </div>
    </>
  );
}

function ConfirmDeactivateFacilitatorModal({ facilitator }: { facilitator: FacilitatorItem }) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const deactivateMut = useDeactivateFacilitatorMutation();
  const [errMsg, setErrMsg] = useState('');

  const handleConfirm = async () => {
    setErrMsg('');
    try {
      await deactivateMut.mutateAsync(facilitator.id);
      closeOverlays();
      toast(`${facilitator.name} deactivated`);
    } catch (err) {
      setErrMsg(err instanceof ApiError ? err.message : 'Unable to deactivate facilitator.');
    }
  };

  return (
    <>
      {errMsg && (
        <div className="callout bad" style={{ marginBottom: 14 }}>
          <Ic name="circle-alert" />
          <span>{errMsg}</span>
        </div>
      )}

      <div className="callout warn">
        <Ic name="circle-alert" />
        <span>
          Deactivating <b>{facilitator.name}</b> revokes their workspace access until reactivated.
        </span>
      </div>

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          onClick={closeOverlays}
          disabled={deactivateMut.isPending}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          onClick={handleConfirm}
          disabled={deactivateMut.isPending}
        >
          {deactivateMut.isPending ? 'Deactivating…' : 'Deactivate'}
        </button>
      </div>
    </>
  );
}

/* ===== Facilitator Detail Drawer ===== */

function FacilitatorDetailDrawer({ facilitatorId }: { facilitatorId: string }) {
  const { openModal } = useOverlay();
  const { toast } = useToast();

  const detailQ = useFacilitatorDetailQuery(facilitatorId);
  const resendMut = useResendFacilitatorInviteMutation();
  const activateMut = useActivateFacilitatorMutation();
  const unassignMut = useUnassignFacilitatorMutation();
  const [removingCohortId, setRemovingCohortId] = useState<string | null>(null);

  if (detailQ.isLoading) {
    return <Loader label="Loading facilitator profile…" />;
  }

  if (detailQ.isError) {
    return (
      <div className="callout bad">
        <Ic name="circle-alert" />
        <span>{(detailQ.error as Error)?.message || 'Unable to load facilitator profile.'}</span>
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

  const f = detailQ.data;
  if (!f) return null;

  const active = isFacilitatorActive(f);
  const skills = skillsOf(f);
  const assigned = assignmentsOf(f);

  const handleResendInvite = async () => {
    try {
      await resendMut.mutateAsync(f.id);
      toast(`Invitation resent to ${f.email}`, 'mail');
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to resend invitation',
        'circle-alert',
      );
    }
  };

  const handleActivate = async () => {
    try {
      await activateMut.mutateAsync(f.id);
      toast(`${f.name} activated`);
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to activate facilitator',
        'circle-alert',
      );
    }
  };

  const handleUnassign = async (cohortId: string, cohortName: string) => {
    setRemovingCohortId(cohortId);
    try {
      await unassignMut.mutateAsync({
        cohortId,
        userId: f.user_id || f.id,
      });
      detailQ.refetch();
      toast(`Removed from ${cohortName}`);
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to unassign from cohort',
        'circle-alert',
      );
    } finally {
      setRemovingCohortId(null);
    }
  };

  return (
    <>
      <div className="dh">
        <Av name={f.name} size={52} />
        <div>
          <h3>{f.name}</h3>
          <small>
            {f.email}
            {f.phone ? ` · ${f.phone}` : ''}
          </small>
        </div>
        <Pill status={facilitatorStatusLabel(f)} />
      </div>

      <div className="dsec">
        <h5>Account</h5>
        <dl className="kvl">
          {f.created_at && (
            <div>
              <dt>Invited</dt>
              <dd>{fD(safeDate(f.created_at))}</dd>
            </div>
          )}
          <div>
            <dt>Last login</dt>
            <dd>{f.last_login_at ? ago(safeDate(f.last_login_at)) : 'Never'}</dd>
          </div>
        </dl>
      </div>

      {skills.length > 0 && (
        <div className="dsec">
          <h5>Expertise</h5>
          <div className="tagl">
            {skills.map((sk) => (
              <span key={sk} className="tg">
                {sk}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="dsec">
        <h5>Assigned cohorts</h5>
        {assigned.length ? (
          assigned.map((a) => {
            const cid = assignmentCohortId(a);
            const cname = assignmentCohortName(a);
            const stuCount = assignmentStudentsCount(a);
            const isRemoving = removingCohortId === cid;
            return (
              <div key={cid} className="enr">
                <div>
                  <b>{cname}</b>
                  <small>
                    {assignmentRoleLabel(a)}
                    {a.mode || a.cohort?.mode
                      ? ` · ${(a.mode || a.cohort?.mode || '').replace(/_/g, ' ')}`
                      : ''}
                    {stuCount !== null ? ` · ${stuCount} students` : ''}
                  </small>
                </div>
                <button
                  type="button"
                  className="btn btn-line btn-sm"
                  disabled={unassignMut.isPending}
                  onClick={() => handleUnassign(cid, cname)}
                >
                  {isRemoving ? 'Removing…' : 'Remove'}
                </button>
              </div>
            );
          })
        ) : (
          <p className="muted">No cohorts assigned yet.</p>
        )}
      </div>

      <div className="dsec">
        <h5>Actions</h5>
        <div className="row">
          <button
            type="button"
            className="btn btn-line btn-sm"
            onClick={() =>
              openModal('Assign to a cohort', () => (
                <AssignFacilitatorCohortModal facilitator={f} />
              ))
            }
          >
            <Ic name="plus" />
            Assign to a cohort
          </button>

          <button
            type="button"
            className="btn btn-line btn-sm"
            disabled={resendMut.isPending}
            onClick={handleResendInvite}
          >
            <Ic name="mail" />
            {resendMut.isPending ? 'Sending…' : 'Resend invite'}
          </button>

          {active ? (
            <button
              type="button"
              className="btn btn-line btn-sm"
              onClick={() =>
                openModal('Deactivate facilitator', () => (
                  <ConfirmDeactivateFacilitatorModal facilitator={f} />
                ))
              }
            >
              Deactivate
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-brand btn-sm"
              disabled={activateMut.isPending}
              onClick={handleActivate}
            >
              {activateMut.isPending ? 'Activating…' : 'Activate'}
            </button>
          )}
        </div>
      </div>
    </>
  );
}

/* ===== Main Facilitators Tab ===== */

export function FacilitatorsTab() {
  const { openDrawer } = useOverlay();

  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'deactivated'>('all');
  const [cohortFilter, setCohortFilter] = useState('');
  const [sort, setSort] = useState('name');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [page, setPage] = useState(1);
  const perPage = 15;

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const cohortsQ = useCohortsListQuery({ per_page: 100, sort: 'name' });
  const listQ = useFacilitatorsListQuery({
    page,
    per_page: perPage,
    q: debouncedQuery || undefined,
    cohort_id: cohortFilter || undefined,
    is_active:
      statusFilter === 'active' ? true : statusFilter === 'deactivated' ? false : undefined,
    sort,
  });

  const rows = listQ.data?.data || [];
  const meta = listQ.data?.meta;
  const totalPages = Math.max(1, meta?.last_page ?? 1);
  const totalRows = meta?.total ?? rows.length;
  const currentPage = meta?.current_page ?? page;

  const cohortOptions = useMemo(
    () => [
      { v: '', l: 'All cohorts' },
      ...(cohortsQ.data?.data || []).map((c) => ({ v: c.id, l: c.name })),
    ],
    [cohortsQ.data],
  );

  return (
    <>
      <ChipsBar
        chips={[
          { id: 'all', label: 'All' },
          { id: 'active', label: 'Active' },
          { id: 'deactivated', label: 'Deactivated' },
        ]}
        active={statusFilter}
        onChange={(f) => {
          setStatusFilter(f as 'all' | 'active' | 'deactivated');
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
          placeholder="Search facilitators"
        />
        <div className="row" style={{ gap: 8 }}>
          <div style={{ minWidth: 175 }}>
            <CustomDropdown
              value={cohortFilter}
              options={cohortOptions}
              onChange={(v) => {
                setCohortFilter(v);
                setPage(1);
              }}
              placeholder="All cohorts"
            />
          </div>
          <div style={{ minWidth: 150 }}>
            <CustomDropdown
              value={sort}
              options={[
                { v: 'name', l: 'Name (A–Z)' },
                { v: '-name', l: 'Name (Z–A)' },
                { v: '-created_at', l: 'Newest first' },
                { v: 'email', l: 'Email (A–Z)' },
              ]}
              onChange={(v) => {
                setSort(v);
                setPage(1);
              }}
            />
          </div>
          <span className="muted">
            {listQ.isLoading
              ? 'Loading…'
              : `${totalRows} facilitator${totalRows === 1 ? '' : 's'}`}
          </span>
        </div>
      </div>

      {listQ.isError && (
        <div className="callout bad" style={{ marginBottom: 16 }}>
          <Ic name="circle-alert" />
          <span>{(listQ.error as Error)?.message || 'Unable to load facilitators.'}</span>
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
          <Loader label="Loading facilitators…" />
        ) : rows.length ? (
          <>
            <DataTable
              rows={rows}
              rowKey={(f) => f.id}
              onRowClick={(f) =>
                openDrawer('Facilitator', () => <FacilitatorDetailDrawer facilitatorId={f.id} />)
              }
              emptyTitle="No facilitators match"
              emptyText="Try a different filter or invite a new facilitator."
              cols={[
                {
                  header: 'Facilitator',
                  render: (f) => (
                    <div className="pc">
                      <Av name={f.name} size={32} />
                      <span>
                        <b>{f.name}</b>
                        <small>{f.email}</small>
                      </span>
                    </div>
                  ),
                },
                {
                  header: 'Phone',
                  className: 'nowrap',
                  render: (f) => f.phone || <span className="muted">—</span>,
                },
                {
                  header: 'Cohorts',
                  className: 'nowrap',
                  render: (f) => {
                    const count =
                      typeof f.cohorts_count === 'number'
                        ? f.cohorts_count
                        : assignmentsOf(f).length;
                    return count;
                  },
                },
                {
                  header: 'Added',
                  className: 'nowrap',
                  render: (f) =>
                    f.created_at ? ago(safeDate(f.created_at)) : <span className="muted">—</span>,
                },
                {
                  header: 'Status',
                  className: 'nowrap',
                  render: (f) => <Pill status={facilitatorStatusLabel(f)} />,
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
            title="No facilitators found"
            text="Try clearing your filters or invite your first facilitator."
            icon="user-check"
          />
        )}
      </Card>
    </>
  );
}
