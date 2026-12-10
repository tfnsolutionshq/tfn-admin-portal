import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useOverlay } from '@/app/providers/OverlayContext';
import { useToast } from '@/app/providers/ToastContext';
import type {
  AdminCareer,
  CreateCareerPayload,
  UpdateCareerPayload,
} from '@/core/api/cms.types';
import { ApiError } from '@/core/api/types';
import {
  useCareerDetailQuery,
  useCareersListQuery,
  useCreateCareerMutation,
  useDeleteCareerMutation,
  usePublishCareerMutation,
  useUnpublishCareerMutation,
  useUpdateCareerMutation,
} from '@/hooks/queries';
import { Ic } from '@/shared/components/Icon';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { DataTable, Pagination, SearchBox } from '@/shared/components/ui/DataTable';
import { Loader } from '@/shared/components/ui/Loader';
import { Card } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ChipsBar } from '@/shared/components/ui/TabsBar';

/* ===== Helpers ===== */

const EMPLOYMENT_TYPES = [
  { v: 'Full-time', l: 'Full-time' },
  { v: 'Part-time', l: 'Part-time' },
  { v: 'Contract', l: 'Contract' },
  { v: 'Internship', l: 'Internship' },
];

const DEPARTMENT_OPTIONS = [
  { v: 'Development', l: 'Development' },
  { v: 'Teaching', l: 'Teaching' },
  { v: 'Operations', l: 'Operations' },
  { v: 'Hub', l: 'Hub' },
  { v: 'Marketing', l: 'Marketing' },
  { v: 'Community', l: 'Community' },
];

const DEPARTMENT_FILTER_OPTIONS = [
  { v: '', l: 'All departments' },
  ...DEPARTMENT_OPTIONS,
];

