import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useOverlay } from '@/app/providers/OverlayContext';
import { useToast } from '@/app/providers/ToastContext';
import { httpClient } from '@/core/api';
import type {
  AdminStory,
  CreateStoryPayload,
  UpdateStoryPayload,
} from '@/core/api/cms.types';
import { ApiError } from '@/core/api/types';
import {
  useCreateStoryMutation,
  useDeleteStoryMutation,
  useProgrammesListQuery,
  usePublishStoryMutation,
  useStoriesListQuery,
  useStoryDetailQuery,
  useUnpublishStoryMutation,
  useUpdateStoryMutation,
  useUploadStoryMediaMutation,
} from '@/hooks/queries';
import { Ic } from '@/shared/components/Icon';
import { Av } from '@/shared/components/ui/Avatar';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { DataTable, Pagination, SearchBox } from '@/shared/components/ui/DataTable';
import { Loader } from '@/shared/components/ui/Loader';
import { Card } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ChipsBar } from '@/shared/components/ui/TabsBar';

/* ===== Helpers ===== */

function resolveMediaUrl(raw: string | null | undefined): string {
  if (!raw || !raw.trim()) return '';
  const s = raw.trim();
  if (/^(https?:|blob:|data:)/i.test(s)) return s;
  try {
    const origin = new URL(httpClient.getBaseUrl()).origin;
    return s.startsWith('/') ? `${origin}${s}` : `${origin}/${s}`;
  } catch {
    return s;
  }
}

function storyPhotoUrl(s: AdminStory | Record<string, unknown> | null | undefined): string {
  if (!s || typeof s !== 'object') return '';
  const rec = s as Record<string, unknown>;
  const media = rec.media && typeof rec.media === 'object' ? (rec.media as Record<string, unknown>) : null;
  const raw =
    (typeof media?.download_url === 'string' && media.download_url) ||
    (typeof rec.download_url === 'string' && rec.download_url) ||
    (typeof rec.photo_url === 'string' && rec.photo_url) ||
    (typeof rec.image_url === 'string' && rec.image_url) ||
    (typeof rec.avatar_url === 'string' && rec.avatar_url) ||
    (typeof media?.url === 'string' && media.url) ||
    (typeof rec.url === 'string' && rec.url) ||
    '';
  return resolveMediaUrl(raw);
}

function storyStatusKey(s: AdminStory): 'draft' | 'published' {
  return String(s.status || '').toLowerCase() === 'published' ? 'published' : 'draft';
}

function storyStatusLabel(s: AdminStory): string {
  return storyStatusKey(s) === 'published' ? 'Published' : 'Draft';
}

function storyProgrammeLabel(s: AdminStory): string {
  return s.programme_label || s.programme?.name || s.programme?.title || '—';
}

function StoryAvatar({
  url,
  name,
  size = 36,
  className = 'cms-thumb',
}: {
  url: string;
  name: string;
  size?: number;
  className?: string;
}) {
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    setBroken(false);
  }, [url]);

  if (url && !broken) {
    return (
      <img
        src={url}
        alt={name}
        className={className}
        onError={() => setBroken(true)}
      />
    );
  }
  return <Av name={name || '?'} size={size} />;
}

/* ===== Delete Story Modal ===== */

function DeleteStoryModal({
  story,
  onDeleted,
}: {
  story: { id: string; student_name: string };
  onDeleted?: () => void;
}) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const deleteMut = useDeleteStoryMutation();
  const [err, setErr] = useState('');

  const handleDelete = async () => {
    setErr('');
    try {
      await deleteMut.mutateAsync(story.id);
      closeOverlays();
      toast(`Deleted success story for ${story.student_name}.`);
      onDeleted?.();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Unable to delete success story.');
    }
  };

  return (
    <>
      <p style={{ marginBottom: 12 }}>
        Are you sure you want to permanently delete the success story for{' '}
        <b>{story.student_name}</b>? This cannot be undone.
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
          {deleteMut.isPending ? 'Deleting…' : 'Delete story'}
        </button>
      </div>
    </>
  );
}

/* ===== Success Stories List Tab ===== */

