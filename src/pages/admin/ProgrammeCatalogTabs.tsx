import { useEffect, useState } from 'react';
import { useOverlay } from '@/app/providers/OverlayContext';
import { useToast } from '@/app/providers/ToastContext';
import { ApiError } from '@/core/api';
import type { CertificationItem } from '@/core/api/programmes.types';
import {
  useCertificationDetailQuery,
  useCertificationsListQuery,
  useCreateCertificationMutation,
  useCreateProgrammeCategoryMutation,
  useDeleteCertificationMutation,
  useProgrammeCategoriesQuery,
  useRenameCertificationMutation,
} from '@/hooks/queries';
import { Ic } from '@/shared/components/Icon';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { DataTable, Pagination, SearchBox } from '@/shared/components/ui/DataTable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { Loader } from '@/shared/components/ui/Loader';
import { Card } from '@/shared/components/ui/PageHeader';
import { ago, fDY } from '@/shared/utils/format';
import { safeDate } from './generalHelpers';

/* ===== Certification Modals ===== */

function CertificationFormModal({ cert }: { cert?: CertificationItem }) {
  const isEdit = Boolean(cert);
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const createMut = useCreateCertificationMutation();
  const renameMut = useRenameCertificationMutation();

  const [name, setName] = useState(cert?.name || '');
  const [errMsg, setErrMsg] = useState('');
  const [fieldErr, setFieldErr] = useState('');

  const isBusy = createMut.isPending || renameMut.isPending;

  const handleSubmit = async () => {
    setErrMsg('');
    setFieldErr('');
    const trimmed = name.trim();
    if (!trimmed) {
      setFieldErr('Enter a certification name.');
      return;
    }

    try {
      if (isEdit && cert) {
        if (trimmed === cert.name) {
          closeOverlays();
          toast('No changes to save');
          return;
        }
        await renameMut.mutateAsync({ id: cert.id, payload: { name: trimmed } });
        closeOverlays();
        toast(`Renamed to "${trimmed}"`);
      } else {
        await createMut.mutateAsync({ name: trimmed });
        closeOverlays();
        toast(`"${trimmed}" created`);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setFieldErr(err.errors.name?.[0] || '');
        if (!err.errors.name?.[0]) setErrMsg(err.message);
      } else {
        setErrMsg(
          isEdit
            ? 'Unable to rename certification right now.'
            : 'Unable to create certification right now.',
        );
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

      <div className="fld">
        <label htmlFor="cert-name">Certification name</label>
        <input
          id="cert-name"
          className="inp"
          placeholder="e.g. Google Cloud Digital Leader"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (fieldErr) setFieldErr('');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleSubmit();
            }
          }}
          disabled={isBusy}
          autoFocus
        />
        {fieldErr && <span className="emsg">{fieldErr}</span>}
      </div>

      <div className="mf">
        <button type="button" className="btn btn-line" onClick={closeOverlays} disabled={isBusy}>
          Cancel
        </button>
        <button type="button" className="btn btn-brand" onClick={handleSubmit} disabled={isBusy}>
          {isBusy
            ? isEdit
              ? 'Saving…'
              : 'Creating…'
            : isEdit
            ? 'Save name'
            : 'Create certification'}
        </button>
      </div>
    </>
  );
}

