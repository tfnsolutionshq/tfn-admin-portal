import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useOverlay } from '@/app/providers/OverlayContext';
import { useToast } from '@/app/providers/ToastContext';
import { ApiError } from '@/core/api';
import type {
  ProgrammeItem,
  ProgrammeLevelItem,
  ProgrammeLevelKind,
  ProgrammeStatus,
  SyncCurriculumPayload,
  UpdateProgrammePayload,
} from '@/core/api/programmes.types';
import {
  useCertificationsListQuery,
  useChangeProgrammeStatusMutation,
  useDeleteProgrammeMutation,
  usePreviewProgrammeMutation,
  useProgrammeCategoriesQuery,
  useProgrammeDetailQuery,
  useProgrammeVersionDetailQuery,
  useProgrammeVersionsQuery,
  usePublishProgrammeVersionMutation,
  useReorderModulesMutation,
  useSetProgrammeCertificationsMutation,
  useSetProgrammeTagsMutation,
  useSetProgrammeToolsMutation,
  useSyncCurriculumMutation,
  useUpdateProgrammeMutation,
  useUpdateProgrammeWebsiteMutation,
  useUploadProgrammeFileMutation,
} from '@/hooks/queries';
import { Ic } from '@/shared/components/Icon';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { DataTable, Pagination } from '@/shared/components/ui/DataTable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { Loader } from '@/shared/components/ui/Loader';
import { Card } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { TabsBar } from '@/shared/components/ui/TabsBar';
import { ago, fDY, ngn } from '@/shared/utils/format';
import { safeDate } from './generalHelpers';

/* ===== Shared Helpers ===== */

const STATUS_LABELS: Record<ProgrammeStatus, string> = {
  draft: 'Draft',
  in_review: 'In review',
  published: 'Published',
  archived: 'Archived',
};

export function normalizeProgrammeStatus(status?: string): ProgrammeStatus {
  const s = (status || 'draft').toLowerCase().replace(/[\s-]+/g, '_');
  if (s === 'published') return 'published';
  if (s === 'in_review') return 'in_review';
  if (s === 'archived') return 'archived';
  return 'draft';
}

export function displayProgrammeStatus(status?: string): string {
  return STATUS_LABELS[normalizeProgrammeStatus(status)] || status || 'Draft';
}

export function programmeCategoryIdOf(p: ProgrammeItem): string {
  if (p.category_id) return p.category_id;
  if (p.category && typeof p.category === 'object' && p.category.id) return p.category.id;
  return '';
}

export function programmeCategoryNameOf(p: ProgrammeItem): string {
  if (typeof p.category === 'string' && p.category.trim()) return p.category;
  if (p.category && typeof p.category === 'object' && p.category.name) return p.category.name;
  return p.category_name || '—';
}

export function programmeCertNamesOf(p: ProgrammeItem): string[] {
  if (!Array.isArray(p.certifications)) return [];
  return p.certifications
    .map((c) => (typeof c === 'string' ? c : c?.name || ''))
    .filter(Boolean);
}

export function programmeVersionOf(p: ProgrammeItem): number {
  return p.version ?? p.current_version ?? 1;
}

export function programmeModulesCountOf(p: ProgrammeItem): number {
  if (typeof p.modules_count === 'number') return p.modules_count;
  if (Array.isArray(p.levels)) {
    return p.levels.reduce((sum, lvl) => sum + (lvl.modules?.length || 0), 0);
  }
  return 0;
}

function formatAmountDisplay(raw: string | number | null | undefined): string {
  if (raw === null || raw === undefined || raw === '') return '';
  const cleaned = String(raw).replace(/[^0-9.]/g, '');
  if (!cleaned) return '';
  const [intPart, decPart] = cleaned.split('.');
  const strippedInt = intPart.replace(/^0+(?=\d)/, '');
  const formattedInt = strippedInt.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  if (decPart !== undefined) {
    // Strip trailing .00 when hydrating from backend decimal string like "180000.00"
    if (decPart === '00' && typeof raw !== 'string') return formattedInt;
    return `${formattedInt}.${decPart.slice(0, 2)}`;
  }
  return formattedInt;
}

function formatInitialPrice(raw: number | string | null | undefined): string {
  if (raw === null || raw === undefined || raw === '') return '';
  const num = Number(raw);
  if (Number.isNaN(num)) return '';
  const hasCents = Math.round(num * 100) % 100 !== 0;
  return hasCents ? formatAmountDisplay(num.toFixed(2)) : formatAmountDisplay(String(Math.round(num)));
}

function parseFormattedAmount(val: string): number | null {
  const cleaned = val.replace(/,/g, '').trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isNaN(num) ? null : num;
}

function normalizeLevelsForEditor(levels?: ProgrammeLevelItem[]): SyncCurriculumPayload['levels'] {
  if (!Array.isArray(levels) || !levels.length) return [];
  return levels.map((lvl) => ({
    id: lvl.id,
    kind: (lvl.kind || 'Single course') as ProgrammeLevelKind,
    prerequisites: lvl.prerequisites || '',
    expectations: lvl.expectations || '',
    modules: (lvl.modules || []).map((m) => ({
      id: m.id,
      name: m.name || '',
      description: m.description || '',
      is_capstone: Boolean(m.is_capstone),
      is_certification_prep: Boolean(m.is_certification_prep),
    })),
    projects: (lvl.projects || []).map((pr) => ({
      id: pr.id,
      label: pr.label || '',
      description: pr.description || '',
      is_capstone: Boolean(pr.is_capstone),
    })),
  }));
}

/* ===== Modals ===== */

export function ConfirmDeleteProgrammeModal({
  programme,
  onDeleted,
}: {
  programme: ProgrammeItem;
  onDeleted?: () => void;
}) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const deleteMut = useDeleteProgrammeMutation();
  const [errMsg, setErrMsg] = useState('');

  const handleDelete = async () => {
    setErrMsg('');
    try {
      await deleteMut.mutateAsync(programme.id);
      closeOverlays();
      toast(`"${programme.name}" deleted`);
      onDeleted?.();
    } catch (err) {
      setErrMsg(err instanceof ApiError ? err.message : 'Unable to delete programme.');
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
          Deleting <b>{programme.name}</b> permanently removes this programme. Programmes linked
          to active cohorts cannot be deleted.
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
          {deleteMut.isPending ? 'Deleting…' : 'Delete programme'}
        </button>
      </div>
    </>
  );
}

function ConfirmPublishVersionModal({ programme }: { programme: ProgrammeItem }) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const publishMut = usePublishProgrammeVersionMutation();
  const [errMsg, setErrMsg] = useState('');

  const nextVer = programmeVersionOf(programme) + 1;

  const handlePublish = async () => {
    setErrMsg('');
    try {
      await publishMut.mutateAsync(programme.id);
      closeOverlays();
      toast(`Version v${nextVer} published`);
    } catch (err) {
      setErrMsg(err instanceof ApiError ? err.message : 'Unable to publish new version.');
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

      <div className="callout">
        <Ic name="info" />
        <span>
          Publishing creates snapshot <b>v{nextVer}</b> of <b>{programme.name}</b>. Running
          cohorts stay pinned to the version they started with.
        </span>
      </div>

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          onClick={closeOverlays}
          disabled={publishMut.isPending}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          onClick={handlePublish}
          disabled={publishMut.isPending}
        >
          {publishMut.isPending ? 'Publishing…' : `Publish v${nextVer}`}
        </button>
      </div>
    </>
  );
}

