import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@/app/providers/AuthContext';
import { useOverlay } from '@/app/providers/OverlayContext';
import { useToast } from '@/app/providers/ToastContext';
import { ApiError } from '@/core/api';
import { formatRoleLabel } from '@/core/api/auth.types';
import type { StaffMemberItem } from '@/core/api/people.types';
import {
  useActivateStaffMutation,
  useCreateStaffMutation,
  useDeactivateStaffMutation,
  useDeleteStaffMutation,
  useResendStaffInviteMutation,
  useRoleOptionsQuery,
  useSetStaffRolesMutation,
  useStaffDetailQuery,
  useStaffListQuery,
  useUpdateStaffMutation,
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

function isStaffActive(s: StaffMemberItem): boolean {
  if (typeof s.is_active === 'boolean') return s.is_active;
  return (s.status || 'active').toLowerCase() !== 'deactivated';
}

function staffStatusLabel(s: StaffMemberItem): string {
  return isStaffActive(s) ? 'Active' : 'Deactivated';
}

function staffRoleNamesOf(s: StaffMemberItem): string[] {
  if (Array.isArray(s.roles) && s.roles.length) {
    return s.roles
      .map((r) => (typeof r === 'string' ? r : r?.name || ''))
      .filter(Boolean);
  }
  if (s.role) return [s.role];
  return [];
}

function formatRoleName(slug: string): string {
  return formatRoleLabel([slug]);
}

function RolesMultiSelect({
  options,
  selected,
  onToggle,
  disabled = false,
  placeholder = 'Select roles',
}: {
  options: { v: string; l: string }[];
  selected: string[];
  onToggle: (val: string) => void;
  disabled?: boolean;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const selectedLabels = selected.map(
    (v) => options.find((o) => o.v === v)?.l || formatRoleName(v),
  );

  const summaryText =
    selectedLabels.length === 0
      ? placeholder
      : selectedLabels.length <= 2
      ? selectedLabels.join(', ')
      : `${selectedLabels.slice(0, 2).join(', ')} +${selectedLabels.length - 2} more`;

  return (
    <div>
      <div className={`dd ${open ? 'open' : ''}`} ref={wrapRef}>
        <button
          type="button"
          className="dd-btn"
          disabled={disabled}
          aria-expanded={open}
          onClick={(e) => {
            e.stopPropagation();
            setOpen((v) => !v);
          }}
        >
          <span className={`dd-val ${selectedLabels.length === 0 ? 'ph' : ''}`}>
            {summaryText}
          </span>
          <Ic name="chevron-down" />
        </button>

        {open && (
          <div className="dd-list" role="listbox" aria-multiselectable="true">
            {options.length ? (
              options.map((opt) => {
                const isSelected = selected.includes(opt.v);
                return (
                  <button
                    key={opt.v}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`dd-opt ${isSelected ? 'on' : ''}`}
                    onClick={() => onToggle(opt.v)}
                  >
                    <span className={`tick sm ${isSelected ? 'on' : ''}`}>
                      {isSelected && <Ic name="check" />}
                    </span>
                    <span style={{ flex: 1 }}>{opt.l}</span>
                  </button>
                );
              })
            ) : (
              <div className="muted small" style={{ padding: '8px 10px' }}>
                No roles available
              </div>
            )}
          </div>
        )}
      </div>

      {selected.length > 0 && (
        <div className="tagl" style={{ marginTop: 8 }}>
          {selected.map((v) => {
            const label = options.find((o) => o.v === v)?.l || formatRoleName(v);
            return (
              <span key={v} className="tg">
                {label}
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onToggle(v)}
                  aria-label={`Remove ${label}`}
                >
                  <Ic name="x" />
                </button>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ===== Modals ===== */

export function InviteStaffModal() {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const rolesQ = useRoleOptionsQuery(true);
  const createMut = useCreateStaffMutation();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [errMsg, setErrMsg] = useState('');
  const [fieldErrs, setFieldErrs] = useState<Record<string, string[]>>({});

  const roleOptions = useMemo(
    () =>
      (rolesQ.data?.data || [])
        .filter((r) => r.name.toLowerCase() !== 'student')
        .map((r) => ({ v: r.name, l: r.label || formatRoleName(r.name) })),
    [rolesQ.data],
  );

  const toggleRole = (roleName: string) => {
    setSelectedRoles((prev) =>
      prev.includes(roleName) ? prev.filter((r) => r !== roleName) : [...prev, roleName],
    );
    if (fieldErrs.roles) {
      setFieldErrs((prev) => {
        const next = { ...prev };
        delete next.roles;
        return next;
      });
    }
  };

  const handleSubmit = async () => {
    setErrMsg('');
    setFieldErrs({});

    const nextErrs: Record<string, string[]> = {};
    if (!name.trim()) nextErrs.name = ['Enter a full name.'];
    if (!email.trim()) nextErrs.email = ['Enter an email address.'];
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrs.email = ['Enter a valid email address.'];
    }
    if (selectedRoles.length === 0) nextErrs.roles = ['Select at least one role.'];

    if (Object.keys(nextErrs).length) {
      setFieldErrs(nextErrs);
      return;
    }

    try {
      await createMut.mutateAsync({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        roles: selectedRoles,
      });
      closeOverlays();
      toast(`Invitation sent to ${email.trim()}`, 'mail');
    } catch (err) {
      if (err instanceof ApiError) {
        setErrMsg(err.message);
        setFieldErrs(err.errors);
      } else {
        setErrMsg('Unable to invite staff member right now.');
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

      {rolesQ.isError && (
        <div className="callout warn" style={{ marginBottom: 14 }}>
          <Ic name="circle-alert" />
          <span>Unable to load available roles.</span>
          <button
            type="button"
            className="btn btn-line btn-sm"
            style={{ marginLeft: 'auto' }}
            onClick={() => rolesQ.refetch()}
          >
            Retry
          </button>
        </div>
      )}

      <div className="fgrid">
        <div className="fld">
          <label htmlFor="stf-name">Full name</label>
          <input
            id="stf-name"
            className="inp"
            placeholder="e.g. Chidi Okafor"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={createMut.isPending}
            autoFocus
          />
          {fieldErrs.name?.[0] && <span className="emsg">{fieldErrs.name[0]}</span>}
        </div>

        <div className="fld">
          <label htmlFor="stf-email">Email address</label>
          <input
            id="stf-email"
            type="email"
            className="inp"
            placeholder="e.g. chidi.okafor@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={createMut.isPending}
          />
          {fieldErrs.email?.[0] && <span className="emsg">{fieldErrs.email[0]}</span>}
        </div>

        <div className="fld">
          <label htmlFor="stf-phone">Phone number</label>
          <input
            id="stf-phone"
            className="inp"
            placeholder="e.g. 08031234567"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            disabled={createMut.isPending}
          />
          {fieldErrs.phone?.[0] && <span className="emsg">{fieldErrs.phone[0]}</span>}
        </div>
      </div>

      <div className="fld" style={{ marginTop: 12 }}>
        <label>Roles</label>
        {rolesQ.isLoading ? (
          <Loader inline size="sm" label="Loading roles…" />
        ) : (
          <RolesMultiSelect
            options={roleOptions}
            selected={selectedRoles}
            onToggle={toggleRole}
            disabled={createMut.isPending}
            placeholder="Select one or more roles"
          />
        )}
        {fieldErrs.roles?.[0] && <span className="emsg">{fieldErrs.roles[0]}</span>}
      </div>

      <div className="callout" style={{ marginTop: 12 }}>
        <Ic name="mail" />
        <span>An email invitation will be sent with login setup instructions.</span>
      </div>

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          onClick={closeOverlays}
          disabled={createMut.isPending}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          onClick={handleSubmit}
          disabled={createMut.isPending || rolesQ.isLoading}
        >
          {createMut.isPending ? 'Sending…' : 'Send invitation'}
        </button>
      </div>
    </>
  );
}

function EditStaffModal({ staff }: { staff: StaffMemberItem }) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const updateMut = useUpdateStaffMutation();

  const [name, setName] = useState(staff.name || '');
  const [phone, setPhone] = useState(staff.phone || '');
  const [errMsg, setErrMsg] = useState('');
  const [fieldErrs, setFieldErrs] = useState<Record<string, string[]>>({});

  const handleSave = async () => {
    setErrMsg('');
    setFieldErrs({});
    if (!name.trim()) {
      setFieldErrs({ name: ['Enter a full name.'] });
      return;
    }

    const diff: { name?: string; phone?: string | null } = {};
    if (name.trim() !== (staff.name || '')) diff.name = name.trim();
    if (phone.trim() !== (staff.phone || '')) diff.phone = phone.trim() || null;

    if (Object.keys(diff).length === 0) {
      closeOverlays();
      toast('No changes to save');
      return;
    }

    try {
      await updateMut.mutateAsync({ id: staff.id, payload: diff });
      closeOverlays();
      toast('Staff details updated');
    } catch (err) {
      if (err instanceof ApiError) {
        setErrMsg(err.message);
        setFieldErrs(err.errors);
      } else {
        setErrMsg('Unable to update staff member right now.');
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
          <label htmlFor="ed-stf-name">Full name</label>
          <input
            id="ed-stf-name"
            className="inp"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={updateMut.isPending}
          />
          {fieldErrs.name?.[0] && <span className="emsg">{fieldErrs.name[0]}</span>}
        </div>

        <div className="fld">
          <label htmlFor="ed-stf-phone">Phone number</label>
          <input
            id="ed-stf-phone"
            className="inp"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            disabled={updateMut.isPending}
          />
          {fieldErrs.phone?.[0] && <span className="emsg">{fieldErrs.phone[0]}</span>}
        </div>
      </div>

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          onClick={closeOverlays}
          disabled={updateMut.isPending}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          onClick={handleSave}
          disabled={updateMut.isPending}
        >
          {updateMut.isPending ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </>
  );
}

function SetStaffRolesModal({ staff }: { staff: StaffMemberItem }) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const rolesQ = useRoleOptionsQuery(true);
  const setRolesMut = useSetStaffRolesMutation();

  const [selectedRoles, setSelectedRoles] = useState<string[]>(() => staffRoleNamesOf(staff));
  const [errMsg, setErrMsg] = useState('');

  const roleOptions = useMemo(
    () =>
      (rolesQ.data?.data || [])
        .filter((r) => r.name.toLowerCase() !== 'student')
        .map((r) => ({ v: r.name, l: r.label || formatRoleName(r.name) })),
    [rolesQ.data],
  );

  const toggleRole = (roleName: string) => {
    setSelectedRoles((prev) =>
      prev.includes(roleName) ? prev.filter((r) => r !== roleName) : [...prev, roleName],
    );
    if (errMsg) setErrMsg('');
  };

  const handleSave = async () => {
    setErrMsg('');
    if (selectedRoles.length === 0) {
      setErrMsg('Select at least one role.');
      return;
    }

    try {
      await setRolesMut.mutateAsync({ id: staff.id, payload: { roles: selectedRoles } });
      closeOverlays();
      toast(`Roles updated for ${staff.name}`);
    } catch (err) {
      setErrMsg(err instanceof ApiError ? err.message : 'Unable to update roles.');
    }
  };

  return (
    <>
      <div className="pc big">
        <Av name={staff.name} size={42} />
        <span>
          <b>{staff.name}</b>
          <small>{staff.email}</small>
        </span>
      </div>

      {errMsg && (
        <div className="callout bad" style={{ marginBottom: 14 }}>
          <Ic name="circle-alert" />
          <span>{errMsg}</span>
        </div>
      )}

      {rolesQ.isLoading ? (
        <Loader label="Loading roles…" />
      ) : (
        <div className="fld">
          <label>Assigned roles</label>
          <RolesMultiSelect
            options={roleOptions}
            selected={selectedRoles}
            onToggle={toggleRole}
            disabled={setRolesMut.isPending}
            placeholder="Select one or more roles"
          />
        </div>
      )}

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          onClick={closeOverlays}
          disabled={setRolesMut.isPending}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          onClick={handleSave}
          disabled={setRolesMut.isPending || rolesQ.isLoading}
        >
          {setRolesMut.isPending ? 'Saving…' : 'Save roles'}
        </button>
      </div>
    </>
  );
}

function ConfirmStaffActionModal({
  staff,
  action,
  onDone,
}: {
  staff: StaffMemberItem;
  action: 'deactivate' | 'delete';
  onDone?: () => void;
}) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const deactivateMut = useDeactivateStaffMutation();
  const deleteMut = useDeleteStaffMutation();
  const [errMsg, setErrMsg] = useState('');

  const isBusy = deactivateMut.isPending || deleteMut.isPending;

  const handleConfirm = async () => {
    setErrMsg('');
    try {
      if (action === 'deactivate') {
        await deactivateMut.mutateAsync(staff.id);
        closeOverlays();
        toast(`${staff.name} deactivated`);
      } else {
        await deleteMut.mutateAsync(staff.id);
        closeOverlays();
        toast(`${staff.name} deleted`);
      }
      onDone?.();
    } catch (err) {
      setErrMsg(
        err instanceof ApiError
          ? err.message
          : `Unable to ${action} staff member right now.`,
      );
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

      <div className={`callout ${action === 'delete' ? 'bad' : 'warn'}`}>
        <Ic name="circle-alert" />
        <span>
          {action === 'delete'
            ? `Permanently delete ${staff.name}? This cannot be undone.`
            : `Deactivating ${staff.name} revokes their admin portal access until reactivated.`}
        </span>
      </div>

      <div className="mf">
        <button type="button" className="btn btn-line" onClick={closeOverlays} disabled={isBusy}>
          Cancel
        </button>
        <button type="button" className="btn btn-brand" onClick={handleConfirm} disabled={isBusy}>
          {isBusy
            ? action === 'delete'
              ? 'Deleting…'
              : 'Deactivating…'
            : action === 'delete'
            ? 'Delete staff'
            : 'Deactivate'}
        </button>
      </div>
    </>
  );
}

/* ===== Staff Detail Drawer ===== */

function StaffDetailDrawer({ staffId }: { staffId: string }) {
  const { user } = useAuth();
  const { openModal, closeOverlays } = useOverlay();
  const { toast } = useToast();

  const detailQ = useStaffDetailQuery(staffId);
  const resendMut = useResendStaffInviteMutation();
  const activateMut = useActivateStaffMutation();

  if (detailQ.isLoading) {
    return <Loader label="Loading staff profile…" />;
  }

  if (detailQ.isError) {
    return (
      <div className="callout bad">
        <Ic name="circle-alert" />
        <span>{(detailQ.error as Error)?.message || 'Unable to load staff profile.'}</span>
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

  const s = detailQ.data;
  if (!s) return null;

  const active = isStaffActive(s);
  const roles = staffRoleNamesOf(s);
  const isSelf = Boolean(user?.id && user.id === s.id);

  const handleResendInvite = async () => {
    try {
      await resendMut.mutateAsync(s.id);
      toast(`Invitation resent to ${s.email}`, 'mail');
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to resend invitation',
        'circle-alert',
      );
    }
  };

  const handleActivate = async () => {
    try {
      await activateMut.mutateAsync(s.id);
      toast(`${s.name} activated`);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to activate staff', 'circle-alert');
    }
  };

  return (
    <>
      <div className="dh">
        <Av name={s.name} size={52} />
        <div>
          <h3>{s.name}</h3>
          <small>
            {s.email}
            {s.phone ? ` · ${s.phone}` : ''}
          </small>
        </div>
        <Pill status={staffStatusLabel(s)} />
      </div>

      <div className="dsec">
        <h5>Account</h5>
        <dl className="kvl">
          {s.created_at && (
            <div>
              <dt>Added</dt>
              <dd>{fD(safeDate(s.created_at))}</dd>
            </div>
          )}
          <div>
            <dt>Last login</dt>
            <dd>{s.last_login_at ? ago(safeDate(s.last_login_at)) : 'Never'}</dd>
          </div>
        </dl>
      </div>

      <div className="dsec">
        <h5>Roles</h5>
        {roles.length ? (
          <div className="tagl">
            {roles.map((r) => (
              <span key={r} className="tg">
                {formatRoleName(r)}
              </span>
            ))}
          </div>
        ) : (
          <p className="muted">No roles assigned.</p>
        )}
      </div>

      <div className="dsec">
        <h5>Actions</h5>
        <div className="row">
          <button
            type="button"
            className="btn btn-line btn-sm"
            onClick={() => openModal('Edit staff member', () => <EditStaffModal staff={s} />)}
          >
            <Ic name="pencil" />
            Edit details
          </button>

          <button
            type="button"
            className="btn btn-line btn-sm"
            onClick={() => openModal('Manage roles', () => <SetStaffRolesModal staff={s} />)}
          >
            <Ic name="shield-check" />
            Manage roles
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

          {!isSelf &&
            (active ? (
              <button
                type="button"
                className="btn btn-line btn-sm"
                onClick={() =>
                  openModal('Deactivate staff member', () => (
                    <ConfirmStaffActionModal staff={s} action="deactivate" />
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
            ))}

          {!isSelf && (
            <button
              type="button"
              className="btn btn-line btn-sm"
              onClick={() =>
                openModal('Delete staff member', () => (
                  <ConfirmStaffActionModal
                    staff={s}
                    action="delete"
                    onDone={closeOverlays}
                  />
                ))
              }
            >
              <Ic name="trash-2" />
              Delete
            </button>
          )}
        </div>
      </div>
    </>
  );
}

/* ===== Main Staff Tab ===== */

export function StaffTab() {
  const { openDrawer } = useOverlay();

  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'deactivated'>('all');
  const [roleFilter, setRoleFilter] = useState('');
  const [sort, setSort] = useState('name');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [page, setPage] = useState(1);
  const perPage = 10;

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const rolesQ = useRoleOptionsQuery(true);
  const listQ = useStaffListQuery({
    page,
    per_page: perPage,
    q: debouncedQuery || undefined,
    role: roleFilter || undefined,
    is_active:
      statusFilter === 'active' ? true : statusFilter === 'deactivated' ? false : undefined,
    sort,
  });

  const rows = listQ.data?.data || [];
  const meta = listQ.data?.meta;
  const totalPages = Math.max(1, meta?.last_page ?? 1);
  const totalRows = meta?.total ?? rows.length;
  const currentPage = meta?.current_page ?? page;

  const roleOptions = useMemo(
    () => [
      { v: '', l: 'All roles' },
      ...(rolesQ.data?.data || []).map((r) => ({
        v: r.name,
        l: r.label || formatRoleName(r.name),
      })),
    ],
    [rolesQ.data],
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
          placeholder="Search staff"
        />
        <div className="row" style={{ gap: 8 }}>
          <div style={{ minWidth: 170 }}>
            <CustomDropdown
              value={roleFilter}
              options={roleOptions}
              onChange={(v) => {
                setRoleFilter(v);
                setPage(1);
              }}
              placeholder="All roles"
            />
          </div>
          <div style={{ minWidth: 150 }}>
            <CustomDropdown
              value={sort}
              options={[
                { v: 'name', l: 'Name (A–Z)' },
                { v: '-name', l: 'Name (Z–A)' },
                { v: '-created_at', l: 'Newest first' },
                { v: '-last_login_at', l: 'Recent login' },
              ]}
              onChange={(v) => {
                setSort(v);
                setPage(1);
              }}
            />
          </div>
          <span className="muted">
            {listQ.isLoading ? 'Loading…' : `${totalRows} staff`}
          </span>
        </div>
      </div>

      {listQ.isError && (
        <div className="callout bad" style={{ marginBottom: 16 }}>
          <Ic name="circle-alert" />
          <span>{(listQ.error as Error)?.message || 'Unable to load staff.'}</span>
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
          <Loader label="Loading staff…" />
        ) : rows.length ? (
          <>
            <DataTable
              rows={rows}
              rowKey={(s) => s.id}
              onRowClick={(s) =>
                openDrawer('Staff member', () => <StaffDetailDrawer staffId={s.id} />)
              }
              emptyTitle="No staff match"
              emptyText="Try a different filter or invite a staff member."
              cols={[
                {
                  header: 'Name',
                  render: (s) => (
                    <div className="pc">
                      <Av name={s.name} size={32} />
                      <span>
                        <b>{s.name}</b>
                        <small>{s.email}</small>
                      </span>
                    </div>
                  ),
                },
                {
                  header: 'Roles',
                  render: (s) => {
                    const r = staffRoleNamesOf(s);
                    return r.length ? (
                      r.map(formatRoleName).join(', ')
                    ) : (
                      <span className="muted">No role</span>
                    );
                  },
                },
                {
                  header: 'Last login',
                  className: 'nowrap',
                  render: (s) =>
                    s.last_login_at ? ago(safeDate(s.last_login_at)) : <span className="muted">Never</span>,
                },
                {
                  header: 'Status',
                  className: 'nowrap',
                  render: (s) => <Pill status={staffStatusLabel(s)} />,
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
            title="No staff found"
            text="Try clearing your filters or invite your first staff member."
            icon="users"
          />
        )}
      </Card>
    </>
  );
}
