import React, { useEffect, useMemo, useState } from 'react';
import { useOverlay } from '@/app/providers/OverlayContext';
import { useToast } from '@/app/providers/ToastContext';
import type {
  PermissionLevel,
  PermissionMatrixResponse,
  RoleMatrixRecord,
} from '@/core/api/settings.types';
import { ApiError } from '@/core/api/types';
import {
  useCreateRoleMutation,
  usePermissionMatrixQuery,
  useRoleOptionsQuery,
  useUpdateRoleMatrixMutation,
} from '@/hooks/queries';
import { Ic } from '@/shared/components/Icon';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { Loader } from '@/shared/components/ui/Loader';
import { Card } from '@/shared/components/ui/PageHeader';

/* ===== Constants & Helpers ===== */

const CANONICAL_AREAS: { key: string; label: string }[] = [
  { key: 'programmes', label: 'Programmes' },
  { key: 'cohorts', label: 'Cohorts' },
  { key: 'admissions', label: 'Admissions' },
  { key: 'finance', label: 'Finance' },
  { key: 'certificates', label: 'Certificates' },
  { key: 'hub', label: 'Hub' },
  { key: 'website', label: 'Website' },
  { key: 'inbox', label: 'Inbox' },
  { key: 'classrooms', label: 'Classrooms' },
  { key: 'people', label: 'People' },
  { key: 'staff', label: 'Staff' },
  { key: 'settings', label: 'Settings' },
  { key: 'reports', label: 'Reports' },
];