function slugifyCode(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function careerStatusKey(c: AdminCareer): 'draft' | 'published' {
  return String(c.status || '').toLowerCase() === 'published' ? 'published' : 'draft';
}

function careerStatusLabel(c: AdminCareer): string {
  return careerStatusKey(c) === 'published' ? 'Published' : 'Draft';
}

/* ===== Reusable String List Editor ===== */

function BulletListField({
  label,
  placeholder,
  items,
  onChange,
  error,
}: {
  label: string;
  placeholder: string;
  items: string[];
  onChange: (next: string[]) => void;
  error?: string;
}) {
  const [draft, setDraft] = useState('');

  const addItem = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    onChange([...items, trimmed]);
    setDraft('');
  };

  return (
    <div className="fld" style={{ gridColumn: '1 / -1' }}>
      <label>{label}</label>
      <div className="row" style={{ gap: 8 }}>
        <input
          className="inp"
          placeholder={placeholder}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addItem();
            }
          }}
        />
        <button type="button" className="btn btn-line btn-sm" onClick={addItem}>
          <Ic name="plus" />
          Add
        </button>
      </div>
      {error && <span className="emsg">{error}</span>}
      {items.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
          {items.map((item, idx) => (
            <div
              key={`${idx}-${item}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '7px 10px',
                borderRadius: 8,
                border: '1px solid var(--line)',
                fontSize: 13,
              }}
            >
              <span style={{ flex: 1 }}>{item}</span>
              <button
                type="button"
                className="iconbtn sm"
                aria-label="Remove item"
                onClick={() => onChange(items.filter((_, i) => i !== idx))}
              >
                <Ic name="x" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ===== Delete Career Modal ===== */

function DeleteCareerModal({
  career,
  onDeleted,
}: {
  career: { id: string; title: string };
  onDeleted?: () => void;
}) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const deleteMut = useDeleteCareerMutation();
  const [err, setErr] = useState('');

  const handleDelete = async () => {
    setErr('');
    try {
      await deleteMut.mutateAsync(career.id);
      closeOverlays();
      toast(`Deleted role "${career.title}".`);
      onDeleted?.();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Unable to delete role.');
    }
  };

  return (
    <>
      <p style={{ marginBottom: 12 }}>
        Are you sure you want to permanently delete <b>{career.title}</b>? This cannot be undone.
      </p>
      {err && (
        <div className="callout bad" style={{ marginBottom: 12 }}>
          <Ic name="circle-alert" />
          <span>{err}</span>
        </div>
      )}
      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          disabled={deleteMut.isPending}
          onClick={closeOverlays}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          disabled={deleteMut.isPending}
          onClick={handleDelete}
        >
          {deleteMut.isPending ? 'Deleting…' : 'Delete role'}
        </button>
      </div>
    </>
  );
}

/* ===== Careers List Tab ===== */

const CAREERS_SORT_OPTIONS = [
  { v: 'sort_order', l: 'Display order' },
  { v: 'title', l: 'Title (A–Z)' },
  { v: 'department', l: 'Department (A–Z)' },
  { v: '-updated_at', l: 'Recently updated' },
  { v: '-created_at', l: 'Newest created' },
];

export function CmsCareersTab() {
  const navigate = useNavigate();
  const { openModal } = useOverlay();
  const { toast } = useToast();

  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [deptFilter, setDeptFilter] = useState('');
  const [empTypeFilter, setEmpTypeFilter] = useState('');
  const [sort, setSort] = useState('sort_order');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [page, setPage] = useState(1);
  const perPage = 10;
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const careersQ = useCareersListQuery({
    page,
    per_page: perPage,
    q: debouncedQuery || undefined,
    status: statusFilter === 'all' ? undefined : statusFilter,
    department: deptFilter || undefined,
    employment_type: empTypeFilter || undefined,
    sort,
  });

  const publishMut = usePublishCareerMutation();
  const unpublishMut = useUnpublishCareerMutation();

  const rows = careersQ.data?.data || [];
  const meta = careersQ.data?.meta;
  const totalPages = Math.max(1, meta?.last_page ?? 1);
  const totalRows = meta?.total ?? rows.length;
  const currentPage = meta?.current_page ?? page;

  const handleTogglePublish = async (c: AdminCareer) => {
    const published = careerStatusKey(c) === 'published';
    setBusyId(c.id);
    try {
      if (published) {
        await unpublishMut.mutateAsync(c.id);
        toast(`Moved "${c.title}" back to draft.`);
      } else {
        await publishMut.mutateAsync(c.id);
        toast(`Published "${c.title}" to the website.`);
      }
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to update role status.',
        'circle-alert',
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <ChipsBar
        chips={[
          { id: 'all', label: 'All statuses' },
          { id: 'published', label: 'Published' },
          { id: 'draft', label: 'Draft' },
        ]}
        active={statusFilter}
        onChange={(f) => {
          setStatusFilter(f as 'all' | 'published' | 'draft');
          setPage(1);
        }}
      />

      <div className="toolbar" style={{ flexWrap: 'wrap', gap: 8 }}>
        <SearchBox
          value={query}
          onChange={(v) => {
            setQuery(v);
            setPage(1);
          }}
          placeholder="Search roles, department, location"
        />
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <div style={{ minWidth: 165 }}>
            <CustomDropdown
              value={deptFilter}
              options={DEPARTMENT_FILTER_OPTIONS}
              onChange={(v) => {
                setDeptFilter(v);
                setPage(1);
              }}
              placeholder="All departments"
            />
          </div>
          <div style={{ minWidth: 140 }}>
            <CustomDropdown
              value={empTypeFilter}
              options={[{ v: '', l: 'All types' }, ...EMPLOYMENT_TYPES]}
              onChange={(v) => {
                setEmpTypeFilter(v);
                setPage(1);
              }}
              placeholder="All types"
            />
          </div>
          <div style={{ minWidth: 155 }}>
            <CustomDropdown
              value={sort}
              options={CAREERS_SORT_OPTIONS}
              onChange={(v) => {
                setSort(v);
                setPage(1);
              }}
            />
          </div>
          <button
            type="button"
            className="btn btn-brand btn-sm"
            onClick={() => navigate('/admin/cms/new/careers')}
          >
            <Ic name="plus" />
            New role
          </button>
        </div>
      </div>

      <Card>
        {careersQ.isLoading ? (
          <Loader label="Loading career roles…" />
        ) : careersQ.isError ? (
          <div className="callout bad">
            <Ic name="circle-alert" />
            <span>{(careersQ.error as Error)?.message || 'Unable to load career roles.'}</span>
            <button
              type="button"
              className="btn btn-line btn-sm"
              style={{ marginLeft: 'auto' }}
              onClick={() => careersQ.refetch()}
            >
              Retry
            </button>
          </div>
        ) : rows.length === 0 ? (
          <div className="empty">
            <Ic name="briefcase" />
            <p>No career roles match the current filters.</p>
          </div>
        ) : (
          <>
            <DataTable
              rows={rows}
              rowKey={(c) => c.id}
              onRowClick={(c) => navigate(`/admin/cms/edit/careers/${c.id}`)}
              cols={[
                {
                  header: 'Role',
                  className: 'col-title',
                  render: (c) => (
                    <div className="pc">
                      <span className="rt">
                        <Ic name="briefcase" />
                      </span>
                      <span>
                        <b>{c.title}</b>
                        {c.summary && (
                          <small className="sub">
                            {c.summary.slice(0, 75)}
                            {c.summary.length > 75 ? '…' : ''}
                          </small>
                        )}
                      </span>
                    </div>
                  ),
                },
                {
                  header: 'Department',
                  className: 'nowrap',
                  render: (c) => c.department || '—',
                },
                {
                  header: 'Type & Location',
                  className: 'nowrap',
                  render: (c) => (
                    <>
                      <span>{c.employment_type || '—'}</span>
                      {c.location && <small className="sub">{c.location}</small>}
                    </>
                  ),
                },
                {
                  header: 'Status',
                  className: 'nowrap',
                  render: (c) => <Pill status={careerStatusLabel(c)} />,
                },
                {
                  header: '',
                  className: 'ra',
                  render: (c) => {
                    const published = careerStatusKey(c) === 'published';
                    const busy = busyId === c.id;
                    return (
                      <div
                        className="row"
                        style={{ justifyContent: 'flex-end' }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          className="btn btn-line btn-sm"
                          onClick={() => navigate(`/admin/cms/edit/careers/${c.id}`)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${published ? 'btn-line' : 'btn-brand'}`}
                          disabled={busy}
                          onClick={() => handleTogglePublish(c)}
                        >
                          {busy ? '…' : published ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-line btn-sm"
                          title="Delete role"
                          onClick={() =>
                            openModal('Delete career role', () => <DeleteCareerModal career={c} />)
                          }
                        >
                          <Ic name="trash-2" />
                        </button>
                      </div>
                    );
                  },
                },
              ]}
            />
            <Pagination
              page={currentPage}
              totalPages={totalPages}
              totalRows={totalRows}
              perPage={perPage}
              onPageChange={setPage}
            />
          </>
        )}
      </Card>
    </>
  );
}