function VersionSnapshotModal({
  programmeId,
  versionNumber,
  versionId,
}: {
  programmeId: string;
  versionNumber: number | string;
  versionId?: string;
}) {
  const { closeOverlays } = useOverlay();
  const detailQ = useProgrammeVersionDetailQuery(programmeId, versionNumber);
  const shouldFallbackToId =
    detailQ.isError &&
    detailQ.error instanceof ApiError &&
    detailQ.error.status === 404 &&
    Boolean(versionId) &&
    String(versionId) !== String(versionNumber);
  const fallbackQ = useProgrammeVersionDetailQuery(
    programmeId,
    versionId || '',
    shouldFallbackToId,
  );

  const activeQ = shouldFallbackToId ? fallbackQ : detailQ;

  if (detailQ.isLoading || (shouldFallbackToId && fallbackQ.isLoading)) {
    return <Loader label="Loading version snapshot…" />;
  }

  if (activeQ.isError || !activeQ.data) {
    return (
      <div className="callout bad">
        <Ic name="circle-alert" />
        <span>{(activeQ.error as Error)?.message || 'Unable to load version snapshot.'}</span>
        <button
          type="button"
          className="btn btn-line btn-sm"
          style={{ marginLeft: 'auto' }}
          onClick={() => activeQ.refetch()}
        >
          Retry
        </button>
      </div>
    );
  }

  const v = activeQ.data;
  const snap = (v.snapshot || v.data || v) as Record<string, unknown>;
  const snapName = String(snap.name || v.name || '');
  const snapTagline = String(snap.tagline || v.tagline || '');
  const snapLevels = (Array.isArray(snap.levels) ? snap.levels : v.levels || []) as ProgrammeLevelItem[];
  const publishedBy =
    typeof v.published_by === 'string'
      ? v.published_by
      : v.published_by?.name || 'Staff';

  return (
    <>
      <div className="dsec">
        <h5>Snapshot metadata</h5>
        <dl className="kvl">
          <div>
            <dt>Version</dt>
            <dd>v{v.version ?? v.version_number ?? versionNumber}</dd>
          </div>
          {snapName && (
            <div>
              <dt>Programme name</dt>
              <dd>{snapName}</dd>
            </div>
          )}
          {snapTagline && (
            <div>
              <dt>Tagline</dt>
              <dd>{snapTagline}</dd>
            </div>
          )}
          <div>
            <dt>Published by</dt>
            <dd>{publishedBy}</dd>
          </div>
          {(v.published_at || v.created_at) && (
            <div>
              <dt>Published</dt>
              <dd>{fDY(safeDate(v.published_at || v.created_at))}</dd>
            </div>
          )}
        </dl>
      </div>

      {snapLevels.length > 0 && (
        <div className="dsec">
          <h5>Curriculum snapshot ({snapLevels.length} level{snapLevels.length === 1 ? '' : 's'})</h5>
          {snapLevels.map((lvl, idx) => (
            <div key={lvl.id || idx} className="note">
              <b>{lvl.kind || `Level ${idx + 1}`}</b>
              {lvl.prerequisites && <small> · Prerequisites: {lvl.prerequisites}</small>}
              {Array.isArray(lvl.modules) && lvl.modules.length > 0 && (
                <ol className="plain" style={{ marginTop: 6 }}>
                  {lvl.modules.map((m, mi) => (
                    <li key={m.id || mi}>
                      <Ic name="check" />
                      <span>
                        {m.name}
                        {m.is_capstone ? ' (Capstone)' : ''}
                        {m.is_certification_prep ? ' (Cert prep)' : ''}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="mf">
        <button type="button" className="btn btn-brand" onClick={closeOverlays}>
          Close
        </button>
      </div>
    </>
  );
}

function LivePreviewModal({
  previewData,
  fallback,
}: {
  previewData: Record<string, unknown>;
  fallback: {
    name: string;
    tagline: string;
    tags: string[];
    certs: string[];
    tools: string;
    showPrice: boolean;
    priceOverride: string;
    isFeatured: boolean;
    levels: SyncCurriculumPayload['levels'];
    syllabusName?: string | null;
  };
}) {
  const { closeOverlays } = useOverlay();

  const name = String(previewData.name || fallback.name);
  const tagline = String(previewData.tagline || fallback.tagline || '');
  const showPrice =
    typeof previewData.show_price === 'boolean' ? previewData.show_price : fallback.showPrice;
  const priceRaw = previewData.price_override ?? previewData.fee ?? fallback.priceOverride;
  const priceNum = priceRaw !== null && priceRaw !== undefined && priceRaw !== '' ? Number(priceRaw) : null;
  const featured =
    typeof previewData.is_featured === 'boolean' ? previewData.is_featured : fallback.isFeatured;
  const tags = Array.isArray(previewData.tags)
    ? previewData.tags.map(String)
    : fallback.tags;
  const certs = Array.isArray(previewData.certifications)
    ? previewData.certifications.map((c) =>
        typeof c === 'string' ? c : String((c as { name?: string })?.name || ''),
      ).filter(Boolean)
    : fallback.certs;
  const tools = String(previewData.tools_text ?? fallback.tools ?? '');
  const levels = (
    Array.isArray(previewData.levels) ? previewData.levels : fallback.levels
  ) as ProgrammeLevelItem[];

  return (
    <>
      <div className="prevweb">
        <div className="prevweb-hero">
          <span className="mi" style={{ background: 'rgba(255,255,255,.2)', color: '#fff' }}>
            <Ic name="book-open" />
          </span>
          <h2>{name}</h2>
          {tagline && <p>{tagline}</p>}
          {tags.length > 0 && (
            <div className="row">
              {tags.map((t) => (
                <span key={t} className="pl lt">
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>
        <div style={{ padding: 20 }}>
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 16 }}>
            <span className={`pl ${showPrice ? 'ok' : 'mute'}`}>
              {showPrice
                ? priceNum !== null && !Number.isNaN(priceNum)
                  ? ngn(priceNum)
                  : 'Standard course fee'
                : 'Contact for pricing'}
            </span>
            {featured && <span className="pl info">Featured on homepage</span>}
          </div>

          <h4>Curriculum</h4>
          {levels.length > 0 ? (
            levels.map((lvl, li) => (
              <div key={lvl.id || li} style={{ marginTop: 10 }}>
                <b>{lvl.kind}</b>
                {lvl.prerequisites && (
                  <p className="muted small">Prerequisites: {lvl.prerequisites}</p>
                )}
                {Array.isArray(lvl.modules) && lvl.modules.length > 0 && (
                  <ol className="plain" style={{ marginTop: 6 }}>
                    {lvl.modules.map((m, mi) => (
                      <li key={m.id || mi}>
                        <Ic name="check" />
                        <span>
                          {m.name}
                          {m.is_capstone ? ' · Capstone' : ''}
                          {m.is_certification_prep ? ' · Cert prep' : ''}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
                {Array.isArray(lvl.projects) && lvl.projects.length > 0 && (
                  <p className="muted small" style={{ marginTop: 4 }}>
                    Projects: {lvl.projects.map((pr) => pr.label).filter(Boolean).join(', ')}
                  </p>
                )}
              </div>
            ))
          ) : (
            <p className="muted small" style={{ marginTop: 4 }}>
              No curriculum levels yet.
            </p>
          )}

          <h4 style={{ marginTop: 14 }}>Certifications</h4>
          <div className="tagl" style={{ marginTop: 8 }}>
            {certs.length ? (
              certs.map((c) => (
                <span key={c} className="tg">
                  {c}
                </span>
              ))
            ) : (
              <span className="muted">None listed</span>
            )}
          </div>

          <h4 style={{ marginTop: 14 }}>Tools and requirements</h4>
          <p className="muted small" style={{ marginTop: 4 }}>
            {tools || 'Not specified'}
          </p>

          <h4 style={{ marginTop: 14 }}>Syllabus</h4>
          <p className="muted small" style={{ marginTop: 4 }}>
            {fallback.syllabusName
              ? `Uploaded PDF: ${fallback.syllabusName}`
              : 'Auto-generated outline (no PDF uploaded)'}
          </p>
        </div>
      </div>

      <div className="mf">
        <button type="button" className="btn btn-brand" onClick={closeOverlays}>
          Close preview
        </button>
      </div>
    </>
  );
}

/* ===== Main Programme Editor Page ===== */

export function ProgrammeEditorPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { openModal } = useOverlay();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const detailQ = useProgrammeDetailQuery(id || '');
  const catsQ = useProgrammeCategoriesQuery({ per_page: 100, sort: 'sort_order' });
  const certsCatalogQ = useCertificationsListQuery({ per_page: 100, sort: 'name' });

  const [tab, setTab] = useState('details');
  const [versionsPage, setVersionsPage] = useState(1);
  const [versionsSort, setVersionsSort] = useState('-version');
  const versionsQ = useProgrammeVersionsQuery(
    id || '',
    { page: versionsPage, per_page: 10, sort: versionsSort },
    tab === 'versions',
  );

  const updateMut = useUpdateProgrammeMutation();
  const syncCurrMut = useSyncCurriculumMutation();
  const reorderMut = useReorderModulesMutation();
  const setCertsMut = useSetProgrammeCertificationsMutation();
  const setTagsMut = useSetProgrammeTagsMutation();
  const setToolsMut = useSetProgrammeToolsMutation();
  const websiteMut = useUpdateProgrammeWebsiteMutation();
  const previewMut = usePreviewProgrammeMutation();
  const statusMut = useChangeProgrammeStatusMutation();
  const uploadFileMut = useUploadProgrammeFileMutation();

  // Form states synced from `detailQ.data`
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

  const [levels, setLevels] = useState<SyncCurriculumPayload['levels']>([]);
  const [curriculumDirty, setCurriculumDirty] = useState(false);

  const [certs, setCerts] = useState<string[]>([]);
  const [pickedCatalogCert, setPickedCatalogCert] = useState('');
  const [customCert, setCustomCert] = useState('');
  const [toolsText, setToolsText] = useState('');

  const [showPrice, setShowPrice] = useState(true);
  const [priceOverride, setPriceOverride] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [syllabusFileId, setSyllabusFileId] = useState<string | null>(null);
  const [syllabusFileName, setSyllabusFileName] = useState<string | null>(null);

  const [fieldErrs, setFieldErrs] = useState<Record<string, string[]>>({});

  const hydrateFromProgramme = (p: ProgrammeItem) => {
    setName(p.name || '');
    setShortName(p.short_name || '');
    setCategoryId(programmeCategoryIdOf(p));
    setTagline(p.tagline || '');
    setIcon(p.icon || '');
    setSortOrder(
      p.sort_order !== undefined && p.sort_order !== null ? String(p.sort_order) : '',
    );
    setIsKids(Boolean(p.is_kids));
    setNeedToKnow(p.need_to_know || '');
    setAbleToDo(p.able_to_do || '');
    setRealWorldProblem(p.real_world_problem || '');
    setProofProject(p.proof_project || '');
    setCareerTranslation(p.career_translation || '');
    setTagsText(Array.isArray(p.tags) ? p.tags.join(', ') : '');
    setLevels(normalizeLevelsForEditor(p.levels));
    setCurriculumDirty(false);
    setCerts(programmeCertNamesOf(p));
    setToolsText(p.tools_text || '');
    setShowPrice(p.show_price !== false);
    setPriceOverride(formatInitialPrice(p.price_override));
    setIsFeatured(Boolean(p.is_featured));
    setSyllabusFileId(p.syllabus_file_id || p.syllabus_file?.id || null);
    setSyllabusFileName(
      p.syllabus_file?.original_name || p.syllabus_file?.name || (p.syllabus_file_id ? 'Uploaded PDF' : null),
    );
    setFieldErrs({});
  };

  useEffect(() => {
    if (detailQ.data) {
      hydrateFromProgramme(detailQ.data);
    }
  }, [detailQ.data]);

  const categoryOptions = useMemo(
    () =>
      (catsQ.data?.data || []).map((c) => ({
        v: c.id,
        l: c.name,
      })),
    [catsQ.data],
  );

  const catalogCertOptions = useMemo(() => {
    const existing = new Set(certs.map((c) => c.toLowerCase()));
    return (certsCatalogQ.data?.data || [])
      .filter((c) => !existing.has(c.name.toLowerCase()))
      .map((c) => ({ v: c.name, l: c.name }));
  }, [certsCatalogQ.data, certs]);

  if (detailQ.isLoading) {
    return (
      <Card>
        <Loader label="Loading programme…" />
      </Card>
    );
  }

  if (detailQ.isError) {
    return (
      <>
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link to="/admin/programmes">Programmes</Link>
          <Ic name="chevron-right" />
          <span>Programme</span>
        </nav>
        <div className="callout bad">
          <Ic name="circle-alert" />
          <span>{(detailQ.error as Error)?.message || 'Unable to load programme.'}</span>
          <button
            type="button"
            className="btn btn-line btn-sm"
            style={{ marginLeft: 'auto' }}
            onClick={() => detailQ.refetch()}
          >
            Retry
          </button>
        </div>
      </>
    );
  }

  const prog = detailQ.data;
  if (!prog) {
    return (
      <Card>
        <EmptyState
          title="Programme not found"
          text="This programme may have been deleted or does not exist."
          icon="book-open"
        />
      </Card>
    );
  }

  const currentStatus = normalizeProgrammeStatus(prog.status);
  const totalModules = levels.reduce((sum, lvl) => sum + lvl.modules.length, 0);

  const parsedTags = tagsText
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  /* ===== Handlers ===== */

  const handleStatusChange = async (nextStatus: string) => {
    if (nextStatus === currentStatus) return;
    try {
      await statusMut.mutateAsync({
        id: prog.id,
        payload: { status: nextStatus as ProgrammeStatus },
      });
      toast(`Status changed to ${displayProgrammeStatus(nextStatus)}`);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to change status', 'circle-alert');
    }
  };

  const handleSaveDetails = async () => {
    setFieldErrs({});
    if (!name.trim()) {
      setFieldErrs({ name: ['Enter a programme name.'] });
      return;
    }

    const diff: UpdateProgrammePayload = {};
    if (name.trim() !== (prog.name || '')) diff.name = name.trim();
    if (shortName.trim() !== (prog.short_name || '')) diff.short_name = shortName.trim() || null;
    if (categoryId && categoryId !== programmeCategoryIdOf(prog)) diff.category_id = categoryId;
    if (tagline.trim() !== (prog.tagline || '')) diff.tagline = tagline.trim() || null;
    if (icon.trim() !== (prog.icon || '')) diff.icon = icon.trim() || null;
    const orderNum = sortOrder.trim() !== '' ? Number(sortOrder) : null;
    if (orderNum !== (prog.sort_order ?? null)) diff.sort_order = orderNum;
    if (isKids !== Boolean(prog.is_kids)) diff.is_kids = isKids;
    if (needToKnow.trim() !== (prog.need_to_know || '')) diff.need_to_know = needToKnow.trim() || null;
    if (ableToDo.trim() !== (prog.able_to_do || '')) diff.able_to_do = ableToDo.trim() || null;
    if (realWorldProblem.trim() !== (prog.real_world_problem || '')) {
      diff.real_world_problem = realWorldProblem.trim() || null;
    }
    if (proofProject.trim() !== (prog.proof_project || '')) {
      diff.proof_project = proofProject.trim() || null;
    }
    if (careerTranslation.trim() !== (prog.career_translation || '')) {
      diff.career_translation = careerTranslation.trim() || null;
    }

    const origTags = Array.isArray(prog.tags) ? prog.tags : [];
    const tagsChanged = parsedTags.join('\u0000') !== origTags.join('\u0000');

    if (Object.keys(diff).length === 0 && !tagsChanged) {
      toast('No changes to save');
      return;
    }

    try {
      if (Object.keys(diff).length > 0) {
        await updateMut.mutateAsync({ id: prog.id, payload: diff });
      }
      if (tagsChanged) {
        await setTagsMut.mutateAsync({ id: prog.id, payload: { tags: parsedTags } });
      }
      toast('Programme details saved');
    } catch (err) {
      if (err instanceof ApiError) {
        setFieldErrs(err.errors);
        toast(err.message, 'circle-alert');
      } else {
        toast('Unable to save programme details', 'circle-alert');
      }
    }
  };

  const handleMoveModule = async (levelIdx: number, modIdx: number, dir: -1 | 1) => {
    const level = levels[levelIdx];
    const targetIdx = modIdx + dir;
    if (!level || targetIdx < 0 || targetIdx >= level.modules.length) return;

    const reorderedModules = [...level.modules];
    const [moved] = reorderedModules.splice(modIdx, 1);
    reorderedModules.splice(targetIdx, 0, moved);

    setLevels((prev) =>
      prev.map((l, idx) => (idx === levelIdx ? { ...l, modules: reorderedModules } : l)),
    );

    const allModulesPersisted =
      Boolean(level.id) && reorderedModules.every((m) => Boolean(m.id));

    if (allModulesPersisted && !curriculumDirty && level.id) {
      try {
        await reorderMut.mutateAsync({
          id: prog.id,
          levelId: level.id,
          payload: { module_ids: reorderedModules.map((m) => m.id as string) },
        });
        toast('Module order updated');
      } catch (err) {
        toast(
          err instanceof ApiError ? err.message : 'Unable to reorder modules',
          'circle-alert',
        );
        detailQ.refetch();
      }
    } else {
      setCurriculumDirty(true);
    }
  };

  const handleSaveCurriculum = async () => {
    for (const lvl of levels) {
      if (lvl.modules.some((m) => !m.name.trim())) {
        toast('Every module must have a title before saving.', 'circle-alert');
        return;
      }
      if (lvl.projects.some((pr) => !pr.label.trim())) {
        toast('Every project must have a label before saving.', 'circle-alert');
        return;
      }
    }

    const payload: SyncCurriculumPayload = {
      levels: levels.map((lvl) => ({
        ...(lvl.id ? { id: lvl.id } : {}),
        kind: lvl.kind,
        prerequisites: lvl.prerequisites?.trim() || null,
        expectations: lvl.expectations?.trim() || null,
        modules: lvl.modules.map((m) => ({
          ...(m.id ? { id: m.id } : {}),
          name: m.name.trim(),
          description: m.description?.trim() || null,
          is_capstone: Boolean(m.is_capstone),
          is_certification_prep: Boolean(m.is_certification_prep),
        })),
        projects: lvl.projects.map((pr) => ({
          ...(pr.id ? { id: pr.id } : {}),
          label: pr.label.trim(),
          description: pr.description?.trim() || null,
          is_capstone: Boolean(pr.is_capstone),
        })),
      })),
    };

    try {
      await syncCurrMut.mutateAsync({ id: prog.id, payload });
      setCurriculumDirty(false);
      toast('Curriculum saved');
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to save curriculum',
        'circle-alert',
      );
    }
  };

  const handleSaveCertsAndTools = async () => {
    try {
      await Promise.all([
        setCertsMut.mutateAsync({ id: prog.id, payload: { certifications: certs } }),
        setToolsMut.mutateAsync({ id: prog.id, payload: { tools_text: toolsText } }),
      ]);
      toast('Certifications and tools saved');
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to save certifications and tools',
        'circle-alert',
      );
    }
  };

  const handleUploadSyllabus = async (file: File) => {
    try {
      const uploaded = await uploadFileMut.mutateAsync({
        file,
        collection: 'syllabus',
        altText: `${name || prog.name} syllabus`,
      });
      setSyllabusFileId(uploaded.id);
      setSyllabusFileName(uploaded.original_name || uploaded.name || file.name);
      toast(`${file.name} uploaded — click Save website settings to apply`);
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to upload syllabus PDF',
        'circle-alert',
      );
    }
  };

  const handleSaveWebsite = async () => {
    let formattedPrice: string | null = null;
    if (priceOverride.trim() !== '') {
      const n = parseFormattedAmount(priceOverride);
      if (n === null || n < 0) {
        toast('Enter a valid non-negative price override.', 'circle-alert');
        return;
      }
      formattedPrice = n.toFixed(2);
    }

    try {
      await websiteMut.mutateAsync({
        id: prog.id,
        payload: {
          show_price: showPrice,
          price_override: formattedPrice,
          is_featured: isFeatured,
          syllabus_file_id: syllabusFileId,
        },
      });
      toast('Website settings saved');
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to save website settings',
        'circle-alert',
      );
    }
  };

  const handlePreview = async () => {
    const parsedPrice = parseFormattedAmount(priceOverride);
    try {
      const previewData = await previewMut.mutateAsync({
        id: prog.id,
        payload: {
          name: name.trim() || prog.name,
          tagline: tagline.trim() || null,
          show_price: showPrice,
          price_override: parsedPrice !== null ? parsedPrice.toFixed(2) : null,
          is_featured: isFeatured,
          tools_text: toolsText || null,
          tags: parsedTags,
          certifications: certs,
          levels,
        },
      });
      openModal(
        `Preview: ${name || prog.name}`,
        () => (
          <LivePreviewModal
            previewData={previewData || {}}
            fallback={{
              name: name || prog.name,
              tagline,
              tags: parsedTags,
              certs,
              tools: toolsText,
              showPrice,
              priceOverride: parsedPrice !== null ? String(parsedPrice) : '',
              isFeatured,
              levels,
              syllabusName: syllabusFileName,
            }}
          />
        ),
        { wide: true },
      );
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to generate preview',
        'circle-alert',
      );
    }
  };

  const versionsRows = versionsQ.data?.data || [];
  const versionsMeta = versionsQ.data?.meta;

  return (
    <>
      <div className="phd">
        <div>
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/admin/programmes">Programmes</Link>
            <Ic name="chevron-right" />
            <span>{prog.name}</span>
          </nav>
          <h1>{name || prog.name}</h1>
          <p>
            <Pill status={displayProgrammeStatus(prog.status)} /> · v{programmeVersionOf(prog)} ·{' '}
            {totalModules} module{totalModules === 1 ? '' : 's'}
          </p>
        </div>
        <div className="pha" style={{ alignItems: 'center' }}>
          <div className="dd-pill" style={{ minWidth: 132 }}>
            <CustomDropdown
              value={currentStatus}
              options={[
                { v: 'draft', l: 'Draft' },
                { v: 'in_review', l: 'In review' },
                { v: 'published', l: 'Published' },
                { v: 'archived', l: 'Archived' },
              ]}
              onChange={handleStatusChange}
            />
          </div>
          {tab === 'details' && (
            <button
              type="button"
              className="btn btn-line btn-sm"
              onClick={() => {
                hydrateFromProgramme(prog);
                toast('Changes discarded');
              }}
            >
              Discard
            </button>
          )}
          <button
            type="button"
            className="btn btn-line btn-sm"
            disabled={previewMut.isPending}
            onClick={handlePreview}
          >
            <Ic name="eye" />
            {previewMut.isPending ? 'Loading…' : 'Preview'}
          </button>
          <button
            type="button"
            className="btn btn-line btn-sm"
            onClick={() =>
              openModal('Delete programme', () => (
                <ConfirmDeleteProgrammeModal
                  programme={prog}
                  onDeleted={() => navigate('/admin/programmes', { replace: true })}
                />
              ))
            }
          >
            <Ic name="trash-2" />
            Delete
          </button>
          {tab === 'details' && (
            <button
              type="button"
              className="btn btn-brand btn-sm"
              disabled={updateMut.isPending || setTagsMut.isPending}
              onClick={handleSaveDetails}
            >
              <Ic name="check" />
              {updateMut.isPending || setTagsMut.isPending ? 'Saving…' : 'Save details'}
            </button>
          )}
          {tab === 'modules' && (
            <button
              type="button"
              className="btn btn-brand btn-sm"
              disabled={syncCurrMut.isPending}
              onClick={handleSaveCurriculum}
            >
              <Ic name="check" />
              {syncCurrMut.isPending ? 'Saving…' : 'Save curriculum'}
            </button>
          )}
          {tab === 'certs' && (
            <button
              type="button"
              className="btn btn-brand btn-sm"
              disabled={setCertsMut.isPending || setToolsMut.isPending}
              onClick={handleSaveCertsAndTools}
            >
              <Ic name="check" />
              {setCertsMut.isPending || setToolsMut.isPending ? 'Saving…' : 'Save changes'}
            </button>
          )}
          {tab === 'web' && (
            <button
              type="button"
              className="btn btn-brand btn-sm"
              disabled={websiteMut.isPending || uploadFileMut.isPending}
              onClick={handleSaveWebsite}
            >
              <Ic name="check" />
              {websiteMut.isPending ? 'Saving…' : 'Save settings'}
            </button>
          )}
        </div>
      </div>

      <TabsBar
        tabs={[
          { id: 'details', label: 'Details' },
          { id: 'modules', label: 'Curriculum', count: totalModules },
          { id: 'certs', label: 'Certifications & tools', count: certs.length },
          { id: 'web', label: 'Website settings' },
          { id: 'versions', label: 'Versions' },
        ]}
        active={tab}
        onChange={setTab}
      />

      {/* ===== TAB 1: DETAILS ===== */}
      {tab === 'details' && (
        <Card title="Programme details">
          <div className="fgrid">
            <div className="fld">
              <label htmlFor="p-name">Programme name</label>
              <input
                id="p-name"
                className="inp"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              {fieldErrs.name?.[0] && <span className="emsg">{fieldErrs.name[0]}</span>}
            </div>
            <div className="fld">
              <label htmlFor="p-short">Short name</label>
              <input
                id="p-short"
                className="inp"
                placeholder="e.g. Cloud"
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
              />
            </div>
            <div className="fld">
              <label>Category</label>
              <CustomDropdown
                value={categoryId}
                options={categoryOptions}
                onChange={setCategoryId}
                placeholder={catsQ.isLoading ? 'Loading categories…' : 'Choose a category'}
              />
              {fieldErrs.category_id?.[0] && (
                <span className="emsg">{fieldErrs.category_id[0]}</span>
              )}
            </div>
            <div className="fld">
              <label htmlFor="p-tags">Tags (comma separated)</label>
              <input
                id="p-tags"
                className="inp"
                placeholder="e.g. cloud, devops"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
              />
            </div>
            <div className="fld">
              <label htmlFor="p-icon">Icon name</label>
              <input
                id="p-icon"
                className="inp"
                placeholder="e.g. cloud, code, palette"
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
              />
            </div>
            <div className="fld">
              <label htmlFor="p-order">Display order</label>
              <input
                id="p-order"
                type="number"
                className="inp"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
              />
            </div>
          </div>

          <div className="fld" style={{ marginTop: 14 }}>
            <label htmlFor="p-tagline">Tagline / short description</label>
            <textarea
              id="p-tagline"
              className="inp"
              rows={3}
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
            />
          </div>

          <div className="fgrid" style={{ marginTop: 14 }}>
            <div className="fld">
              <label htmlFor="p-need">What you need to know</label>
              <textarea
                id="p-need"
                className="inp"
                rows={5}
                style={{ minHeight: 116 }}
                value={needToKnow}
                onChange={(e) => setNeedToKnow(e.target.value)}
              />
            </div>
            <div className="fld">
              <label htmlFor="p-able">What you will be able to do</label>
              <textarea
                id="p-able"
                className="inp"
                rows={5}
                style={{ minHeight: 116 }}
                value={ableToDo}
                onChange={(e) => setAbleToDo(e.target.value)}
              />
            </div>
            <div className="fld">
              <label htmlFor="p-problem">Real-world problem solved</label>
              <textarea
                id="p-problem"
                className="inp"
                rows={5}
                style={{ minHeight: 116 }}
                value={realWorldProblem}
                onChange={(e) => setRealWorldProblem(e.target.value)}
              />
            </div>
            <div className="fld">
              <label htmlFor="p-proof">Proof project</label>
              <textarea
                id="p-proof"
                className="inp"
                rows={5}
                style={{ minHeight: 116 }}
                value={proofProject}
                onChange={(e) => setProofProject(e.target.value)}
              />
            </div>
          </div>

          <div className="fld" style={{ marginTop: 14 }}>
            <label htmlFor="p-career">Career translation / target role</label>
            <input
              id="p-career"
              className="inp"
              placeholder="e.g. Junior cloud engineer"
              value={careerTranslation}
              onChange={(e) => setCareerTranslation(e.target.value)}
            />
          </div>

          <div className="swrow" style={{ marginTop: 10 }}>
            <b>Kids &amp; Teens programme</b>
            <button
              type="button"
              className={`swt ${isKids ? 'on' : ''}`}
              aria-pressed={isKids}
              onClick={() => setIsKids((v) => !v)}
            />
          </div>
        </Card>
      )}

      {/* ===== TAB 2: CURRICULUM (LEVELS, MODULES & PROJECTS) ===== */}
      {tab === 'modules' && (
        <>
          <div className="toolbar">
            <span className="muted">
              {levels.length} level{levels.length === 1 ? '' : 's'} · {totalModules} module
              {totalModules === 1 ? '' : 's'}
              {curriculumDirty ? ' · Unsaved changes' : ''}
            </span>
            <div className="row" style={{ gap: 8 }}>
              <button
                type="button"
                className="btn btn-line btn-sm"
                onClick={() => {
                  setLevels((prev) => [
                    ...prev,
                    {
                      kind: prev.length === 0 ? 'Beginner' : 'Advanced',
                      prerequisites: '',
                      expectations: '',
                      modules: [{ name: '', description: '', is_capstone: false, is_certification_prep: false }],
                      projects: [],
                    },
                  ]);
                  setCurriculumDirty(true);
                }}
              >
                <Ic name="plus" />
                Add level
              </button>
              <button
                type="button"
                className="btn btn-brand btn-sm"
                disabled={syncCurrMut.isPending}
                onClick={handleSaveCurriculum}
              >
                <Ic name="check" />
                {syncCurrMut.isPending ? 'Saving…' : 'Save curriculum'}
              </button>
            </div>
          </div>

          {levels.length === 0 ? (
            <Card>
              <EmptyState
                title="No curriculum levels yet"
                text="Add a Beginner, Advanced, or Single course level to define modules and projects."
                icon="book-open"
              />
            </Card>
          ) : (
            levels.map((lvl, li) => (
              <Card
                key={lvl.id || `lvl-${li}`}
                title={`Level ${li + 1}: ${lvl.kind}`}
                right={
                  <button
                    type="button"
                    className="btn btn-line btn-sm"
                    onClick={() => {
                      setLevels((prev) => prev.filter((_, idx) => idx !== li));
                      setCurriculumDirty(true);
                    }}
                  >
                    <Ic name="trash-2" />
                    Remove level
                  </button>
                }
              >
                <div className="fgrid" style={{ marginBottom: 14 }}>
                  <div className="fld">
                    <label>Level kind</label>
                    <CustomDropdown
                      value={lvl.kind}
                      options={[
                        { v: 'Beginner', l: 'Beginner' },
                        { v: 'Advanced', l: 'Advanced' },
                        { v: 'Single course', l: 'Single course' },
                      ]}
                      onChange={(v) => {
                        setLevels((prev) =>
                          prev.map((x, idx) => (idx === li ? { ...x, kind: v } : x)),
                        );
                        setCurriculumDirty(true);
                      }}
                    />
                  </div>
                  <div className="fld">
                    <label>Prerequisites</label>
                    <input
                      className="inp"
                      placeholder="e.g. Basic computer use"
                      value={lvl.prerequisites || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setLevels((prev) =>
                          prev.map((x, idx) =>
                            idx === li ? { ...x, prerequisites: val } : x,
                          ),
                        );
                        setCurriculumDirty(true);
                      }}
                    />
                  </div>
                </div>

                <div className="fld" style={{ marginBottom: 16 }}>
                  <label>Expectations</label>
                  <input
                    className="inp"
                    placeholder="e.g. 3 sessions a week"
                    value={lvl.expectations || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setLevels((prev) =>
                        prev.map((x, idx) => (idx === li ? { ...x, expectations: val } : x)),
                      );
                      setCurriculumDirty(true);
                    }}
                  />
                </div>

                <div className="ch">
                  <h3>Modules ({lvl.modules.length})</h3>
                  <button
                    type="button"
                    className="btn btn-line btn-sm"
                    onClick={() => {
                      setLevels((prev) =>
                        prev.map((x, idx) =>
                          idx === li
                            ? {
                                ...x,
                                modules: [
                                  ...x.modules,
                                  {
                                    name: '',
                                    description: '',
                                    is_capstone: false,
                                    is_certification_prep: false,
                                  },
                                ],
                              }
                            : x,
                        ),
                      );
                      setCurriculumDirty(true);
                    }}
                  >
                    <Ic name="plus" />
                    Add module
                  </button>
                </div>

                <ol className="mods-e">
                  {lvl.modules.map((m, mi) => (
                    <li key={m.id || `m-${li}-${mi}`} style={{ alignItems: 'flex-start' }}>
                      <span className="mi" style={{ marginTop: 6 }}>
                        {mi + 1}
                      </span>
                      <div style={{ flex: 1, display: 'grid', gap: 6 }}>
                        <input
                          className="inp sm"
                          placeholder="Module title"
                          value={m.name}
                          onChange={(e) => {
                            const val = e.target.value;
                            setLevels((prev) =>
                              prev.map((x, idx) =>
                                idx === li
                                  ? {
                                      ...x,
                                      modules: x.modules.map((mod, j) =>
                                        j === mi ? { ...mod, name: val } : mod,
                                      ),
                                    }
                                  : x,
                              ),
                            );
                            setCurriculumDirty(true);
                          }}
                        />
                        <input
                          className="inp sm"
                          placeholder="Short description (optional)"
                          value={m.description || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setLevels((prev) =>
                              prev.map((x, idx) =>
                                idx === li
                                  ? {
                                      ...x,
                                      modules: x.modules.map((mod, j) =>
                                        j === mi ? { ...mod, description: val } : mod,
                                      ),
                                    }
                                  : x,
                              ),
                            );
                            setCurriculumDirty(true);
                          }}
                        />
                        <div className="row" style={{ gap: 14 }}>
                          <label className="small" style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                            <input
                              type="checkbox"
                              checked={Boolean(m.is_capstone)}
                              onChange={(e) => {
                                const checked = e.target.checked;
                                setLevels((prev) =>
                                  prev.map((x, idx) =>
                                    idx === li
                                      ? {
                                          ...x,
                                          modules: x.modules.map((mod, j) =>
                                            j === mi ? { ...mod, is_capstone: checked } : mod,
                                          ),
                                        }
                                      : x,
                                  ),
                                );
                                setCurriculumDirty(true);
                              }}
                            />
                            Capstone
                          </label>
                          <label className="small" style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                            <input
                              type="checkbox"
                              checked={Boolean(m.is_certification_prep)}
                              onChange={(e) => {
                                const checked = e.target.checked;
                                setLevels((prev) =>
                                  prev.map((x, idx) =>
                                    idx === li
                                      ? {
                                          ...x,
                                          modules: x.modules.map((mod, j) =>
                                            j === mi
                                              ? { ...mod, is_certification_prep: checked }
                                              : mod,
                                          ),
                                        }
                                      : x,
                                  ),
                                );
                                setCurriculumDirty(true);
                              }}
                            />
                            Certification prep
                          </label>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="iconbtn sm"
                        disabled={mi === 0 || reorderMut.isPending}
                        onClick={() => handleMoveModule(li, mi, -1)}
                        aria-label="Move up"
                      >
                        <Ic name="arrow-up" />
                      </button>
                      <button
                        type="button"
                        className="iconbtn sm"
                        disabled={mi === lvl.modules.length - 1 || reorderMut.isPending}
                        onClick={() => handleMoveModule(li, mi, 1)}
                        aria-label="Move down"
                      >
                        <Ic name="arrow-down" />
                      </button>
                      <button
                        type="button"
                        className="iconbtn sm"
                        onClick={() => {
                          setLevels((prev) =>
                            prev.map((x, idx) =>
                              idx === li
                                ? { ...x, modules: x.modules.filter((_, j) => j !== mi) }
                                : x,
                            ),
                          );
                          setCurriculumDirty(true);
                        }}
                        aria-label="Remove module"
                      >
                        <Ic name="trash-2" />
                      </button>
                    </li>
                  ))}
                </ol>

                <div className="ch" style={{ marginTop: 18 }}>
                  <h3>Projects ({lvl.projects.length})</h3>
                  <button
                    type="button"
                    className="btn btn-line btn-sm"
                    onClick={() => {
                      setLevels((prev) =>
                        prev.map((x, idx) =>
                          idx === li
                            ? {
                                ...x,
                                projects: [
                                  ...x.projects,
                                  { label: '', description: '', is_capstone: false },
                                ],
                              }
                            : x,
                        ),
                      );
                      setCurriculumDirty(true);
                    }}
                  >
                    <Ic name="plus" />
                    Add project
                  </button>
                </div>

                {lvl.projects.length === 0 ? (
                  <p className="muted small">No projects added for this level.</p>
                ) : (
                  <ol className="mods-e">
                    {lvl.projects.map((pr, pi) => (
                      <li key={pr.id || `pr-${li}-${pi}`} style={{ alignItems: 'flex-start' }}>
                        <span className="mi" style={{ marginTop: 6 }}>
                          P{pi + 1}
                        </span>
                        <div style={{ flex: 1, display: 'grid', gap: 6 }}>
                          <input
                            className="inp sm"
                            placeholder="Project label"
                            value={pr.label}
                            onChange={(e) => {
                              const val = e.target.value;
                              setLevels((prev) =>
                                prev.map((x, idx) =>
                                  idx === li
                                    ? {
                                        ...x,
                                        projects: x.projects.map((pItem, j) =>
                                          j === pi ? { ...pItem, label: val } : pItem,
                                        ),
                                      }
                                    : x,
                                ),
                              );
                              setCurriculumDirty(true);
                            }}
                          />
                          <input
                            className="inp sm"
                            placeholder="Description (optional)"
                            value={pr.description || ''}
                            onChange={(e) => {
                              const val = e.target.value;
                              setLevels((prev) =>
                                prev.map((x, idx) =>
                                  idx === li
                                    ? {
                                        ...x,
                                        projects: x.projects.map((pItem, j) =>
                                          j === pi ? { ...pItem, description: val } : pItem,
                                        ),
                                      }
                                    : x,
                                ),
                              );
                              setCurriculumDirty(true);
                            }}
                          />
                          <label className="small" style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                            <input
                              type="checkbox"
                              checked={Boolean(pr.is_capstone)}
                              onChange={(e) => {
                                const checked = e.target.checked;
                                setLevels((prev) =>
                                  prev.map((x, idx) =>
                                    idx === li
                                      ? {
                                          ...x,
                                          projects: x.projects.map((pItem, j) =>
                                            j === pi ? { ...pItem, is_capstone: checked } : pItem,
                                          ),
                                        }
                                      : x,
                                  ),
                                );
                                setCurriculumDirty(true);
                              }}
                            />
                            Capstone project
                          </label>
                        </div>
                        <button
                          type="button"
                          className="iconbtn sm"
                          onClick={() => {
                            setLevels((prev) =>
                              prev.map((x, idx) =>
                                idx === li
                                  ? { ...x, projects: x.projects.filter((_, j) => j !== pi) }
                                  : x,
                              ),
                            );
                            setCurriculumDirty(true);
                          }}
                          aria-label="Remove project"
                        >
                          <Ic name="trash-2" />
                        </button>
                      </li>
                    ))}
                  </ol>
                )}
              </Card>
            ))
          )}
        </>
      )}

      {/* ===== TAB 3: CERTIFICATIONS & TOOLS ===== */}
      {tab === 'certs' && (
        <>
          <div className="cols c2">
            <Card title="Certifications">
              <div className="tagl">
                {certs.length ? (
                  certs.map((c, i) => (
                    <span key={`${c}-${i}`} className="tg">
                      {c}
                      <button
                        type="button"
                        onClick={() => setCerts((prev) => prev.filter((_, idx) => idx !== i))}
                        aria-label="Remove"
                      >
                        <Ic name="x" />
                      </button>
                    </span>
                  ))
                ) : (
                  <span className="muted">None linked yet</span>
                )}
              </div>

              {catalogCertOptions.length > 0 && (
                <div className="fld" style={{ marginTop: 14 }}>
                  <label>Pick from catalog</label>
                  <div className="reply-box">
                    <div style={{ flex: 1 }}>
                      <CustomDropdown
                        value={pickedCatalogCert}
                        options={catalogCertOptions}
                        onChange={setPickedCatalogCert}
                        placeholder="Choose a certification"
                        searchable
                        searchPlaceholder="Search certifications…"
                      />
                    </div>
                    <button
                      type="button"
                      className="btn btn-line btn-sm"
                      disabled={!pickedCatalogCert}
                      onClick={() => {
                        if (!pickedCatalogCert) return;
                        setCerts((prev) => [...prev, pickedCatalogCert]);
                        setPickedCatalogCert('');
                      }}
                    >
                      Add
                    </button>
                  </div>
                </div>
              )}

              <div className="fld" style={{ marginTop: 14 }}>
                <label htmlFor="custom-cert">Or add a new certification name</label>
                <div className="reply-box">
                  <input
                    id="custom-cert"
                    className="inp sm"
                    placeholder="e.g. AWS Certified Cloud Practitioner"
                    value={customCert}
                    onChange={(e) => setCustomCert(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const val = customCert.trim();
                        if (val && !certs.includes(val)) {
                          setCerts((prev) => [...prev, val]);
                          setCustomCert('');
                        }
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-line btn-sm"
                    onClick={() => {
                      const val = customCert.trim();
                      if (!val || certs.includes(val)) return;
                      setCerts((prev) => [...prev, val]);
                      setCustomCert('');
                    }}
                  >
                    Add
                  </button>
                </div>
              </div>
            </Card>

            <Card title="Tools and accounts">
              <textarea
                className="inp"
                rows={7}
                placeholder="e.g. AWS, Docker, Linux, Terraform"
                value={toolsText}
                onChange={(e) => setToolsText(e.target.value)}
                aria-label="Tools"
              />
            </Card>
          </div>

          <div className="mf" style={{ marginTop: 8 }}>
            <button
              type="button"
              className="btn btn-brand btn-sm"
              disabled={setCertsMut.isPending || setToolsMut.isPending}
              onClick={handleSaveCertsAndTools}
            >
              <Ic name="check" />
              {setCertsMut.isPending || setToolsMut.isPending
                ? 'Saving…'
                : 'Save certifications & tools'}
            </button>
          </div>
        </>
      )}

      {/* ===== TAB 4: WEBSITE SETTINGS ===== */}
      {tab === 'web' && (
        <>
          <div className="cols c2">
            <Card title="Course fee on the website">
              <div className="swrow">
                <b>Show a price on this programme</b>
                <button
                  type="button"
                  className={`swt ${showPrice ? 'on' : ''}`}
                  aria-pressed={showPrice}
                  onClick={() => setShowPrice((v) => !v)}
                />
              </div>
              {showPrice ? (
                <div className="fld" style={{ marginTop: 12 }}>
                  <label htmlFor="p-price">
                    Price override (NGN) — leave blank to use standard fee
                  </label>
                  <input
                    id="p-price"
                    type="text"
                    inputMode="decimal"
                    className="inp"
                    placeholder="e.g. 200,000"
                    value={priceOverride}
                    onChange={(e) => setPriceOverride(formatAmountDisplay(e.target.value))}
                  />
                </div>
              ) : (
                <p className="muted small" style={{ marginTop: 8 }}>
                  The website will show &ldquo;Contact for pricing&rdquo; instead of an amount.
                </p>
              )}
            </Card>

            <Card title="Featured on homepage">
              <div className="swrow">
                <b>Feature on the homepage showcase</b>
                <button
                  type="button"
                  className={`swt ${isFeatured ? 'on' : ''}`}
                  aria-pressed={isFeatured}
                  onClick={() => setIsFeatured((v) => !v)}
                />
              </div>
              <p className="muted small">
                Featured programmes appear in the homepage showcase strip visitors see first.
              </p>
            </Card>
          </div>

          <div className="cols c2">
            <Card title="Syllabus PDF">
              <p className="muted small" style={{ marginBottom: 12 }}>
                Upload a designed syllabus PDF. When attached, it replaces the auto-generated
                outline on the website.
              </p>
              {syllabusFileId ? (
                <div className="docp">
                  <Ic name="file-text" />
                  <div>
                    <b>{syllabusFileName || 'Uploaded syllabus PDF'}</b>
                    <small>File ID: {syllabusFileId}</small>
                  </div>
                  <button
                    type="button"
                    className="iconbtn sm"
                    onClick={() => {
                      setSyllabusFileId(null);
                      setSyllabusFileName(null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    aria-label="Remove syllabus"
                  >
                    <Ic name="x" />
                  </button>
                </div>
              ) : (
                <label className="docp" style={{ cursor: 'pointer' }}>
                  <Ic name="upload" />
                  <div>
                    <b>{uploadFileMut.isPending ? 'Uploading PDF…' : 'Click to upload a PDF'}</b>
                    <small>Replaces the generated outline</small>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf"
                    style={{ display: 'none' }}
                    disabled={uploadFileMut.isPending}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadSyllabus(f);
                    }}
                  />
                </label>
              )}
            </Card>

            <Card title="Preview & save">
              <p className="muted small" style={{ marginBottom: 14 }}>
                Preview how this programme will appear on the public site with your current edits
                (without saving), or save website settings now.
              </p>
              <div className="row" style={{ gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-line btn-sm"
                  disabled={previewMut.isPending}
                  onClick={handlePreview}
                >
                  <Ic name="eye" />
                  {previewMut.isPending ? 'Generating…' : 'Preview public page'}
                </button>
                <button
                  type="button"
                  className="btn btn-brand btn-sm"
                  disabled={websiteMut.isPending || uploadFileMut.isPending}
                  onClick={handleSaveWebsite}
                >
                  <Ic name="check" />
                  {websiteMut.isPending ? 'Saving…' : 'Save website settings'}
                </button>
              </div>
            </Card>
          </div>
        </>
      )}

      {/* ===== TAB 5: VERSIONS ===== */}
      {tab === 'versions' && (
        <Card
          title="Published versions"
          right={
            <div className="row" style={{ gap: 8 }}>
              <div style={{ minWidth: 145 }}>
                <CustomDropdown
                  value={versionsSort}
                  options={[
                    { v: '-version', l: 'Newest first' },
                    { v: 'version', l: 'Oldest first' },
                  ]}
                  onChange={(v) => {
                    setVersionsSort(v);
                    setVersionsPage(1);
                  }}
                />
              </div>
              <button
                type="button"
                className="btn btn-brand btn-sm"
                onClick={() =>
                  openModal('Publish new version', () => (
                    <ConfirmPublishVersionModal programme={prog} />
                  ))
                }
              >
                Publish new version
              </button>
            </div>
          }
        >
          <p className="muted small" style={{ marginBottom: 14 }}>
            Current version: <b>v{programmeVersionOf(prog)}</b>. Cohorts stay pinned to the version
            they started with so editing never breaks a running class.
          </p>

          {versionsQ.isError && (
            <div className="callout bad" style={{ marginBottom: 14 }}>
              <Ic name="circle-alert" />
              <span>{(versionsQ.error as Error)?.message || 'Unable to load versions.'}</span>
              <button
                type="button"
                className="btn btn-line btn-sm"
                style={{ marginLeft: 'auto' }}
                onClick={() => versionsQ.refetch()}
              >
                Retry
              </button>
            </div>
          )}

          {versionsQ.isLoading ? (
            <Loader label="Loading versions…" />
          ) : versionsRows.length ? (
            <>
              <DataTable
                rows={versionsRows}
                rowKey={(v) => String(v.id || v.version || v.version_number)}
                emptyTitle="No published versions yet"
                emptyText="Click Publish new version to create the first snapshot."
                cols={[
                  {
                    header: 'Version',
                    className: 'nowrap',
                    render: (v) => <b>v{v.version ?? v.version_number ?? '—'}</b>,
                  },
                  {
                    header: 'Published',
                    className: 'nowrap',
                    render: (v) => {
                      const d = v.published_at || v.created_at;
                      return d ? ago(safeDate(d)) : <span className="muted">—</span>;
                    },
                  },
                  {
                    header: 'Published by',
                    className: 'nowrap',
                    render: (v) =>
                      typeof v.published_by === 'string'
                        ? v.published_by
                        : v.published_by?.name || <span className="muted">—</span>,
                  },
                  {
                    header: '',
                    className: 'ra',
                    render: (v) => {
                      const num = v.version ?? v.version_number;
                      if (num === undefined) return null;
                      return (
                        <button
                          type="button"
                          className="btn btn-line btn-sm"
                          onClick={() =>
                            openModal(`Version v${num}`, () => (
                              <VersionSnapshotModal
                                programmeId={prog.id}
                                versionNumber={num}
                                versionId={v.id}
                              />
                            ))
                          }
                        >
                          <Ic name="eye" />
                          View snapshot
                        </button>
                      );
                    },
                  },
                ]}
              />
              <Pagination
                page={versionsMeta?.current_page ?? versionsPage}
                totalPages={Math.max(1, versionsMeta?.last_page ?? 1)}
                totalRows={versionsMeta?.total ?? versionsRows.length}
                perPage={versionsMeta?.per_page ?? 10}
                onPageChange={setVersionsPage}
              />
            </>
          ) : (
            <EmptyState
              title="No published versions yet"
              text="Click Publish new version to create a snapshot of this programme."
              icon="layers"
            />
          )}
        </Card>
      )}
    </>
  );
}