function formatRoleTitle(name: string): string {
  return name
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function slugifyRoleName(val: string): string {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function isSuperAdminRole(name: string): boolean {
  const k = name.toLowerCase();
  return k === 'super-admin' || k === 'super_admin';
}

function normalizeLevel(raw: unknown): PermissionLevel {
  const val =
    raw && typeof raw === 'object' && 'level' in raw
      ? (raw as { level?: unknown }).level
      : raw;
  const s = String(val || '').toLowerCase();
  if (s === 'delete') return 'delete';
  if (s === 'write') return 'write';
  if (s === 'read') return 'read';
  return 'none';
}

function levelFromPermissions(perms: string[], areaKey: string): PermissionLevel {
  const lower = perms.map((p) => p.toLowerCase());
  const a = areaKey.toLowerCase();
  if (lower.includes('*') || lower.includes('all')) return 'delete';
  if (lower.includes(`${a}.delete`) || lower.includes(`${a}:delete`)) return 'delete';
  if (lower.includes(`${a}.write`) || lower.includes(`${a}:write`)) return 'write';
  if (lower.includes(`${a}.read`) || lower.includes(`${a}:read`) || lower.includes(a)) return 'read';
  return 'none';
}

function levelToRwd(level: PermissionLevel): { r: boolean; w: boolean; d: boolean } {
  if (level === 'delete') return { r: true, w: true, d: true };
  if (level === 'write') return { r: true, w: true, d: false };
  if (level === 'read') return { r: true, w: false, d: false };
  return { r: false, w: false, d: false };
}

function toggleRwd(current: PermissionLevel, clicked: 'r' | 'w' | 'd'): PermissionLevel {
  if (clicked === 'r') {
    return current === 'none' ? 'read' : 'none';
  }
  if (clicked === 'w') {
    return current === 'write' || current === 'delete' ? 'read' : 'write';
  }
  return current === 'delete' ? 'write' : 'delete';
}

interface ParsedRoleRow {
  id: string;
  name: string;
  label: string;
  locked: boolean;
  levels: Record<string, PermissionLevel>;
}

function parsePermissionMatrix(
  matrixData: PermissionMatrixResponse | undefined,
  fallbackRoles: { id: string; name: string; label?: string | null }[],
): { areas: { key: string; label: string }[]; roles: ParsedRoleRow[] } {
  // 1. Parse areas
  let areas = CANONICAL_AREAS;
  if (matrixData && Array.isArray(matrixData.areas) && matrixData.areas.length > 0) {
    areas = (matrixData.areas as unknown[])
      .map((a) => {
        if (typeof a === 'string') {
          const found = CANONICAL_AREAS.find((c) => c.key === a.toLowerCase());
          return { key: a.toLowerCase(), label: found?.label || formatRoleTitle(a) };
        }
        if (a && typeof a === 'object') {
          const rec = a as Record<string, unknown>;
          const key = String(rec.key || rec.name || rec.slug || '').toLowerCase();
          const label =
            (typeof rec.label === 'string' && rec.label) ||
            (typeof rec.name === 'string' && formatRoleTitle(rec.name)) ||
            formatRoleTitle(key);
          return key ? { key, label } : null;
        }
        return null;
      })
      .filter((x): x is { key: string; label: string } => Boolean(x));
  }

  // 2. Parse roles
  const rawRoles =
    (matrixData && Array.isArray(matrixData.roles) && (matrixData.roles as RoleMatrixRecord[])) ||
    (matrixData && Array.isArray(matrixData.matrix) && (matrixData.matrix as RoleMatrixRecord[])) ||
    (Array.isArray(matrixData) ? (matrixData as unknown as RoleMatrixRecord[]) : []);

  const roles: ParsedRoleRow[] = [];

  for (const r of rawRoles) {
    if (!r || typeof r !== 'object') continue;
    const roleName = String(r.name || '');
    if (!roleName || roleName.toLowerCase() === 'student') continue;
    const matchedFallback = fallbackRoles.find(
      (fr) => fr.id === r.id || fr.name.toLowerCase() === roleName.toLowerCase(),
    );
    const id = r.id || matchedFallback?.id || roleName;
    const locked = r.editable === false || isSuperAdminRole(roleName);
    const srcLevels = (r.levels || r.matrix) as Record<string, unknown> | null | undefined;
    const srcPerms = Array.isArray(r.permissions) ? r.permissions : [];

    const levels: Record<string, PermissionLevel> = {};
    for (const a of areas) {
      if (locked) {
        levels[a.key] = 'delete';
      } else if (srcLevels && typeof srcLevels === 'object' && a.key in srcLevels) {
        levels[a.key] = normalizeLevel(srcLevels[a.key]);
      } else if (srcPerms.length > 0) {
        levels[a.key] = levelFromPermissions(srcPerms, a.key);
      } else {
        levels[a.key] = 'none';
      }
    }

    roles.push({
      id,
      name: roleName,
      label: r.label || matchedFallback?.label || formatRoleTitle(roleName),
      locked,
      levels,
    });
  }

  return { areas, roles };
}

/* ===== Create Custom Role Modal ===== */

function CreateCustomRoleModal({ existingRoles }: { existingRoles: ParsedRoleRow[] }) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const createMut = useCreateRoleMutation();

  const [displayName, setDisplayName] = useState('');
  const [copyFrom, setCopyFrom] = useState('');
  const [fieldErrs, setFieldErrs] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState('');

  const slug = slugifyRoleName(displayName);

  const handleCreate = async () => {
    setFieldErrs({});
    setFormErr('');
    if (!slug) {
      setFieldErrs({ name: 'Enter a role name.' });
      return;
    }

    try {
      await createMut.mutateAsync({
        name: slug,
        copy_from: copyFrom || undefined,
      });
      closeOverlays();
      toast(`Custom role "${formatRoleTitle(slug)}" created.`);
    } catch (err) {
      if (err instanceof ApiError) {
        const errs: Record<string, string> = {};
        for (const [k, msgs] of Object.entries(err.errors || {})) {
          if (msgs[0]) errs[k] = msgs[0];
        }
        setFieldErrs(errs);
        setFormErr(err.message);
      } else {
        setFormErr('Unable to create custom role.');
      }
    }
  };

  return (
    <>
      {formErr && (
        <div className="callout bad" style={{ marginBottom: 12 }}>
          <Ic name="circle-alert" />
          <span>{formErr}</span>
        </div>
      )}

      <div className="fld">
        <label>Role name</label>
        <input
          className="inp"
          placeholder="e.g. Events Coordinator"
          value={displayName}
          onChange={(e) => {
            setDisplayName(e.target.value);
            setFieldErrs((prev) => ({ ...prev, name: '' }));
          }}
        />
        {slug && (
          <small className="muted">
            Role identifier: <code>{slug}</code>
          </small>
        )}
        {fieldErrs.name && <span className="emsg">{fieldErrs.name}</span>}
      </div>

      <div className="fld" style={{ marginTop: 12 }}>
        <label>Copy starting permissions from (optional)</label>
        <CustomDropdown
          value={copyFrom}
          options={[
            { v: '', l: 'Start with no permissions' },
            ...existingRoles
              .filter((r) => !r.locked)
              .map((r) => ({ v: r.name, l: r.label })),
          ]}
          onChange={setCopyFrom}
          placeholder="Start with no permissions"
        />
        {fieldErrs.copy_from && <span className="emsg">{fieldErrs.copy_from}</span>}
      </div>

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          disabled={createMut.isPending}
          onClick={closeOverlays}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          disabled={createMut.isPending}
          onClick={handleCreate}
        >
          {createMut.isPending ? 'Creating…' : 'Create role'}
        </button>
      </div>
    </>
  );
}

/* ===== Main Settings Roles Tab ===== */

export function SettingsRolesTab() {
  const { openModal } = useOverlay();
  const { toast } = useToast();

  const matrixQ = usePermissionMatrixQuery(true);
  const rolesListQ = useRoleOptionsQuery(true);
  const updateMatrixMut = useUpdateRoleMatrixMutation();

  const parsed = useMemo(
    () => parsePermissionMatrix(matrixQ.data, rolesListQ.data?.data || []),
    [matrixQ.data, rolesListQ.data],
  );

  const [draftLevels, setDraftLevels] = useState<Record<string, Record<string, PermissionLevel>>>(
    {},
  );
  const [saving, setSaving] = useState(false);

  // Sync draftLevels when server data changes
  useEffect(() => {
    if (!parsed.roles.length) return;
    const next: Record<string, Record<string, PermissionLevel>> = {};
    for (const r of parsed.roles) {
      next[r.id] = { ...r.levels };
    }
    setDraftLevels(next);
  }, [parsed.roles]);

  const dirtyRoleIds = useMemo(() => {
    const dirty: string[] = [];
    for (const r of parsed.roles) {
      if (r.locked) continue;
      const d = draftLevels[r.id];
      if (!d) continue;
      const changed = parsed.areas.some((a) => (d[a.key] || 'none') !== (r.levels[a.key] || 'none'));
      if (changed) dirty.push(r.id);
    }
    return dirty;
  }, [parsed.roles, parsed.areas, draftLevels]);

  const handleSaveAll = async () => {
    if (!dirtyRoleIds.length) return;
    setSaving(true);
    try {
      for (const roleId of dirtyRoleIds) {
        await updateMatrixMut.mutateAsync({
          id: roleId,
          payload: { levels: draftLevels[roleId] },
        });
      }
      toast(
        `Saved permissions for ${dirtyRoleIds.length} ${
          dirtyRoleIds.length === 1 ? 'role' : 'roles'
        }.`,
      );
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to save role permissions.',
        'circle-alert',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card
      title="Roles and access"
      right={
        <div className="row" style={{ gap: 8 }}>
          <button
            type="button"
            className="btn btn-line btn-sm"
            disabled={matrixQ.isLoading}
            onClick={() =>
              openModal('Create a custom role', () => (
                <CreateCustomRoleModal existingRoles={parsed.roles} />
              ))
            }
          >
            <Ic name="plus" />
            Create custom role
          </button>
          <button
            type="button"
            className={`btn btn-sm ${dirtyRoleIds.length ? 'btn-brand' : 'btn-line'}`}
            disabled={!dirtyRoleIds.length || saving}
            onClick={handleSaveAll}
          >
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      }
    >
      {matrixQ.isLoading ? (
        <Loader label="Loading permission matrix…" />
      ) : matrixQ.isError ? (
        <div className="callout bad">
          <Ic name="circle-alert" />
          <span>
            {(matrixQ.error as Error)?.message || 'Unable to load role permissions matrix.'}
          </span>
          <button
            type="button"
            className="btn btn-line btn-sm"
            style={{ marginLeft: 'auto' }}
            onClick={() => matrixQ.refetch()}
          >
            Retry
          </button>
        </div>
      ) : parsed.roles.length === 0 ? (
        <div className="empty">
          <Ic name="shield-check" />
          <p>No roles returned by the permission matrix.</p>
        </div>
      ) : (
        <>
          <p className="muted" style={{ marginBottom: 14 }}>
            Configure Read (R), Write (W), and Delete (D) access per area. Sidebar pages are hidden
            automatically when a role has no access to an area.
          </p>

          <div className="tw">
            <table className="tbl matrix">
              <thead>
                <tr>
                  <th>Role</th>
                  {parsed.areas.map((a) => (
                    <th key={a.key} className="c" colSpan={3}>
                      {a.label}
                    </th>
                  ))}
                </tr>
                <tr>
                  <th />
                  {parsed.areas.map((a) => (
                    <React.Fragment key={a.key}>
                      <th className="c">R</th>
                      <th className="c">W</th>
                      <th className="c">D</th>
                    </React.Fragment>
                  ))}
                </tr>
              </thead>
              <tbody>
                {parsed.roles.map((role) => {
                  const rowLevels = draftLevels[role.id] || role.levels;
                  return (
                    <tr key={role.id}>
                      <td className="nowrap">
                        <b>{role.label}</b>
                        {role.locked && (
                          <small className="sub" style={{ display: 'inline-flex', gap: 4, marginLeft: 6 }}>
                            <Ic name="lock" />
                            Full access
                          </small>
                        )}
                      </td>
                      {parsed.areas.map((area) => {
                        const lvl = rowLevels[area.key] || 'none';
                        const rwd = levelToRwd(lvl);
                        return (['r', 'w', 'd'] as const).map((k) => (
                          <td key={`${area.key}-${k}`} className="c">
                            <button
                              type="button"
                              className={`tick sm ${rwd[k] ? 'on' : ''}`}
                              disabled={role.locked}
                              aria-label={`${role.label} ${area.label} ${k}`}
                              aria-pressed={rwd[k]}
                              onClick={() => {
                                if (role.locked) return;
                                const nextLvl = toggleRwd(lvl, k);
                                setDraftLevels((prev) => ({
                                  ...prev,
                                  [role.id]: {
                                    ...(prev[role.id] || role.levels),
                                    [area.key]: nextLvl,
                                  },
                                }));
                              }}
                            >
                              {rwd[k] ? <Ic name="check" /> : null}
                            </button>
                          </td>
                        ));
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {dirtyRoleIds.length > 0 && (
            <div className="callout warn" style={{ marginTop: 14 }}>
              <Ic name="triangle-alert" />
              <span>
                You have unsaved permission changes for {dirtyRoleIds.length}{' '}
                {dirtyRoleIds.length === 1 ? 'role' : 'roles'}.
              </span>
            </div>
          )}
        </>
      )}
    </Card>
  );
}
