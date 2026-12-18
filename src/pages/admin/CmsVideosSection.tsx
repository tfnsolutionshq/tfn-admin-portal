import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useOverlay } from '@/app/providers/OverlayContext';
import { useToast } from '@/app/providers/ToastContext';
import { httpClient } from '@/core/api';
import type {
  AdminVideo,
  AdminVideoCategory,
  CreateVideoPayload,
  UpdateVideoPayload,
} from '@/core/api/cms.types';
import { ApiError } from '@/core/api/types';
import {
  useCreateVideoCategoryMutation,
  useCreateVideoMutation,
  useDeleteVideoCategoryMutation,
  useDeleteVideoMutation,
  usePublishVideoMutation,
  useUnpublishVideoMutation,
  useUpdateVideoCategoryMutation,
  useUpdateVideoMutation,
  useUploadVideoMediaMutation,
  useVideoCategoriesQuery,
  useVideoDetailQuery,
  useVideosListQuery,
} from '@/hooks/queries';
import { Ic } from '@/shared/components/Icon';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { DataTable, Pagination, SearchBox } from '@/shared/components/ui/DataTable';
import { Loader } from '@/shared/components/ui/Loader';
import { Card } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ChipsBar } from '@/shared/components/ui/TabsBar';

/* ===== Helpers ===== */

const VIDEO_ICON_OPTIONS = [
  { v: 'play-circle', l: 'Play circle (default)' },
  { v: 'video', l: 'Video camera' },
  { v: 'film', l: 'Film reel' },
  { v: 'camera', l: 'Camera' },
  { v: 'mic', l: 'Microphone (interviews)' },
  { v: 'tv', l: 'Screen / TV (demos)' },
  { v: 'graduation-cap', l: 'Graduation cap (programmes)' },
  { v: 'users', l: 'Users (campus life)' },
  { v: 'sparkles', l: 'Sparkles (highlights)' },
  { v: 'award', l: 'Award (success stories)' },
  { v: 'code-2', l: 'Code (tutorials)' },
  { v: 'megaphone', l: 'Megaphone (announcements)' },
  { v: 'briefcase', l: 'Briefcase (careers)' },
];

function videoCategoryName(v: AdminVideo | null | undefined): string {
  if (!v || !v.category) return '';
  if (typeof v.category === 'string') return v.category;
  return v.category.name || '';
}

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

function videoMediaUrl(v: AdminVideo | Record<string, unknown> | null | undefined): string {
  if (!v || typeof v !== 'object') return '';
  const rec = v as Record<string, unknown>;
  const media =
    rec.media && typeof rec.media === 'object' ? (rec.media as Record<string, unknown>) : null;
  const raw =
    (typeof media?.download_url === 'string' && media.download_url) ||
    (typeof rec.download_url === 'string' && rec.download_url) ||
    (typeof rec.video_url === 'string' && rec.video_url) ||
    (typeof media?.url === 'string' && media.url) ||
    (typeof rec.url === 'string' && rec.url) ||
    '';
  return resolveMediaUrl(raw);
}

function videoFileName(v: AdminVideo | null | undefined): string {
  if (!v) return '';
  return v.media?.original_name || (videoMediaUrl(v) ? 'Uploaded video' : '');
}

