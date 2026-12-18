import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOverlay } from '@/app/providers/OverlayContext';
import { useToast } from '@/app/providers/ToastContext';
import { ApiError } from '@/core/api';
import type { CreateProgrammePayload } from '@/core/api/programmes.types';
import {
  useCreateProgrammeMutation,
  useProgrammeCategoriesQuery,
  useProgrammesListQuery,
} from '@/hooks/queries';
import { Ic } from '@/shared/components/Icon';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { DataTable, Pagination, SearchBox } from '@/shared/components/ui/DataTable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { Loader } from '@/shared/components/ui/Loader';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ChipsBar, TabsBar } from '@/shared/components/ui/TabsBar';
import { CohortFormModal } from './CohortsPage';
import { CertificationsTab, ProgrammeCategoriesTab } from './ProgrammeCatalogTabs';
import {
  ConfirmDeleteProgrammeModal,
  displayProgrammeStatus,
  programmeCategoryNameOf,
  programmeCertNamesOf,
  ProgrammeEditorPage,
  programmeModulesCountOf,
  programmeVersionOf,
} from './ProgrammeEditorPage';

export { ProgrammeEditorPage };

/* ===== Create Programme Modal ===== */

function PromptCreateCohortModal({
  programmeId,
  programmeName,
}: {
  programmeId: string;
  programmeName: string;
}) {
  const { openModal, closeOverlays } = useOverlay();

  return (
    <>
      <p style={{ marginBottom: 14 }}>
        <b>{programmeName}</b> has been created as a draft. Would you like to create its first
        cohort now (dates, capacity, schedule, and lead facilitator), or continue setting up the
        programme details and curriculum first?
      </p>
      <div className="mf">
        <button type="button" className="btn btn-line" onClick={closeOverlays}>
          Continue editing programme
        </button>
        <button
          type="button"
          className="btn btn-brand"
          onClick={() =>
            openModal(`Create cohort — ${programmeName}`, () => (
              <CohortFormModal defaultProg={programmeId} defaultProgName={programmeName} />
            ))
          }
        >
          <Ic name="plus" />
          Create cohort now
        </button>
      </div>
    </>
  );
}