function RenameCertificationModal({ certId }: { certId: string }) {
  const detailQ = useCertificationDetailQuery(certId);

  if (detailQ.isLoading) {
    return <Loader label="Loading certification…" />;
  }

  if (detailQ.isError || !detailQ.data) {
    return (
      <div className="callout bad">
        <Ic name="circle-alert" />
        <span>{(detailQ.error as Error)?.message || 'Unable to load certification.'}</span>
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

  return <CertificationFormModal cert={detailQ.data} />;
}

function CertificationDetailModal({ certId }: { certId: string }) {
  const { openModal, closeOverlays } = useOverlay();
  const detailQ = useCertificationDetailQuery(certId);

  if (detailQ.isLoading) {
    return <Loader label="Loading certification details…" />;
  }

  if (detailQ.isError || !detailQ.data) {
    return (
      <div className="callout bad">
        <Ic name="circle-alert" />
        <span>{(detailQ.error as Error)?.message || 'Unable to load certification details.'}</span>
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

  const cert = detailQ.data;
  const linkedProgs = Array.isArray(cert.programmes) ? cert.programmes : [];

  return (
    <>
      <div className="dsec">
        <h5>Details</h5>
        <dl className="kvl">
          <div>
            <dt>Name</dt>
            <dd>{cert.name}</dd>
          </div>
          {cert.slug && (
            <div>
              <dt>Slug</dt>
              <dd>{cert.slug}</dd>
            </div>
          )}
          {cert.description && (
            <div>
              <dt>Description</dt>
              <dd>{cert.description}</dd>
            </div>
          )}
          <div>
            <dt>Linked programmes</dt>
            <dd>
              {typeof cert.programmes_count === 'number'
                ? cert.programmes_count
                : linkedProgs.length}
            </dd>
          </div>
          {cert.created_at && (
            <div>
              <dt>Created</dt>
              <dd>{fDY(safeDate(cert.created_at))}</dd>
            </div>
          )}
          {cert.updated_at && (
            <div>
              <dt>Last updated</dt>
              <dd>{ago(safeDate(cert.updated_at))}</dd>
            </div>
          )}
        </dl>
      </div>

      {linkedProgs.length > 0 && (
        <div className="dsec">
          <h5>Programmes using this certification</h5>
          <div className="tagl">
            {linkedProgs.map((p) => (
              <span key={p.id} className="tg">
                {p.name || p.title || p.id}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="mf">
        <button type="button" className="btn btn-line" onClick={closeOverlays}>
          Close
        </button>
        <button
          type="button"
          className="btn btn-line"
          onClick={() =>
            openModal('Rename certification', () => <RenameCertificationModal certId={cert.id} />)
          }
        >
          <Ic name="pencil" />
          Rename
        </button>
        <button
          type="button"
          className="btn btn-brand"
          onClick={() =>
            openModal('Delete certification', () => (
              <ConfirmDeleteCertificationModal cert={cert} />
            ))
          }
        >
          <Ic name="trash-2" />
          Delete
        </button>
      </div>
    </>
  );
}

function ConfirmDeleteCertificationModal({ cert }: { cert: CertificationItem }) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const deleteMut = useDeleteCertificationMutation();
  const [errMsg, setErrMsg] = useState('');

  const handleDelete = async () => {
    setErrMsg('');
    try {
      await deleteMut.mutateAsync(cert.id);
      closeOverlays();
      toast(`"${cert.name}" deleted`);
    } catch (err) {
      setErrMsg(err instanceof ApiError ? err.message : 'Unable to delete certification.');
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

      <div className="callout bad">
        <Ic name="circle-alert" />
        <span>
          Deleting <b>{cert.name}</b> removes it from the certifications catalog. Programmes
          currently referencing it may block deletion or lose this link.
        </span>
      </div>

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          onClick={closeOverlays}
          disabled={deleteMut.isPending}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          onClick={handleDelete}
          disabled={deleteMut.isPending}
        >
          {deleteMut.isPending ? 'Deleting…' : 'Delete certification'}
        </button>
      </div>
    </>
  );
}

/* ===== Create Category Modal ===== */

function CreateCategoryModal() {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const createMut = useCreateProgrammeCategoryMutation();

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [sortOrder, setSortOrder] = useState('');
  const [errMsg, setErrMsg] = useState('');
  const [fieldErrs, setFieldErrs] = useState<Record<string, string[]>>({});

  const handleSubmit = async () => {
    setErrMsg('');
    setFieldErrs({});
    const trimmedName = name.trim();
    const nextErrs: Record<string, string[]> = {};
    if (!trimmedName) nextErrs.name = ['Enter a category name.'];
    if (sortOrder.trim()) {
      const n = Number(sortOrder);
      if (Number.isNaN(n) || !Number.isInteger(n) || n < 0) {
        nextErrs.sort_order = ['Enter a whole number (0 or higher).'];
      }
    }
    if (Object.keys(nextErrs).length) {
      setFieldErrs(nextErrs);
      return;
    }

    try {
      await createMut.mutateAsync({
        name: trimmedName,
        slug: slug.trim() || undefined,
        description: description.trim() || undefined,
        sort_order: sortOrder.trim() ? Number(sortOrder) : undefined,
      });
      closeOverlays();
      toast(`Category "${trimmedName}" created`);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrMsg(err.message);
        setFieldErrs(err.errors);
      } else {
        setErrMsg('Unable to create category right now.');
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
          <label htmlFor="cat-name">Category name</label>
          <input
            id="cat-name"
            className="inp"
            placeholder="e.g. Data & AI"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={createMut.isPending}
            autoFocus
          />
          {fieldErrs.name?.[0] && <span className="emsg">{fieldErrs.name[0]}</span>}
        </div>

        <div className="fld">
          <label htmlFor="cat-slug">Slug (optional)</label>
          <input
            id="cat-slug"
            className="inp"
            placeholder="e.g. data-ai"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            disabled={createMut.isPending}
          />
          {fieldErrs.slug?.[0] && <span className="emsg">{fieldErrs.slug[0]}</span>}
        </div>
      </div>

      <div className="fld" style={{ marginTop: 12 }}>
        <label htmlFor="cat-desc">Description (optional)</label>
        <textarea
          id="cat-desc"
          rows={3}
          className="inp"
          placeholder="Short summary of programmes in this category"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          disabled={createMut.isPending}
        />
        {fieldErrs.description?.[0] && <span className="emsg">{fieldErrs.description[0]}</span>}
      </div>

      <div className="fld">
        <label htmlFor="cat-order">Display order (optional)</label>
        <input
          id="cat-order"
          type="number"
          min="0"
          step="1"
          className="inp"
          placeholder="e.g. 1"
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
          disabled={createMut.isPending}
        />
        {fieldErrs.sort_order?.[0] && <span className="emsg">{fieldErrs.sort_order[0]}</span>}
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
          disabled={createMut.isPending}
        >
          {createMut.isPending ? 'Creating…' : 'Create category'}
        </button>
      </div>
    </>
  );
}

/* ===== Categories Tab ===== */

export function ProgrammeCategoriesTab() {
  const { openModal } = useOverlay();
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [sort, setSort] = useState('sort_order');
  const [page, setPage] = useState(1);
  const perPage = 10;

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const catsQ = useProgrammeCategoriesQuery({
    page,
    per_page: perPage,
    q: debouncedQuery || undefined,
    sort,
  });

  const rows = catsQ.data?.data || [];
  const meta = catsQ.data?.meta;
  const totalPages = Math.max(1, meta?.last_page ?? 1);
  const totalRows = meta?.total ?? rows.length;
  const currentPage = meta?.current_page ?? page;

  return (
    <>
      <div className="toolbar">
        <SearchBox
          value={query}
          onChange={(v) => {
            setQuery(v);
            setPage(1);
          }}
          placeholder="Search categories"
        />
        <div className="row" style={{ gap: 8 }}>
          <div style={{ minWidth: 155 }}>
            <CustomDropdown
              value={sort}
              options={[
                { v: 'sort_order', l: 'Display order' },
                { v: 'name', l: 'Name (A–Z)' },
                { v: '-name', l: 'Name (Z–A)' },
              ]}
              onChange={(v) => {
                setSort(v);
                setPage(1);
              }}
            />
          </div>
          <span className="muted">
            {catsQ.isLoading
              ? 'Loading…'
              : `${totalRows} categor${totalRows === 1 ? 'y' : 'ies'}`}
          </span>
          <button
            type="button"
            className="btn btn-brand btn-sm"
            onClick={() => openModal('New category', () => <CreateCategoryModal />)}
          >
            <Ic name="plus" />
            New category
          </button>
        </div>
      </div>

      {catsQ.isError && (
        <div className="callout bad" style={{ marginBottom: 16 }}>
          <Ic name="circle-alert" />
          <span>{(catsQ.error as Error)?.message || 'Unable to load programme categories.'}</span>
          <button
            type="button"
            className="btn btn-line btn-sm"
            style={{ marginLeft: 'auto' }}
            onClick={() => catsQ.refetch()}
          >
            Retry
          </button>
        </div>
      )}

      <Card>
        {catsQ.isLoading ? (
          <Loader label="Loading programme categories…" />
        ) : rows.length ? (
          <>
            <DataTable
              rows={rows}
              rowKey={(c) => c.id}
              emptyTitle="No categories found"
              emptyText="Try a different search term."
              cols={[
                {
                  header: 'Category',
                  render: (c) => (
                    <>
                      <b>{c.name}</b>
                      {c.description && <small className="sub">{c.description}</small>}
                    </>
                  ),
                },
                {
                  header: 'Slug',
                  className: 'nowrap',
                  render: (c) =>
                    c.slug ? <span className="muted">{c.slug}</span> : <span className="muted">—</span>,
                },
                {
                  header: 'Order',
                  className: 'nowrap',
                  render: (c) =>
                    typeof c.sort_order === 'number' ? c.sort_order : <span className="muted">—</span>,
                },
                {
                  header: 'Programmes',
                  className: 'nowrap',
                  render: (c) =>
                    typeof c.programmes_count === 'number' ? (
                      c.programmes_count
                    ) : (
                      <span className="muted">—</span>
                    ),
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
            title="No categories found"
            text={debouncedQuery ? 'Try clearing your search.' : 'No programme categories exist yet.'}
            icon="layers"
          />
        )}
      </Card>
    </>
  );
}

/* ===== Certifications Tab (Full CRUD) ===== */

export function CertificationsTab() {
  const { openModal } = useOverlay();

  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [sort, setSort] = useState('name');
  const [page, setPage] = useState(1);
  const perPage = 10;

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const certsQ = useCertificationsListQuery({
    page,
    per_page: perPage,
    q: debouncedQuery || undefined,
    sort,
  });

  const rows = certsQ.data?.data || [];
  const meta = certsQ.data?.meta;
  const totalPages = Math.max(1, meta?.last_page ?? 1);
  const totalRows = meta?.total ?? rows.length;
  const currentPage = meta?.current_page ?? page;

  return (
    <>
      <div className="toolbar">
        <SearchBox
          value={query}
          onChange={(v) => {
            setQuery(v);
            setPage(1);
          }}
          placeholder="Search certifications"
        />
        <div className="row" style={{ gap: 8 }}>
          <div style={{ minWidth: 155 }}>
            <CustomDropdown
              value={sort}
              options={[
                { v: 'name', l: 'Name (A–Z)' },
                { v: '-name', l: 'Name (Z–A)' },
                { v: '-created_at', l: 'Newest first' },
                { v: 'created_at', l: 'Oldest first' },
              ]}
              onChange={(v) => {
                setSort(v);
                setPage(1);
              }}
            />
          </div>
          <span className="muted">
            {certsQ.isLoading
              ? 'Loading…'
              : `${totalRows} certification${totalRows === 1 ? '' : 's'}`}
          </span>
          <button
            type="button"
            className="btn btn-brand btn-sm"
            onClick={() => openModal('New certification', () => <CertificationFormModal />)}
          >
            <Ic name="plus" />
            New certification
          </button>
        </div>
      </div>

      {certsQ.isError && (
        <div className="callout bad" style={{ marginBottom: 16 }}>
          <Ic name="circle-alert" />
          <span>{(certsQ.error as Error)?.message || 'Unable to load certifications.'}</span>
          <button
            type="button"
            className="btn btn-line btn-sm"
            style={{ marginLeft: 'auto' }}
            onClick={() => certsQ.refetch()}
          >
            Retry
          </button>
        </div>
      )}

      <Card>
        {certsQ.isLoading ? (
          <Loader label="Loading certifications…" />
        ) : rows.length ? (
          <>
            <DataTable
              rows={rows}
              rowKey={(c) => c.id}
              onRowClick={(c) =>
                openModal('Certification details', () => (
                  <CertificationDetailModal certId={c.id} />
                ))
              }
              emptyTitle="No certifications found"
              emptyText="Create industry certifications that programmes prepare learners for."
              cols={[
                {
                  header: 'Certification',
                  render: (c) => (
                    <div className="row" style={{ gap: 8 }}>
                      <Ic name="award" />
                      <b>{c.name}</b>
                    </div>
                  ),
                },
                {
                  header: 'Programmes',
                  className: 'nowrap',
                  render: (c) =>
                    typeof c.programmes_count === 'number' ? (
                      c.programmes_count
                    ) : (
                      <span className="muted">—</span>
                    ),
                },
                {
                  header: 'Added',
                  className: 'nowrap',
                  render: (c) =>
                    c.created_at ? ago(safeDate(c.created_at)) : <span className="muted">—</span>,
                },
                {
                  header: '',
                  className: 'ra',
                  render: (c) => (
                    <div className="row" style={{ gap: 6, justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        className="btn btn-line btn-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          openModal('Certification details', () => (
                            <CertificationDetailModal certId={c.id} />
                          ));
                        }}
                      >
                        <Ic name="eye" />
                        View
                      </button>
                      <button
                        type="button"
                        className="btn btn-line btn-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          openModal('Rename certification', () => (
                            <RenameCertificationModal certId={c.id} />
                          ));
                        }}
                      >
                        <Ic name="pencil" />
                        Rename
                      </button>
                      <button
                        type="button"
                        className="btn btn-line btn-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          openModal('Delete certification', () => (
                            <ConfirmDeleteCertificationModal cert={c} />
                          ));
                        }}
                      >
                        <Ic name="trash-2" />
                        Delete
                      </button>
                    </div>
                  ),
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
            title={debouncedQuery ? 'No certifications match' : 'No certifications yet'}
            text={
              debouncedQuery
                ? 'Try clearing your search.'
                : 'Add industry certifications (e.g. AWS, Google Cloud) so they can be linked to programmes.'
            }
            icon="award"
          />
        )}
      </Card>
    </>
  );
}