function formatBytes(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function videoStatusKey(v: AdminVideo): 'draft' | 'published' {
  return String(v.status || '').toLowerCase() === 'published' ? 'published' : 'draft';
}

function videoStatusLabel(v: AdminVideo): string {
  return videoStatusKey(v) === 'published' ? 'Published' : 'Draft';
}

function isAllowedVideoFile(file: File): boolean {
  const mime = (file.type || '').toLowerCase();
  if (['video/mp4', 'video/webm', 'video/quicktime'].includes(mime)) return true;
  return /\.(mp4|webm|mov)$/i.test(file.name);
}

/* ===== Video Categories Management Modal ===== */

function VideoCategoriesModal() {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const catsQ = useVideoCategoriesQuery({ per_page: 100, sort: 'sort_order' });
  const createMut = useCreateVideoCategoryMutation();
  const updateMut = useUpdateVideoCategoryMutation();
  const deleteMut = useDeleteVideoCategoryMutation();

  const [newName, setNewName] = useState('');
  const [newOrder, setNewOrder] = useState('1');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editOrder, setEditOrder] = useState('');
  const [formErr, setFormErr] = useState('');

  const categories = catsQ.data?.data || [];

  const handleCreate = async () => {
    setFormErr('');
    if (!newName.trim()) {
      setFormErr('Enter a category name.');
      return;
    }
    try {
      await createMut.mutateAsync({
        name: newName.trim(),
        sort_order: newOrder.trim() ? Number(newOrder) : undefined,
      });
      setNewName('');
      setNewOrder(String(categories.length + 2));
      toast('Video category created.');
    } catch (err) {
      setFormErr(err instanceof ApiError ? err.message : 'Unable to create category.');
    }
  };

  const startEdit = (c: AdminVideoCategory) => {
    setEditingId(c.id);
    setEditName(c.name);
    setEditOrder(c.sort_order !== null && c.sort_order !== undefined ? String(c.sort_order) : '1');
    setFormErr('');
  };

  const handleUpdate = async (id: string) => {
    setFormErr('');
    if (!editName.trim()) {
      setFormErr('Category name cannot be empty.');
      return;
    }
    try {
      await updateMut.mutateAsync({
        id,
        payload: {
          name: editName.trim(),
          sort_order: editOrder.trim() ? Number(editOrder) : undefined,
        },
      });
      setEditingId(null);
      toast('Video category updated.');
    } catch (err) {
      setFormErr(err instanceof ApiError ? err.message : 'Unable to update category.');
    }
  };

  const handleDelete = async (c: AdminVideoCategory) => {
    setFormErr('');
    try {
      await deleteMut.mutateAsync(c.id);
      toast(`Deleted category "${c.name}".`);
    } catch (err) {
      setFormErr(err instanceof ApiError ? err.message : 'Unable to delete category.');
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

      <div className="row" style={{ gap: 8, marginBottom: 14, alignItems: 'flex-end' }}>
        <div className="fld" style={{ flex: 1, margin: 0 }}>
          <label>New category name</label>
          <input
            className="inp"
            placeholder="e.g. Campus life"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleCreate();
              }
            }}
          />
        </div>
        <div className="fld" style={{ width: 84, margin: 0 }}>
          <label>Order</label>
          <input
            type="number"
            min={0}
            className="inp"
            value={newOrder}
            onChange={(e) => setNewOrder(e.target.value)}
          />
        </div>
        <button
          type="button"
          className="btn btn-brand btn-sm"
          disabled={createMut.isPending}
          onClick={handleCreate}
        >
          <Ic name="plus" />
          {createMut.isPending ? 'Adding…' : 'Add'}
        </button>
      </div>

      {catsQ.isLoading ? (
        <Loader label="Loading video categories…" />
      ) : catsQ.isError ? (
        <div className="callout bad">
          <Ic name="circle-alert" />
          <span>{(catsQ.error as Error)?.message || 'Unable to load video categories.'}</span>
          <button
            type="button"
            className="btn btn-line btn-sm"
            style={{ marginLeft: 'auto' }}
            onClick={() => catsQ.refetch()}
          >
            Retry
          </button>
        </div>
      ) : categories.length === 0 ? (
        <p className="muted">No video categories yet. Add one above.</p>
      ) : (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            maxHeight: 320,
            overflowY: 'auto',
          }}
        >
          {categories.map((c) => {
            const isEditing = editingId === c.id;
            return (
              <div
                key={c.id}
                style={{
                  padding: '8px 12px',
                  borderRadius: 10,
                  border: '1px solid var(--line)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                {isEditing ? (
                  <>
                    <input
                      className="inp"
                      style={{ flex: 1 }}
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                    />
                    <input
                      type="number"
                      className="inp"
                      style={{ width: 70 }}
                      value={editOrder}
                      onChange={(e) => setEditOrder(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn btn-brand btn-sm"
                      disabled={updateMut.isPending}
                      onClick={() => handleUpdate(c.id)}
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      className="btn btn-line btn-sm"
                      onClick={() => setEditingId(null)}
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    <div style={{ flex: 1 }}>
                      <b>{c.name}</b>
                      <small className="sub">
                        Order {c.sort_order ?? 0}
                        {typeof c.videos_count === 'number' ? ` · ${c.videos_count} videos` : ''}
                      </small>
                    </div>
                    <button
                      type="button"
                      className="btn btn-line btn-sm"
                      onClick={() => startEdit(c)}
                    >
                      <Ic name="pencil" />
                    </button>
                    <button
                      type="button"
                      className="btn btn-line btn-sm"
                      disabled={deleteMut.isPending}
                      onClick={() => handleDelete(c)}
                    >
                      <Ic name="trash-2" />
                    </button>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="mf" style={{ marginTop: 14 }}>
        <button type="button" className="btn btn-line" onClick={closeOverlays}>
          Done
        </button>
      </div>
    </>
  );
}

/* ===== Delete Video Modal ===== */

function DeleteVideoModal({
  video,
  onDeleted,
}: {
  video: { id: string; title: string };
  onDeleted?: () => void;
}) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const deleteMut = useDeleteVideoMutation();
  const [err, setErr] = useState('');

  const handleDelete = async () => {
    setErr('');
    try {
      await deleteMut.mutateAsync(video.id);
      closeOverlays();
      toast(`Deleted video "${video.title}".`);
      onDeleted?.();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Unable to delete video.');
    }
  };

  return (
    <>
      <p style={{ marginBottom: 12 }}>
        Are you sure you want to permanently delete <b>{video.title}</b>? This cannot be undone.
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
          {deleteMut.isPending ? 'Deleting…' : 'Delete video'}
        </button>
      </div>
    </>
  );
}

/* ===== Videos List Tab ===== */

const VIDEOS_SORT_OPTIONS = [
  { v: 'sort_order', l: 'Display order' },
  { v: 'title', l: 'Title (A–Z)' },
  { v: '-updated_at', l: 'Recently updated' },
  { v: '-created_at', l: 'Newest created' },
];

export function CmsVideosTab() {
  const navigate = useNavigate();
  const { openModal } = useOverlay();
  const { toast } = useToast();

  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [catFilter, setCatFilter] = useState('');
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

  const catsQ = useVideoCategoriesQuery({ per_page: 100, sort: 'sort_order' });
  const videosQ = useVideosListQuery({
    page,
    per_page: perPage,
    q: debouncedQuery || undefined,
    status: statusFilter === 'all' ? undefined : statusFilter,
    category: catFilter || undefined,
    sort,
  });

  const publishMut = usePublishVideoMutation();
  const unpublishMut = useUnpublishVideoMutation();

  const categoryFilterOptions = useMemo(
    () => [
      { v: '', l: 'All categories' },
      ...(catsQ.data?.data || []).map((c) => ({ v: c.name, l: c.name })),
    ],
    [catsQ.data],
  );

  const rows = videosQ.data?.data || [];
  const meta = videosQ.data?.meta;
  const totalPages = Math.max(1, meta?.last_page ?? 1);
  const totalRows = meta?.total ?? rows.length;
  const currentPage = meta?.current_page ?? page;

  const handleTogglePublish = async (v: AdminVideo) => {
    const published = videoStatusKey(v) === 'published';
    setBusyId(v.id);
    try {
      if (published) {
        await unpublishMut.mutateAsync(v.id);
        toast(`Moved "${v.title}" back to draft.`);
      } else {
        await publishMut.mutateAsync(v.id);
        toast(`Published "${v.title}" to the website.`);
      }
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to update video status.',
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
          placeholder="Search videos"
        />
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <div style={{ minWidth: 160 }}>
            <CustomDropdown
              value={catFilter}
              options={categoryFilterOptions}
              onChange={(v) => {
                setCatFilter(v);
                setPage(1);
              }}
              placeholder="All categories"
            />
          </div>
          <div style={{ minWidth: 155 }}>
            <CustomDropdown
              value={sort}
              options={VIDEOS_SORT_OPTIONS}
              onChange={(v) => {
                setSort(v);
                setPage(1);
              }}
            />
          </div>
          <button
            type="button"
            className="btn btn-line btn-sm"
            onClick={() => openModal('Video categories', () => <VideoCategoriesModal />)}
          >
            <Ic name="folder" />
            Categories
          </button>
          <button
            type="button"
            className="btn btn-brand btn-sm"
            onClick={() => navigate('/admin/cms/new/videos')}
          >
            <Ic name="plus" />
            New video
          </button>
        </div>
      </div>

      <Card>
        {videosQ.isLoading ? (
          <Loader label="Loading videos…" />
        ) : videosQ.isError ? (
          <div className="callout bad">
            <Ic name="circle-alert" />
            <span>{(videosQ.error as Error)?.message || 'Unable to load videos.'}</span>
            <button
              type="button"
              className="btn btn-line btn-sm"
              style={{ marginLeft: 'auto' }}
              onClick={() => videosQ.refetch()}
            >
              Retry
            </button>
          </div>
        ) : rows.length === 0 ? (
          <div className="empty">
            <Ic name="video" />
            <p>No videos match the current filters.</p>
          </div>
        ) : (
          <>
            <DataTable
              rows={rows}
              rowKey={(v) => v.id}
              onRowClick={(v) => navigate(`/admin/cms/edit/videos/${v.id}`)}
              cols={[
                {
                  header: 'Video',
                  className: 'col-title',
                  render: (v) => (
                    <div className="pc">
                      <span className="rt">
                        <Ic name={v.icon || 'play-circle'} />
                      </span>
                      <span>
                        <b>{v.title}</b>
                        {v.description && (
                          <small className="sub">
                            {v.description.slice(0, 75)}
                            {v.description.length > 75 ? '…' : ''}
                          </small>
                        )}
                      </span>
                    </div>
                  ),
                },
                {
                  header: 'Category',
                  className: 'nowrap',
                  render: (v) => videoCategoryName(v) || '—',
                },
                {
                  header: 'Video file',
                  className: 'nowrap',
                  render: (v) => {
                    const hasFile = Boolean(videoMediaUrl(v));
                    return hasFile ? (
                      <span className="pl ok">
                        <Ic name="video" />
                        Uploaded
                      </span>
                    ) : (
                      <span className="pl warn">No file</span>
                    );
                  },
                },
                {
                  header: 'Status',
                  className: 'nowrap',
                  render: (v) => <Pill status={videoStatusLabel(v)} />,
                },
                {
                  header: '',
                  className: 'ra',
                  render: (v) => {
                    const published = videoStatusKey(v) === 'published';
                    const busy = busyId === v.id;
                    return (
                      <div
                        className="row"
                        style={{ justifyContent: 'flex-end' }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          className="btn btn-line btn-sm"
                          onClick={() => navigate(`/admin/cms/edit/videos/${v.id}`)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${published ? 'btn-line' : 'btn-brand'}`}
                          disabled={busy}
                          onClick={() => handleTogglePublish(v)}
                        >
                          {busy ? '…' : published ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-line btn-sm"
                          title="Delete video"
                          onClick={() =>
                            openModal('Delete video', () => <DeleteVideoModal video={v} />)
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

/* ===== Video Editor Page (Create & Edit) ===== */

export function CmsVideoEditor({ itemId }: { itemId?: string }) {
  const navigate = useNavigate();
  const { openModal } = useOverlay();
  const { toast } = useToast();

  const isNew = !itemId || itemId === 'new';
  const detailQ = useVideoDetailQuery(isNew ? null : itemId, !isNew);
  const catsQ = useVideoCategoriesQuery({ per_page: 100, sort: 'sort_order' });

  const createMut = useCreateVideoMutation();
  const updateMut = useUpdateVideoMutation();
  const uploadMut = useUploadVideoMediaMutation();
  const publishMut = usePublishVideoMutation();
  const unpublishMut = useUnpublishVideoMutation();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('play-circle');
  const [sortOrder, setSortOrder] = useState('1');
  const [altText, setAltText] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [uploadedName, setUploadedName] = useState('');
  const [uploadedSize, setUploadedSize] = useState<number | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingPreviewUrl, setPendingPreviewUrl] = useState('');
  const [hydratedId, setHydratedId] = useState<string | null>(null);
  const [fieldErrs, setFieldErrs] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState('');

  const backendCategories = catsQ.data?.data || [];

  // Default new video's category to the first available backend category once loaded
  useEffect(() => {
    if (isNew && !category && backendCategories.length > 0) {
      setCategory(backendCategories[0].name);
    }
  }, [isNew, category, backendCategories]);

  useEffect(() => {
    const v = detailQ.data;
    if (!v || isNew || hydratedId === v.id) return;
    setTitle(v.title || '');
    setCategory(videoCategoryName(v));
    setDescription(v.description || '');
    setIcon(v.icon || 'play-circle');
    setSortOrder(v.sort_order !== null && v.sort_order !== undefined ? String(v.sort_order) : '1');
    setAltText(v.media?.alt_text || '');
    setVideoUrl(videoMediaUrl(v));
    setUploadedName(videoFileName(v));
    setUploadedSize(v.media?.size_bytes ?? null);
    setHydratedId(v.id);
  }, [detailQ.data, isNew, hydratedId]);

  useEffect(() => {
    return () => {
      if (pendingPreviewUrl) URL.revokeObjectURL(pendingPreviewUrl);
    };
  }, [pendingPreviewUrl]);

  const previewUrl = pendingPreviewUrl || videoUrl;
  const displayFileName = pendingFile?.name || uploadedName;
  const displayFileSize = pendingFile?.size ?? uploadedSize;

  const isSaving =
    createMut.isPending ||
    updateMut.isPending ||
    uploadMut.isPending ||
    publishMut.isPending;

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!title.trim()) next.title = 'Enter a video title.';
    if (!category.trim()) next.category = 'Select a category.';
    setFieldErrs(next);
    return Object.keys(next).length === 0;
  };

  const saveVideo = async (andPublish = false): Promise<AdminVideo | null> => {
    setFormErr('');
    if (!validate()) return null;

    const orderNum = sortOrder.trim() ? Number(sortOrder) : undefined;

    try {
      let saved: AdminVideo;
      if (isNew) {
        const payload: CreateVideoPayload = {
          title: title.trim(),
          category: category.trim(),
          description: description.trim() || null,
          icon: icon.trim() || 'play-circle',
          sort_order: orderNum,
        };
        saved = await createMut.mutateAsync(payload);
      } else {
        const payload: UpdateVideoPayload = {
          title: title.trim(),
          category: category.trim(),
          description: description.trim() || null,
          icon: icon.trim() || 'play-circle',
          sort_order: orderNum,
        };
        saved = await updateMut.mutateAsync({ id: itemId!, payload });
      }

      if (pendingFile && saved.id) {
        try {
          const uploaded = await uploadMut.mutateAsync({
            id: saved.id,
            file: pendingFile,
            altText: altText.trim() || title.trim(),
          });
          const nextUrl = videoMediaUrl(uploaded);
          if (nextUrl) setVideoUrl(nextUrl);
          setUploadedName(pendingFile.name);
          setUploadedSize(pendingFile.size);
          setPendingFile(null);
          if (pendingPreviewUrl) {
            URL.revokeObjectURL(pendingPreviewUrl);
            setPendingPreviewUrl('');
          }
        } catch (upErr) {
          toast(
            upErr instanceof ApiError
              ? `Video saved, but file upload failed: ${upErr.message}`
              : 'Video saved, but file upload failed.',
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
        setFormErr('Unable to save video.');
      }
      return null;
    }
  };

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    if (!isAllowedVideoFile(file)) {
      toast('Video file must be MP4, WebM, or MOV.', 'circle-alert');
      return;
    }

    if (!isNew && itemId) {
      try {
        const uploaded = await uploadMut.mutateAsync({
          id: itemId,
          file,
          altText: altText.trim() || title.trim(),
        });
        const nextUrl = videoMediaUrl(uploaded);
        if (nextUrl) setVideoUrl(nextUrl);
        setUploadedName(file.name);
        setUploadedSize(file.size);
        toast('Video file uploaded.');
      } catch (err) {
        toast(
          err instanceof ApiError ? err.message : 'Unable to upload video file.',
          'circle-alert',
        );
      }
      return;
    }

    if (pendingPreviewUrl) URL.revokeObjectURL(pendingPreviewUrl);
    setPendingFile(file);
    setPendingPreviewUrl(URL.createObjectURL(file));
  };

  if (!isNew && detailQ.isLoading) {
    return <Loader label="Loading video…" />;
  }

  if (!isNew && detailQ.isError) {
    return (
      <Card>
        <div className="callout bad">
          <Ic name="circle-alert" />
          <span>{(detailQ.error as Error)?.message || 'Unable to load video.'}</span>
          <div className="row" style={{ marginLeft: 'auto', gap: 8 }}>
            <Link className="btn btn-line btn-sm" to="/admin/cms?tab=videos">
              Back to videos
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

  const isPublished = detailQ.data ? videoStatusKey(detailQ.data) === 'published' : false;
  const baseCatOptions = backendCategories.map((c) => ({ v: c.name, l: c.name }));
  const catOptions =
    category && !baseCatOptions.some((c) => c.v === category)
      ? [{ v: category, l: category }, ...baseCatOptions]
      : baseCatOptions;
  const iconOptions =
    icon && !VIDEO_ICON_OPTIONS.some((o) => o.v === icon)
      ? [{ v: icon, l: icon }, ...VIDEO_ICON_OPTIONS]
      : VIDEO_ICON_OPTIONS;

  return (
    <>
      <div className="phd">
        <div>
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/admin/cms?tab=videos">Website CMS</Link>
            <Ic name="chevron-right" />
            <span>Videos</span>
          </nav>
          <h1>{isNew ? 'New video' : title || 'Edit video'}</h1>
          <p>
            {isNew
              ? 'Upload and publish a video for the TFN Academy website.'
              : `Status: ${isPublished ? 'Published' : 'Draft'}`}
          </p>
        </div>
        <div className="pha" style={{ gap: 8 }}>
          <Link className="btn btn-line btn-sm" to="/admin/cms?tab=videos">
            Back to videos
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
                    err instanceof ApiError ? err.message : 'Unable to unpublish video.',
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
                openModal('Delete video', () => (
                  <DeleteVideoModal
                    video={{ id: detailQ.data!.id, title: detailQ.data!.title }}
                    onDeleted={() => navigate('/admin/cms?tab=videos')}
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
            title="Video details"
            right={
              <div className="row" style={{ gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-line btn-sm"
                  disabled={isSaving}
                  onClick={async () => {
                    const saved = await saveVideo(false);
                    if (saved) {
                      toast(isNew ? 'Video saved as draft.' : 'Changes saved.');
                      navigate('/admin/cms?tab=videos');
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
                    const saved = await saveVideo(true);
                    if (saved) {
                      toast('Video published to the website.');
                      navigate('/admin/cms?tab=videos');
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
              <div className="fld" style={{ gridColumn: '1 / -1' }}>
                <label>Video title</label>
                <input
                  className="inp"
                  placeholder="e.g. Inside a TFN classroom"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    setFieldErrs((prev) => ({ ...prev, title: '' }));
                  }}
                />
                {fieldErrs.title && <span className="emsg">{fieldErrs.title}</span>}
              </div>

              <div className="fld">
                <label>Category</label>
                <CustomDropdown
                  value={category}
                  options={catOptions}
                  onChange={(v) => {
                    setCategory(v);
                    setFieldErrs((prev) => ({ ...prev, category: '' }));
                  }}
                  placeholder={catsQ.isLoading ? 'Loading categories…' : 'Select category'}
                />
                {fieldErrs.category && <span className="emsg">{fieldErrs.category}</span>}
              </div>

              <div className="fld">
                <label>Icon</label>
                <div className="row" style={{ gap: 8, alignItems: 'center' }}>
                  <span className="rt" style={{ flexShrink: 0 }}>
                    <Ic name={icon || 'play-circle'} />
                  </span>
                  <div style={{ flex: 1 }}>
                    <CustomDropdown
                      value={icon}
                      options={iconOptions}
                      onChange={(v) => {
                        setIcon(v);
                        setFieldErrs((prev) => ({ ...prev, icon: '' }));
                      }}
                      placeholder="Select icon"
                    />
                  </div>
                </div>
                {fieldErrs.icon && <span className="emsg">{fieldErrs.icon}</span>}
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
                <label>Description</label>
                <textarea
                  className="inp"
                  rows={3}
                  placeholder="A short description of what viewers will see."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
                {fieldErrs.description && <span className="emsg">{fieldErrs.description}</span>}
              </div>

              <div className="fld" style={{ gridColumn: '1 / -1' }}>
                <label>Media alt text / caption (optional)</label>
                <input
                  className="inp"
                  placeholder="Short accessibility description for the video file"
                  value={altText}
                  onChange={(e) => setAltText(e.target.value)}
                />
              </div>
            </div>

            <div className="fld" style={{ marginTop: 14 }}>
              <label>Video file (MP4, WebM or MOV)</label>
              {displayFileName ? (
                <div className="post-att" style={{ justifyContent: 'space-between' }}>
                  <div className="row" style={{ gap: 8 }}>
                    <Ic name="video" />
                    <span>
                      {displayFileName}
                      {displayFileSize ? ` (${formatBytes(displayFileSize)})` : ''}
                    </span>
                  </div>
                  <label className="btn btn-line btn-sm" style={{ cursor: 'pointer' }}>
                    <Ic name="upload" />
                    {uploadMut.isPending ? 'Uploading…' : 'Replace'}
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                      style={{ display: 'none' }}
                      disabled={uploadMut.isPending}
                      onChange={(e) => {
                        handleFileChange(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
              ) : (
                <label className="docp" style={{ cursor: 'pointer' }}>
                  <Ic name="upload" />
                  <div>
                    <b>{uploadMut.isPending ? 'Uploading video…' : 'Click to upload a video'}</b>
                    <small>MP4, WebM, or MOV</small>
                  </div>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                    style={{ display: 'none' }}
                    disabled={uploadMut.isPending}
                    onChange={(e) => {
                      handleFileChange(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>
              )}
              {pendingFile && (
                <small className="muted" style={{ marginTop: 6, display: 'block' }}>
                  File queued — it will upload automatically when you save.
                </small>
              )}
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
              {previewUrl ? (
                <video
                  key={previewUrl}
                  src={previewUrl}
                  controls
                  style={{
                    width: '100%',
                    borderRadius: 10,
                    marginBottom: 12,
                    background: '#000',
                    maxHeight: 220,
                  }}
                />
              ) : (
                <div className="vp" style={{ pointerEvents: 'none', marginBottom: 12 }}>
                  <Ic name={icon || 'play-circle'} />
                  <span>No video uploaded yet</span>
                </div>
              )}
              {category && (
                <span className="pl info" style={{ marginBottom: 6, display: 'inline-flex', gap: 5 }}>
                  <Ic name={icon || 'play-circle'} />
                  {category}
                </span>
              )}
              <h3 style={{ margin: '6px 0 4px' }}>{title || 'Video title'}</h3>
              <p className="muted" style={{ fontSize: 13, margin: 0 }}>
                {description || 'Video description will appear here.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