/* ===== Career Editor Page (Create & Edit) ===== */

export function CmsCareerEditor({ itemId }: { itemId?: string }) {
  const navigate = useNavigate();
  const { openModal } = useOverlay();
  const { toast } = useToast();

  const isNew = !itemId || itemId === 'new';
  const detailQ = useCareerDetailQuery(isNew ? null : itemId, !isNew);

  const createMut = useCreateCareerMutation();
  const updateMut = useUpdateCareerMutation();
  const publishMut = usePublishCareerMutation();
  const unpublishMut = useUnpublishCareerMutation();

  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [codeTouched, setCodeTouched] = useState(false);
  const [department, setDepartment] = useState('Teaching');
  const [employmentType, setEmploymentType] = useState('Full-time');
  const [location, setLocation] = useState('');
  const [sortOrder, setSortOrder] = useState('1');
  const [summary, setSummary] = useState('');
  const [responsibilities, setResponsibilities] = useState<string[]>([]);
  const [requirements, setRequirements] = useState<string[]>([]);
  const [hydratedId, setHydratedId] = useState<string | null>(null);
  const [fieldErrs, setFieldErrs] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState('');

  useEffect(() => {
    const c = detailQ.data;
    if (!c || isNew || hydratedId === c.id) return;
    setTitle(c.title || '');
    setCode(c.code || '');
    setCodeTouched(true);
    setDepartment(c.department || '');
    setEmploymentType(c.employment_type || 'Full-time');
    setLocation(c.location || '');
    setSortOrder(c.sort_order !== null && c.sort_order !== undefined ? String(c.sort_order) : '1');
    setSummary(c.summary || '');
    setResponsibilities(Array.isArray(c.responsibilities) ? c.responsibilities.filter(Boolean) : []);
    setRequirements(Array.isArray(c.requirements) ? c.requirements.filter(Boolean) : []);
    setHydratedId(c.id);
  }, [detailQ.data, isNew, hydratedId]);

  const isSaving = createMut.isPending || updateMut.isPending || publishMut.isPending;

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!title.trim()) next.title = 'Enter a role title.';
    if (isNew && !code.trim()) next.code = 'Enter a unique role code (e.g. frontend-instructor).';
    if (!department.trim()) next.department = 'Enter a department.';
    if (!location.trim()) next.location = 'Enter a location (e.g. Awka, Lagos, Remote).';
    if (!summary.trim()) next.summary = 'Enter a brief role summary.';
    setFieldErrs(next);
    return Object.keys(next).length === 0;
  };

  const saveCareer = async (andPublish = false): Promise<AdminCareer | null> => {
    setFormErr('');
    if (!validate()) return null;

    const orderNum = sortOrder.trim() ? Number(sortOrder) : undefined;

    try {
      let saved: AdminCareer;
      if (isNew) {
        const payload: CreateCareerPayload = {
          code: slugifyCode(code),
          title: title.trim(),
          department: department.trim(),
          employment_type: employmentType,
          location: location.trim(),
          summary: summary.trim(),
          responsibilities,
          requirements,
          sort_order: orderNum,
        };
        saved = await createMut.mutateAsync(payload);
      } else {
        const payload: UpdateCareerPayload = {
          title: title.trim(),
          department: department.trim(),
          employment_type: employmentType,
          location: location.trim(),
          summary: summary.trim(),
          responsibilities,
          requirements,
          sort_order: orderNum,
        };
        saved = await updateMut.mutateAsync({ id: itemId!, payload });
      }

      if (andPublish && saved.id) {
        await publishMut.mutateAsync(saved.id);
      }

      return saved;
    } catch (err) {
      if (err instanceof ApiError) {
        const next: Record<string, string> = {};
        for (const [k, msgs] of Object.entries(err.errors || {})) {
          if (msgs[0]) next[k] = msgs[0];
        }
        setFieldErrs(next);
        setFormErr(err.message);
      } else {
        setFormErr('Unable to save career role.');
      }
      return null;
    }
  };

  if (!isNew && detailQ.isLoading) {
    return <Loader label="Loading career role…" />;
  }

  if (!isNew && detailQ.isError) {
    return (
      <Card>
        <div className="callout bad">
          <Ic name="circle-alert" />
          <span>{(detailQ.error as Error)?.message || 'Unable to load career role.'}</span>
          <div className="row" style={{ marginLeft: 'auto', gap: 8 }}>
            <Link className="btn btn-line btn-sm" to="/admin/cms?tab=careers">
              Back to careers
            </Link>
            <button
              type="button"
              className="btn btn-line btn-sm"
              onClick={() => detailQ.refetch()}
            >
              Retry
            </button>
          </div>
        </div>
      </Card>
    );
  }

  const isPublished = detailQ.data ? careerStatusKey(detailQ.data) === 'published' : false;

  return (
    <>
      <div className="phd">
        <div>
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/admin/cms?tab=careers">Website CMS</Link>
            <Ic name="chevron-right" />
            <span>Careers</span>
          </nav>
          <h1>{isNew ? 'New career role' : title || 'Edit career role'}</h1>
          <p>
            {isNew
              ? 'Create a job opening for the TFN Academy Careers page.'
              : `Code: ${code} · Status: ${isPublished ? 'Published' : 'Draft'}`}
          </p>
        </div>
        <div className="pha" style={{ gap: 8 }}>
          <Link className="btn btn-line btn-sm" to="/admin/cms?tab=careers">
            Back to careers
          </Link>
          {!isNew && detailQ.data && isPublished && (
            <button
              type="button"
              className="btn btn-line btn-sm"
              disabled={unpublishMut.isPending}
              onClick={async () => {
                try {
                  await unpublishMut.mutateAsync(itemId!);
                  toast('Moved back to draft.');
                } catch (err) {
                  toast(
                    err instanceof ApiError ? err.message : 'Unable to unpublish role.',
                    'circle-alert',
                  );
                }
              }}
            >
              Unpublish
            </button>
          )}
          {!isNew && detailQ.data && (
            <button
              type="button"
              className="btn btn-line btn-sm"
              onClick={() =>
                openModal('Delete career role', () => (
                  <DeleteCareerModal
                    career={{ id: detailQ.data!.id, title: detailQ.data!.title }}
                    onDeleted={() => navigate('/admin/cms?tab=careers')}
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

      <div className="cols c21">
        <div>
          <Card
            title="Role details"
            right={
              <div className="row" style={{ gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-line btn-sm"
                  disabled={isSaving}
                  onClick={async () => {
                    const saved = await saveCareer(false);
                    if (saved) {
                      toast(isNew ? 'Role saved as draft.' : 'Changes saved.');
                      navigate('/admin/cms?tab=careers');
                    }
                  }}
                >
                  {isSaving ? 'Saving…' : isNew ? 'Save as draft' : 'Save changes'}
                </button>
                <button
                  type="button"
                  className="btn btn-brand btn-sm"
                  disabled={isSaving}
                  onClick={async () => {
                    const saved = await saveCareer(true);
                    if (saved) {
                      toast('Published to the website.');
                      navigate('/admin/cms?tab=careers');
                    }
                  }}
                >
                  Save &amp; publish
                </button>
              </div>
            }
          >
            {formErr && (
              <div className="callout bad" style={{ marginBottom: 14 }}>
                <Ic name="circle-alert" />
                <span>{formErr}</span>
              </div>
            )}

            <div className="fgrid">
              <div className="fld">
                <label>Role title</label>
                <input
                  className="inp"
                  placeholder="e.g. Frontend Instructor"
                  value={title}
                  onChange={(e) => {
                    const next = e.target.value;
                    setTitle(next);
                    if (isNew && !codeTouched) setCode(slugifyCode(next));
                    setFieldErrs((prev) => ({ ...prev, title: '' }));
                  }}
                />
                {fieldErrs.title && <span className="emsg">{fieldErrs.title}</span>}
              </div>

              <div className="fld">
                <label>Role code</label>
                <input
                  className="inp"
                  placeholder="e.g. frontend-instructor"
                  value={code}
                  disabled={!isNew}
                  onChange={(e) => {
                    setCodeTouched(true);
                    setCode(e.target.value);
                    setFieldErrs((prev) => ({ ...prev, code: '' }));
                  }}
                />
                <small className="muted">
                  {isNew
                    ? 'Unique slug identifier (cannot be changed after creation).'
                    : 'Code cannot be changed after creation.'}
                </small>
                {fieldErrs.code && <span className="emsg">{fieldErrs.code}</span>}
              </div>

              <div className="fld">
                <label>Department</label>
                <CustomDropdown
                  value={department}
                  options={
                    department && !DEPARTMENT_OPTIONS.some((d) => d.v === department)
                      ? [{ v: department, l: department }, ...DEPARTMENT_OPTIONS]
                      : DEPARTMENT_OPTIONS
                  }
                  onChange={(v) => {
                    setDepartment(v);
                    setFieldErrs((prev) => ({ ...prev, department: '' }));
                  }}
                  placeholder="Select department"
                />
                {fieldErrs.department && <span className="emsg">{fieldErrs.department}</span>}
              </div>

              <div className="fld">
                <label>Employment type</label>
                <CustomDropdown
                  value={employmentType}
                  options={EMPLOYMENT_TYPES}
                  onChange={setEmploymentType}
                />
                {fieldErrs.employment_type && (
                  <span className="emsg">{fieldErrs.employment_type}</span>
                )}
              </div>

              <div className="fld">
                <label>Location</label>
                <input
                  className="inp"
                  placeholder="e.g. Hybrid, Lagos or Awka"
                  value={location}
                  onChange={(e) => {
                    setLocation(e.target.value);
                    setFieldErrs((prev) => ({ ...prev, location: '' }));
                  }}
                />
                {fieldErrs.location && <span className="emsg">{fieldErrs.location}</span>}
              </div>

              <div className="fld">
                <label>Display order</label>
                <input
                  type="number"
                  min={0}
                  className="inp"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                />
                {fieldErrs.sort_order && <span className="emsg">{fieldErrs.sort_order}</span>}
              </div>

              <div className="fld" style={{ gridColumn: '1 / -1' }}>
                <label>Summary</label>
                <textarea
                  className="inp"
                  rows={3}
                  placeholder="Short overview of the role."
                  value={summary}
                  onChange={(e) => {
                    setSummary(e.target.value);
                    setFieldErrs((prev) => ({ ...prev, summary: '' }));
                  }}
                />
                {fieldErrs.summary && <span className="emsg">{fieldErrs.summary}</span>}
              </div>

              <BulletListField
                label="Responsibilities"
                placeholder="Type a responsibility and press Enter"
                items={responsibilities}
                onChange={setResponsibilities}
                error={fieldErrs.responsibilities}
              />

              <BulletListField
                label="Requirements"
                placeholder="Type a requirement and press Enter"
                items={requirements}
                onChange={setRequirements}
                error={fieldErrs.requirements}
              />
            </div>
          </Card>
        </div>

        <div>
          <div className="cms-prev-wrap">
            <div className="cms-prev-label">
              <Ic name="eye" />
              Live website preview
            </div>
            <div className="cms-prev-card" style={{ textAlign: 'left' }}>
              <div className="row" style={{ gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                {department && <span className="pl info">{department}</span>}
                {employmentType && <span className="pl mute">{employmentType}</span>}
                {location && <span className="pl mute">{location}</span>}
              </div>
              <h3 style={{ marginBottom: 6 }}>{title || 'Role title'}</h3>
              <p style={{ fontSize: 13.5, marginBottom: 12 }}>
                {summary || 'Role summary will appear here.'}
              </p>

              {responsibilities.length > 0 && (
                <>
                  <b style={{ fontSize: 12.5, display: 'block', marginBottom: 4 }}>
                    Responsibilities
                  </b>
                  <ul style={{ margin: '0 0 12px', paddingLeft: 18, fontSize: 13 }}>
                    {responsibilities.map((r, i) => (
                      <li key={i} style={{ marginBottom: 3 }}>
                        {r}
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {requirements.length > 0 && (
                <>
                  <b style={{ fontSize: 12.5, display: 'block', marginBottom: 4 }}>Requirements</b>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13 }}>
                    {requirements.map((r, i) => (
                      <li key={i} style={{ marginBottom: 3 }}>
                        {r}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