const STORIES_SORT_OPTIONS = [
  { v: 'sort_order', l: 'Display order' },
  { v: 'student_name', l: 'Student name (A–Z)' },
  { v: '-updated_at', l: 'Recently updated' },
  { v: '-created_at', l: 'Newest created' },
];

export function CmsStoriesTab() {
  const navigate = useNavigate();
  const { openModal } = useOverlay();
  const { toast } = useToast();

  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [progFilter, setProgFilter] = useState('');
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

  const programmesQ = useProgrammesListQuery({ per_page: 100 });
  const storiesQ = useStoriesListQuery({
    page,
    per_page: perPage,
    q: debouncedQuery || undefined,
    status: statusFilter === 'all' ? undefined : statusFilter,
    programme_id: progFilter || undefined,
    sort,
  });

  const publishMut = usePublishStoryMutation();
  const unpublishMut = useUnpublishStoryMutation();

  const programmeOptions = useMemo(
    () => [
      { v: '', l: 'All programmes' },
      ...(programmesQ.data?.data || []).map((pr) => ({
        v: pr.id,
        l: pr.name || pr.short_name || pr.slug || 'Programme',
      })),
    ],
    [programmesQ.data],
  );

  const rows = storiesQ.data?.data || [];
  const meta = storiesQ.data?.meta;
  const totalPages = Math.max(1, meta?.last_page ?? 1);
  const totalRows = meta?.total ?? rows.length;
  const currentPage = meta?.current_page ?? page;

  const handleTogglePublish = async (s: AdminStory) => {
    const published = storyStatusKey(s) === 'published';
    setBusyId(s.id);
    try {
      if (published) {
        await unpublishMut.mutateAsync(s.id);
        toast(`Moved ${s.student_name}'s story back to draft.`);
      } else {
        await publishMut.mutateAsync(s.id);
        toast(`Published ${s.student_name}'s story to the website.`);
      }
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to update story status.',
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
          placeholder="Search student name or quote"
        />
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <div style={{ minWidth: 170 }}>
            <CustomDropdown
              value={progFilter}
              options={programmeOptions}
              onChange={(v) => {
                setProgFilter(v);
                setPage(1);
              }}
              placeholder="All programmes"
            />
          </div>
          <div style={{ minWidth: 160 }}>
            <CustomDropdown
              value={sort}
              options={STORIES_SORT_OPTIONS}
              onChange={(v) => {
                setSort(v);
                setPage(1);
              }}
            />
          </div>
          <button
            type="button"
            className="btn btn-brand btn-sm"
            onClick={() => navigate('/admin/cms/new/stories')}
          >
            <Ic name="plus" />
            New success story
          </button>
        </div>
      </div>

      <Card>
        {storiesQ.isLoading ? (
          <Loader label="Loading success stories…" />
        ) : storiesQ.isError ? (
          <div className="callout bad">
            <Ic name="circle-alert" />
            <span>{(storiesQ.error as Error)?.message || 'Unable to load success stories.'}</span>
            <button
              type="button"
              className="btn btn-line btn-sm"
              style={{ marginLeft: 'auto' }}
              onClick={() => storiesQ.refetch()}
            >
              Retry
            </button>
          </div>
        ) : rows.length === 0 ? (
          <div className="empty">
            <Ic name="quote" />
            <p>No success stories match the current filters.</p>
          </div>
        ) : (
          <>
            <DataTable
              rows={rows}
              rowKey={(s) => s.id}
              onRowClick={(s) => navigate(`/admin/cms/edit/stories/${s.id}`)}
              cols={[
                {
                  header: 'Student',
                  className: 'col-title',
                  render: (s) => (
                    <div className="pc">
                      <StoryAvatar url={storyPhotoUrl(s)} name={s.student_name} size={36} />
                      <span>
                        <b>{s.student_name}</b>
                        {s.quote && (
                          <small className="sub">
                            “{s.quote.slice(0, 75)}
                            {s.quote.length > 75 ? '…' : ''}”
                          </small>
                        )}
                      </span>
                    </div>
                  ),
                },
                {
                  header: 'Programme',
                  className: 'nowrap',
                  render: (s) => storyProgrammeLabel(s),
                },
                {
                  header: 'Order',
                  className: 'c nowrap',
                  render: (s) => s.sort_order ?? 0,
                },
                {
                  header: 'Status',
                  className: 'nowrap',
                  render: (s) => <Pill status={storyStatusLabel(s)} />,
                },
                {
                  header: '',
                  className: 'ra',
                  render: (s) => {
                    const published = storyStatusKey(s) === 'published';
                    const busy = busyId === s.id;
                    return (
                      <div
                        className="row"
                        style={{ justifyContent: 'flex-end' }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          className="btn btn-line btn-sm"
                          onClick={() => navigate(`/admin/cms/edit/stories/${s.id}`)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${published ? 'btn-line' : 'btn-brand'}`}
                          disabled={busy}
                          onClick={() => handleTogglePublish(s)}
                        >
                          {busy ? '…' : published ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-line btn-sm"
                          title="Delete story"
                          onClick={() =>
                            openModal('Delete success story', () => (
                              <DeleteStoryModal story={s} />
                            ))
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

/* ===== Success Story Editor Page (Create & Edit) ===== */

export function CmsStoryEditor({ itemId }: { itemId?: string }) {
  const navigate = useNavigate();
  const { openModal } = useOverlay();
  const { toast } = useToast();

  const isNew = !itemId || itemId === 'new';
  const detailQ = useStoryDetailQuery(isNew ? null : itemId, !isNew);
  const programmesQ = useProgrammesListQuery({ per_page: 100 });

  const createMut = useCreateStoryMutation();
  const updateMut = useUpdateStoryMutation();
  const uploadMut = useUploadStoryMediaMutation();
  const publishMut = usePublishStoryMutation();
  const unpublishMut = useUnpublishStoryMutation();

  const [studentName, setStudentName] = useState('');
  const [programmeId, setProgrammeId] = useState('');
  const [programmeLabel, setProgrammeLabel] = useState('');
  const [sortOrder, setSortOrder] = useState('1');
  const [quote, setQuote] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoAlt, setPhotoAlt] = useState('');
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingPreviewUrl, setPendingPreviewUrl] = useState('');
  const [hydratedId, setHydratedId] = useState<string | null>(null);
  const [fieldErrs, setFieldErrs] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState('');

  const programmes = programmesQ.data?.data || [];

  useEffect(() => {
    const s = detailQ.data;
    if (!s || isNew || hydratedId === s.id) return;
    setStudentName(s.student_name || '');
    setProgrammeId(s.programme_id || s.programme?.id || '');
    setProgrammeLabel(s.programme_label || s.programme?.name || '');
    setSortOrder(s.sort_order !== null && s.sort_order !== undefined ? String(s.sort_order) : '1');
    setQuote(s.quote || '');
    setPhotoUrl(storyPhotoUrl(s));
    setPhotoAlt(s.media?.alt_text || '');
    setHydratedId(s.id);
  }, [detailQ.data, isNew, hydratedId]);

  useEffect(() => {
    return () => {
      if (pendingPreviewUrl) URL.revokeObjectURL(pendingPreviewUrl);
    };
  }, [pendingPreviewUrl]);

  const previewPhotoUrl = pendingPreviewUrl || photoUrl;
  const isSaving =
    createMut.isPending ||
    updateMut.isPending ||
    uploadMut.isPending ||
    publishMut.isPending;

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!studentName.trim()) next.student_name = 'Enter the student’s name.';
    if (!quote.trim()) next.quote = 'Enter the student’s quote.';
    setFieldErrs(next);
    return Object.keys(next).length === 0;
  };

  const saveStory = async (andPublish = false): Promise<AdminStory | null> => {
    setFormErr('');
    if (!validate()) return null;

    const orderNum = sortOrder.trim() ? Number(sortOrder) : undefined;

    try {
      let saved: AdminStory;
      if (isNew) {
        const payload: CreateStoryPayload = {
          student_name: studentName.trim(),
          quote: quote.trim(),
          programme_id: programmeId || null,
          programme_label: programmeLabel.trim() || null,
          sort_order: orderNum,
        };
        saved = await createMut.mutateAsync(payload);
      } else {
        const payload: UpdateStoryPayload = {
          student_name: studentName.trim(),
          quote: quote.trim(),
          programme_id: programmeId || null,
          programme_label: programmeLabel.trim() || null,
          sort_order: orderNum,
        };
        saved = await updateMut.mutateAsync({ id: itemId!, payload });
      }

      if (pendingFile && saved.id) {
        try {
          const uploaded = await uploadMut.mutateAsync({
            id: saved.id,
            file: pendingFile,
            altText: photoAlt.trim() || studentName.trim(),
          });
          const nextUrl = storyPhotoUrl(uploaded);
          if (nextUrl) setPhotoUrl(nextUrl);
          setPendingFile(null);
          if (pendingPreviewUrl) {
            URL.revokeObjectURL(pendingPreviewUrl);
            setPendingPreviewUrl('');
          }
        } catch (upErr) {
          toast(
            upErr instanceof ApiError
              ? `Story saved, but photo upload failed: ${upErr.message}`
              : 'Story saved, but photo upload failed.',
            'triangle-alert',
          );
        }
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
        setFormErr('Unable to save success story.');
      }
      return null;
    }
  };

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast('Photo must be JPEG, PNG, or WebP.', 'circle-alert');
      return;
    }

    if (!isNew && itemId) {
      try {
        const uploaded = await uploadMut.mutateAsync({
          id: itemId,
          file,
          altText: photoAlt.trim() || studentName.trim(),
        });
        const nextUrl = storyPhotoUrl(uploaded);
        if (nextUrl) setPhotoUrl(nextUrl);
        toast('Photo uploaded.');
      } catch (err) {
        toast(err instanceof ApiError ? err.message : 'Unable to upload photo.', 'circle-alert');
      }
      return;
    }

    if (pendingPreviewUrl) URL.revokeObjectURL(pendingPreviewUrl);
    setPendingFile(file);
    setPendingPreviewUrl(URL.createObjectURL(file));
  };

  if (!isNew && detailQ.isLoading) {
    return <Loader label="Loading success story…" />;
  }

  if (!isNew && detailQ.isError) {
    return (
      <Card>
        <div className="callout bad">
          <Ic name="circle-alert" />
          <span>{(detailQ.error as Error)?.message || 'Unable to load success story.'}</span>
          <div className="row" style={{ marginLeft: 'auto', gap: 8 }}>
            <Link className="btn btn-line btn-sm" to="/admin/cms?tab=stories">
              Back to stories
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

  const isPublished = detailQ.data ? storyStatusKey(detailQ.data) === 'published' : false;

  return (
    <>
      <div className="phd">
        <div>
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/admin/cms?tab=stories">Website CMS</Link>
            <Ic name="chevron-right" />
            <span>Success stories</span>
          </nav>
          <h1>{isNew ? 'New success story' : studentName || 'Edit success story'}</h1>
          <p>
            {isNew
              ? 'Add a graduate testimonial to showcase on the website.'
              : `Status: ${isPublished ? 'Published' : 'Draft'}`}
          </p>
        </div>
        <div className="pha" style={{ gap: 8 }}>
          <Link className="btn btn-line btn-sm" to="/admin/cms?tab=stories">
            Back to stories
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
                    err instanceof ApiError ? err.message : 'Unable to unpublish story.',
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
                openModal('Delete success story', () => (
                  <DeleteStoryModal
                    story={{ id: detailQ.data!.id, student_name: detailQ.data!.student_name }}
                    onDeleted={() => navigate('/admin/cms?tab=stories')}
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
            title="Story details"
            right={
              <div className="row" style={{ gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-line btn-sm"
                  disabled={isSaving}
                  onClick={async () => {
                    const saved = await saveStory(false);
                    if (saved) {
                      toast(isNew ? 'Success story saved as draft.' : 'Changes saved.');
                      navigate('/admin/cms?tab=stories');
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
                    const saved = await saveStory(true);
                    if (saved) {
                      toast('Published to the website.');
                      navigate('/admin/cms?tab=stories');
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
                <label>Student name</label>
                <input
                  className="inp"
                  placeholder="e.g. Adaeze Okonkwo"
                  value={studentName}
                  onChange={(e) => {
                    setStudentName(e.target.value);
                    setFieldErrs((prev) => ({ ...prev, student_name: '' }));
                  }}
                />
                {fieldErrs.student_name && <span className="emsg">{fieldErrs.student_name}</span>}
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

              <div className="fld">
                <label>Programme (optional)</label>
                <CustomDropdown
                  value={programmeId}
                  options={[
                    { v: '', l: 'None / custom' },
                    ...programmes.map((pr) => ({
                      v: pr.id,
                      l: pr.name || pr.short_name || pr.slug || 'Programme',
                    })),
                  ]}
                  onChange={(v) => {
                    const prevProgName = programmes.find((p) => p.id === programmeId)?.name || '';
                    const nextProgName = programmes.find((p) => p.id === v)?.name || '';
                    setProgrammeId(v);
                    if (!programmeLabel.trim() || programmeLabel === prevProgName) {
                      setProgrammeLabel(nextProgName);
                    }
                  }}
                  placeholder="Select programme"
                />
                {fieldErrs.programme_id && <span className="emsg">{fieldErrs.programme_id}</span>}
              </div>

              <div className="fld">
                <label>Programme label</label>
                <input
                  className="inp"
                  placeholder="e.g. Frontend Development"
                  value={programmeLabel}
                  onChange={(e) => setProgrammeLabel(e.target.value)}
                />
                {fieldErrs.programme_label && (
                  <span className="emsg">{fieldErrs.programme_label}</span>
                )}
              </div>

              <div className="fld" style={{ gridColumn: '1 / -1' }}>
                <label>Student quote</label>
                <textarea
                  className="inp"
                  rows={4}
                  placeholder="TFN Academy gave me the confidence to apply and land my first role."
                  value={quote}
                  onChange={(e) => {
                    setQuote(e.target.value);
                    setFieldErrs((prev) => ({ ...prev, quote: '' }));
                  }}
                />
                {fieldErrs.quote && <span className="emsg">{fieldErrs.quote}</span>}
              </div>

              <div className="fld" style={{ gridColumn: '1 / -1' }}>
                <label>Photo alt text (optional)</label>
                <input
                  className="inp"
                  placeholder="e.g. Portrait of Adaeze Okonkwo"
                  value={photoAlt}
                  onChange={(e) => setPhotoAlt(e.target.value)}
                />
              </div>
            </div>

            <div className="fld" style={{ marginTop: 14 }}>
              <label>Student photo (JPEG, PNG or WebP)</label>
              <div className="logo-row" style={{ flexWrap: 'wrap', gap: 12 }}>
                <StoryAvatar
                  url={previewPhotoUrl}
                  name={studentName || '?'}
                  size={56}
                  className="cms-thumb lg"
                />
                <label className="btn btn-line btn-sm" style={{ cursor: 'pointer' }}>
                  <Ic name="upload" />
                  {uploadMut.isPending
                    ? 'Uploading…'
                    : previewPhotoUrl
                    ? 'Replace photo'
                    : 'Upload photo'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    style={{ display: 'none' }}
                    disabled={uploadMut.isPending}
                    onChange={(e) => {
                      handleFileChange(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>
                {pendingFile && (
                  <small className="muted">
                    Selected: <b>{pendingFile.name}</b> (will upload when saved)
                  </small>
                )}
              </div>
              <p className="muted small" style={{ marginTop: 6 }}>
                Shown as an initials avatar until a photo is uploaded.
              </p>
            </div>
          </Card>
        </div>

        <div>
          <div className="cms-prev-wrap">
            <div className="cms-prev-label">
              <Ic name="eye" />
              Live website preview
            </div>
            <div className="cms-prev-card">
              <StoryAvatar
                url={previewPhotoUrl}
                name={studentName || '?'}
                size={64}
                className="cms-thumb lg"
              />
              <h3>{studentName || 'Student name'}</h3>
              <p className="muted small">{programmeLabel || 'Programme'}</p>
              <p style={{ marginTop: 10 }}>
                “{quote || 'Your student testimonial quote will appear here.'}”
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