function CreateProgrammeModal() {
  const { openModal, closeOverlays } = useOverlay();
  const { toast } = useToast();
  const navigate = useNavigate();

  const catsQ = useProgrammeCategoriesQuery({ per_page: 100, sort: 'sort_order' });
  const createMut = useCreateProgrammeMutation();

  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [tagline, setTagline] = useState('');
  const [icon, setIcon] = useState('');
  const [sortOrder, setSortOrder] = useState('');
  const [isKids, setIsKids] = useState(false);
  const [needToKnow, setNeedToKnow] = useState('');
  const [ableToDo, setAbleToDo] = useState('');
  const [realWorldProblem, setRealWorldProblem] = useState('');
  const [proofProject, setProofProject] = useState('');
  const [careerTranslation, setCareerTranslation] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [toolsText, setToolsText] = useState('');

  const [errMsg, setErrMsg] = useState('');
  const [fieldErrs, setFieldErrs] = useState<Record<string, string[]>>({});

  const catOptions = useMemo(
    () => (catsQ.data?.data || []).map((c) => ({ v: c.id, l: c.name })),
    [catsQ.data],
  );

  const handleCreate = async () => {
    setErrMsg('');
    setFieldErrs({});

    const nextErrs: Record<string, string[]> = {};
    if (!name.trim()) nextErrs.name = ['Enter a programme name.'];
    if (!categoryId) nextErrs.category_id = ['Choose a category.'];
    if (sortOrder.trim() !== '') {
      const n = Number(sortOrder);
      if (Number.isNaN(n) || !Number.isInteger(n) || n < 0) {
        nextErrs.sort_order = ['Enter a whole number (0 or higher).'];
      }
    }
    if (Object.keys(nextErrs).length) {
      setFieldErrs(nextErrs);
      return;
    }

    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const payload: CreateProgrammePayload = {
      name: name.trim(),
      category_id: categoryId,
      tagline: tagline.trim() || undefined,
      short_name: shortName.trim() || undefined,
      icon: icon.trim() || undefined,
      need_to_know: needToKnow.trim() || undefined,
      able_to_do: ableToDo.trim() || undefined,
      real_world_problem: realWorldProblem.trim() || undefined,
      proof_project: proofProject.trim() || undefined,
      career_translation: careerTranslation.trim() || undefined,
      is_kids: isKids,
      sort_order: sortOrder.trim() !== '' ? Number(sortOrder) : undefined,
      tags: tags.length ? tags : undefined,
      tools_text: toolsText.trim() || undefined,
    };

    try {
      const created = await createMut.mutateAsync(payload);
      toast(`"${payload.name}" created as draft`);
      if (created?.id) {
        navigate(`/admin/programmes/${created.id}`);
        openModal('Create a cohort for this programme?', () => (
          <PromptCreateCohortModal programmeId={created.id} programmeName={payload.name} />
        ));
      } else {
        closeOverlays();
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setErrMsg(err.message);
        setFieldErrs(err.errors);
      } else {
        setErrMsg('Unable to create programme. Please try again.');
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

      {catsQ.isError && (
        <div className="callout warn" style={{ marginBottom: 14 }}>
          <Ic name="circle-alert" />
          <span>Unable to load programme categories.</span>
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

      <div className="fgrid">
        <div className="fld">
          <label htmlFor="np-name">Programme name</label>
          <input
            id="np-name"
            className="inp"
            placeholder="e.g. Cloud Engineering"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={createMut.isPending}
            autoFocus
          />
          {fieldErrs.name?.[0] && <span className="emsg">{fieldErrs.name[0]}</span>}
        </div>

        <div className="fld">
          <label htmlFor="np-short">Short name (optional)</label>
          <input
            id="np-short"
            className="inp"
            placeholder="e.g. Cloud"
            value={shortName}
            onChange={(e) => setShortName(e.target.value)}
            disabled={createMut.isPending}
          />
          {fieldErrs.short_name?.[0] && <span className="emsg">{fieldErrs.short_name[0]}</span>}
        </div>

        <div className="fld">
          <label>Category</label>
          <CustomDropdown
            value={categoryId}
            options={catOptions}
            onChange={setCategoryId}
            placeholder={catsQ.isLoading ? 'Loading categories…' : 'Choose a category'}
          />
          {fieldErrs.category_id?.[0] && <span className="emsg">{fieldErrs.category_id[0]}</span>}
        </div>

        <div className="fld">
          <label htmlFor="np-tags">Tags (comma separated)</label>
          <input
            id="np-tags"
            className="inp"
            placeholder="e.g. cloud, devops"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            disabled={createMut.isPending}
          />
          {fieldErrs.tags?.[0] && <span className="emsg">{fieldErrs.tags[0]}</span>}
        </div>

        <div className="fld">
          <label htmlFor="np-icon">Icon name (optional)</label>
          <input
            id="np-icon"
            className="inp"
            placeholder="e.g. cloud, code"
            value={icon}
            onChange={(e) => setIcon(e.target.value)}
            disabled={createMut.isPending}
          />
        </div>

        <div className="fld">
          <label htmlFor="np-order">Display order (optional)</label>
          <input
            id="np-order"
            type="number"
            min="0"
            step="1"
            className="inp"
            placeholder="e.g. 10"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            disabled={createMut.isPending}
          />
          {fieldErrs.sort_order?.[0] && <span className="emsg">{fieldErrs.sort_order[0]}</span>}
        </div>
      </div>

      <div className="fld" style={{ marginTop: 12 }}>
        <label htmlFor="np-tagline">Tagline / short description</label>
        <textarea
          id="np-tagline"
          className="inp"
          rows={2}
          placeholder="e.g. Build and run systems in the cloud"
          value={tagline}
          onChange={(e) => setTagline(e.target.value)}
          disabled={createMut.isPending}
        />
        {fieldErrs.tagline?.[0] && <span className="emsg">{fieldErrs.tagline[0]}</span>}
      </div>

      <div className="fgrid" style={{ marginTop: 12 }}>
        <div className="fld">
          <label htmlFor="np-need">What you need to know</label>
          <input
            id="np-need"
            className="inp"
            placeholder="e.g. Basic computer skills"
            value={needToKnow}
            onChange={(e) => setNeedToKnow(e.target.value)}
            disabled={createMut.isPending}
          />
        </div>
        <div className="fld">
          <label htmlFor="np-able">What you will be able to do</label>
          <input
            id="np-able"
            className="inp"
            placeholder="e.g. Deploy and monitor an application"
            value={ableToDo}
            onChange={(e) => setAbleToDo(e.target.value)}
            disabled={createMut.isPending}
          />
        </div>
        <div className="fld">
          <label htmlFor="np-prob">Real-world problem</label>
          <input
            id="np-prob"
            className="inp"
            placeholder="e.g. Unreliable hosting"
            value={realWorldProblem}
            onChange={(e) => setRealWorldProblem(e.target.value)}
            disabled={createMut.isPending}
          />
        </div>
        <div className="fld">
          <label htmlFor="np-proof">Proof project</label>
          <input
            id="np-proof"
            className="inp"
            placeholder="e.g. A deployed, monitored web app"
            value={proofProject}
            onChange={(e) => setProofProject(e.target.value)}
            disabled={createMut.isPending}
          />
        </div>
        <div className="fld">
          <label htmlFor="np-career">Career translation</label>
          <input
            id="np-career"
            className="inp"
            placeholder="e.g. Junior cloud engineer"
            value={careerTranslation}
            onChange={(e) => setCareerTranslation(e.target.value)}
            disabled={createMut.isPending}
          />
        </div>
        <div className="fld">
          <label htmlFor="np-tools">Tools text</label>
          <input
            id="np-tools"
            className="inp"
            placeholder="e.g. AWS, Docker, Linux"
            value={toolsText}
            onChange={(e) => setToolsText(e.target.value)}
            disabled={createMut.isPending}
          />
        </div>
      </div>

      <div className="swrow" style={{ marginTop: 10 }}>
        <b>Kids &amp; Teens programme</b>
        <button
          type="button"
          className={`swt ${isKids ? 'on' : ''}`}
          aria-pressed={isKids}
          disabled={createMut.isPending}
          onClick={() => setIsKids((v) => !v)}
        />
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
          onClick={handleCreate}
          disabled={createMut.isPending}
        >
          {createMut.isPending ? 'Creating…' : 'Create draft'}
        </button>
      </div>
    </>
  );
}

/* ===== Main Programmes Page ===== */

export function ProgrammesPage() {
  const { openModal } = useOverlay();
  const navigate = useNavigate();

  const [section, setSection] = useState('programmes');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('');
  const [featuredFilter, setFeaturedFilter] = useState('');
  const [kidsFilter, setKidsFilter] = useState('');
  const [sort, setSort] = useState('sort_order');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [page, setPage] = useState(1);
  const perPage = 10;

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const catsQ = useProgrammeCategoriesQuery(
    { per_page: 100, sort: 'sort_order' },
    section === 'programmes',
  );

  const listQ = useProgrammesListQuery(
    {
      page,
      per_page: perPage,
      q: debouncedQuery || undefined,
      category_id: categoryFilter === 'all' ? undefined : categoryFilter,
      status: statusFilter || undefined,
      is_featured:
        featuredFilter === 'true' ? true : featuredFilter === 'false' ? false : undefined,
      is_kids: kidsFilter === 'true' ? true : kidsFilter === 'false' ? false : undefined,
      sort,
    },
    section === 'programmes',
  );

  const rows = listQ.data?.data || [];
  const meta = listQ.data?.meta;
  const totalPages = Math.max(1, meta?.last_page ?? 1);
  const totalRows = meta?.total ?? rows.length;
  const currentPage = meta?.current_page ?? page;

  const categoryChips = useMemo(
    () => [
      { id: 'all', label: 'All' },
      ...(catsQ.data?.data || []).map((c) => ({
        id: c.id,
        label: c.name,
      })),
    ],
    [catsQ.data],
  );

  return (
    <>
      <PageHeader
        title="Programme library"
        sub="The single source for the website and the learning engine. Edit once, publish everywhere."
        actions={
          section === 'programmes' ? (
            <button
              type="button"
              className="btn btn-brand btn-sm"
              onClick={() =>
                openModal('New programme', () => <CreateProgrammeModal />, { wide: true })
              }
            >
              <Ic name="plus" />
              New programme
            </button>
          ) : undefined
        }
      />

      <TabsBar
        tabs={[
          { id: 'programmes', label: 'Programmes' },
          { id: 'categories', label: 'Categories' },
          { id: 'certifications', label: 'Certifications' },
        ]}
        active={section}
        onChange={setSection}
      />

      {section === 'categories' && <ProgrammeCategoriesTab />}

      {section === 'certifications' && <CertificationsTab />}

      {section === 'programmes' && (
        <>
          <ChipsBar
            chips={categoryChips}
            active={categoryFilter}
            onChange={(v) => {
              setCategoryFilter(v);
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
              placeholder="Search programmes"
            />
            <div className="row" style={{ gap: 8 }}>
              <div style={{ minWidth: 140 }}>
                <CustomDropdown
                  value={statusFilter}
                  options={[
                    { v: '', l: 'All statuses' },
                    { v: 'published', l: 'Published' },
                    { v: 'in_review', l: 'In review' },
                    { v: 'draft', l: 'Draft' },
                    { v: 'archived', l: 'Archived' },
                  ]}
                  onChange={(v) => {
                    setStatusFilter(v);
                    setPage(1);
                  }}
                />
              </div>
              <div style={{ minWidth: 130 }}>
                <CustomDropdown
                  value={featuredFilter}
                  options={[
                    { v: '', l: 'All visibility' },
                    { v: 'true', l: 'Featured' },
                    { v: 'false', l: 'Not featured' },
                  ]}
                  onChange={(v) => {
                    setFeaturedFilter(v);
                    setPage(1);
                  }}
                />
              </div>
              <div style={{ minWidth: 120 }}>
                <CustomDropdown
                  value={kidsFilter}
                  options={[
                    { v: '', l: 'All ages' },
                    { v: 'true', l: 'Kids & Teens' },
                    { v: 'false', l: 'Adult' },
                  ]}
                  onChange={(v) => {
                    setKidsFilter(v);
                    setPage(1);
                  }}
                />
              </div>
              <div style={{ minWidth: 150 }}>
                <CustomDropdown
                  value={sort}
                  options={[
                    { v: 'sort_order', l: 'Display order' },
                    { v: 'name', l: 'Name (A–Z)' },
                    { v: '-created_at', l: 'Newest first' },
                    { v: '-version', l: 'Version (high–low)' },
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
                  : `${totalRows} programme${totalRows === 1 ? '' : 's'}`}
              </span>
            </div>
          </div>

          {listQ.isError && (
            <div className="callout bad" style={{ marginBottom: 16 }}>
              <Ic name="circle-alert" />
              <span>{(listQ.error as Error)?.message || 'Unable to load programmes.'}</span>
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
              <Loader label="Loading programmes…" />
            ) : rows.length ? (
              <>
                <DataTable
                  rows={rows}
                  rowKey={(p) => p.id}
                  onRowClick={(p) => navigate(`/admin/programmes/${p.id}`)}
                  emptyTitle="No programmes match"
                  emptyText="Try a different filter or create a new programme."
                  cols={[
                    {
                      header: 'Programme',
                      className: 'col-title',
                      render: (p) => (
                        <>
                          <b>{p.name}</b>
                          {p.is_kids && (
                            <>
                              {' '}
                              <span className="pl info">Kids</span>
                            </>
                          )}
                          {p.is_featured && (
                            <>
                              {' '}
                              <span className="pl ok">Featured</span>
                            </>
                          )}
                          {p.tagline && <small className="sub">{p.tagline}</small>}
                        </>
                      ),
                    },
                    {
                      header: 'Category',
                      className: 'nowrap',
                      render: (p) => programmeCategoryNameOf(p),
                    },
                    {
                      header: 'Modules',
                      className: 'nowrap',
                      render: (p) => programmeModulesCountOf(p),
                    },
                    {
                      header: 'Certifications',
                      className: 'nowrap',
                      render: (p) =>
                        typeof p.certifications_count === 'number'
                          ? p.certifications_count
                          : programmeCertNamesOf(p).length,
                    },
                    {
                      header: 'Version',
                      className: 'nowrap',
                      render: (p) => `v${programmeVersionOf(p)}`,
                    },
                    {
                      header: 'Status',
                      className: 'nowrap',
                      render: (p) => <Pill status={displayProgrammeStatus(p.status)} />,
                    },
                    {
                      header: '',
                      className: 'ra',
                      render: (p) => (
                        <button
                          type="button"
                          className="btn btn-line btn-sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            openModal('Delete programme', () => (
                              <ConfirmDeleteProgrammeModal programme={p} />
                            ));
                          }}
                        >
                          <Ic name="trash-2" />
                          Delete
                        </button>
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
                title="No programmes found"
                text="Try clearing your filters or create your first programme."
                icon="book-open"
              />
            )}
          </Card>
        </>
      )}
    </>
  );
}
