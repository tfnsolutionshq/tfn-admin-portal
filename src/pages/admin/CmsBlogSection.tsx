import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useOverlay } from '@/app/providers/OverlayContext';
import { useToast } from '@/app/providers/ToastContext';
import { httpClient } from '@/core/api';
import type {
  AdminBlogCategory,
  AdminBlogPost,
  BlogBodyBlock,
  CreateBlogPostPayload,
  UpdateBlogPostPayload,
} from '@/core/api/cms.types';
import { ApiError } from '@/core/api/types';
import {
  useBlogCategoriesQuery,
  useBlogPostDetailQuery,
  useBlogPostsListQuery,
  useCreateBlogCategoryMutation,
  useCreateBlogPostMutation,
  useDeleteBlogCategoryMutation,
  useDeleteBlogPostMutation,
  usePublishBlogPostMutation,
  useUnpublishBlogPostMutation,
  useUpdateBlogCategoryMutation,
  useUpdateBlogPostMutation,
  useUploadBlogMediaMutation,
} from '@/hooks/queries';
import { safeDate } from '@/pages/admin/generalHelpers';
import { Ic } from '@/shared/components/Icon';
import {
  BlogRichTextEditor,
  estimateReadMinutes,
} from '@/shared/components/ui/BlogRichTextEditor';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { DataTable, Pagination, SearchBox } from '@/shared/components/ui/DataTable';
import { Loader } from '@/shared/components/ui/Loader';
import { Card } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ChipsBar } from '@/shared/components/ui/TabsBar';
import { fD, fDT } from '@/shared/utils/format';

/* ===== Helpers ===== */

const COVER_ICON_OPTIONS = [
  { v: 'book', l: 'Book (default)' },
  { v: 'compass', l: 'Compass (career guide)' },
  { v: 'layers', l: 'Layers (projects / portfolio)' },
  { v: 'cloud', l: 'Cloud (DevOps / cloud)' },
  { v: 'megaphone', l: 'Megaphone (marketing)' },
  { v: 'code-2', l: 'Code (engineering)' },
  { v: 'award', l: 'Award (certifications)' },
  { v: 'graduation-cap', l: 'Graduation cap (learning)' },
  { v: 'headphones', l: 'Headphones (remote / VA)' },
  { v: 'smile', l: 'Smile (kids & teens)' },
  { v: 'sparkles', l: 'Sparkles (AI / design)' },
  { v: 'briefcase', l: 'Briefcase (work / jobs)' },
];

function blogStatusKey(p: AdminBlogPost): 'draft' | 'scheduled' | 'published' {
  const st = String(p.status || '').toLowerCase();
  if (st === 'published') return 'published';
  if (st === 'scheduled') return 'scheduled';
  return 'draft';
}

function blogStatusLabel(p: AdminBlogPost): string {
  const k = blogStatusKey(p);
  if (k === 'published') return 'Published';
  if (k === 'scheduled') return 'Scheduled';
  return 'Draft';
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

function blogCoverUrl(p: AdminBlogPost | Record<string, unknown> | null | undefined): string {
  if (!p || typeof p !== 'object') return '';
  const rec = p as Record<string, unknown>;
  const media = rec.media && typeof rec.media === 'object' ? (rec.media as Record<string, unknown>) : null;
  const cover = rec.cover && typeof rec.cover === 'object' ? (rec.cover as Record<string, unknown>) : null;
  // Prefer signed admin download_url first so both draft and published posts render reliably in the admin portal
  const raw =
    (typeof media?.download_url === 'string' && media.download_url) ||
    (typeof cover?.download_url === 'string' && cover.download_url) ||
    (typeof rec.download_url === 'string' && rec.download_url) ||
    (typeof rec.cover_url === 'string' && rec.cover_url) ||
    (typeof rec.cover_image_url === 'string' && rec.cover_image_url) ||
    (typeof media?.url === 'string' && media.url) ||
    (typeof cover?.url === 'string' && cover.url) ||
    (typeof rec.url === 'string' && rec.url) ||
    '';
  return resolveMediaUrl(raw);
}

function blogCategoryName(p: AdminBlogPost): string {
  return p.category?.name || p.category_name || 'Uncategorised';
}

function blogReadTimeLabel(p: AdminBlogPost): string {
  if (p.read_time_label) return p.read_time_label;
  const mins = p.read_time ?? p.read_time_minutes;
  if (mins && Number(mins) > 0) return `${mins} min read`;
  if (Array.isArray(p.body) && p.body.length > 0) {
    return `${estimateReadMinutes(p.body)} min read`;
  }
  return '';
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function BlogThumb({ url, alt, icon }: { url: string; alt: string; icon: string }) {
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    setBroken(false);
  }, [url]);

  if (url && !broken) {
    return (
      <img
        src={url}
        alt={alt}
        className="cms-thumb"
        onError={() => setBroken(true)}
      />
    );
  }

  return (
    <span className="rt">
      <Ic name={icon || 'book'} />
    </span>
  );
}

/* ===== Blog Categories Management Modal ===== */

function BlogCategoriesModal() {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();

  const catsQ = useBlogCategoriesQuery({ per_page: 100, sort: 'sort_order' });
  const createMut = useCreateBlogCategoryMutation();
  const updateMut = useUpdateBlogCategoryMutation();
  const deleteMut = useDeleteBlogCategoryMutation();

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
      toast('Blog category created.');
    } catch (err) {
      setFormErr(err instanceof ApiError ? err.message : 'Unable to create category.');
    }
  };

  const startEdit = (c: AdminBlogCategory) => {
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
      toast('Category updated.');
    } catch (err) {
      setFormErr(err instanceof ApiError ? err.message : 'Unable to update category.');
    }
  };

  const handleDelete = async (c: AdminBlogCategory) => {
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
            placeholder="e.g. Career Guides"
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
        <Loader label="Loading categories…" />
      ) : categories.length === 0 ? (
        <p className="muted">No blog categories yet. Add one above.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 320, overflowY: 'auto' }}>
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
                      <b style={{ fontSize: 13.5 }}>{c.name}</b>
                      <small className="muted" style={{ display: 'block', fontSize: 11.5 }}>
                        Order: {c.sort_order ?? 0}
                        {c.posts_count !== undefined && c.posts_count !== null
                          ? ` · ${c.posts_count} ${c.posts_count === 1 ? 'post' : 'posts'}`
                          : ''}
                      </small>
                    </div>
                    <button
                      type="button"
                      className="btn btn-line btn-sm"
                      onClick={() => startEdit(c)}
                    >
                      Edit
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

      <div className="mf">
        <button type="button" className="btn btn-line" onClick={closeOverlays}>
          Done
        </button>
      </div>
    </>
  );
}

/* ===== Publish / Schedule Modal ===== */

function PublishBlogModal({
  post,
  onDone,
}: {
  post: { id: string; title: string };
  onDone?: () => void;
}) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const publishMut = usePublishBlogPostMutation();

  const [mode, setMode] = useState<'now' | 'schedule'>('now');
  const [scheduledAt, setScheduledAt] = useState('');
  const [err, setErr] = useState('');

  const handleConfirm = async () => {
    setErr('');
    let publishedAt: string | null = null;
    if (mode === 'schedule') {
      if (!scheduledAt) {
        setErr('Pick a future date and time to schedule this post.');
        return;
      }
      const d = new Date(scheduledAt);
      if (Number.isNaN(d.getTime()) || d.getTime() <= Date.now()) {
        setErr('Scheduled time must be in the future.');
        return;
      }
      publishedAt = d.toISOString();
    }

    try {
      await publishMut.mutateAsync({ id: post.id, payload: { published_at: publishedAt } });
      closeOverlays();
      toast(
        mode === 'schedule'
          ? `"${post.title}" scheduled for publishing.`
          : `"${post.title}" published to the website.`,
      );
      onDone?.();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Unable to publish article.');
    }
  };

  return (
    <>
      <p style={{ marginBottom: 12 }}>
        Choose when <b>{post.title}</b> should go live on the TFN Academy website.
      </p>

      {err && (
        <div className="callout bad" style={{ marginBottom: 12 }}>
          <Ic name="circle-alert" />
          <span>{err}</span>
        </div>
      )}

      <div className="fld">
        <label>Publishing option</label>
        <CustomDropdown
          value={mode}
          options={[
            { v: 'now', l: 'Publish immediately' },
            { v: 'schedule', l: 'Schedule for a future date & time' },
          ]}
          onChange={(v) => setMode(v as 'now' | 'schedule')}
        />
      </div>

      {mode === 'schedule' && (
        <div className="fld" style={{ marginTop: 10 }}>
          <label>Publish date &amp; time</label>
          <input
            type="datetime-local"
            className="inp"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
          />
        </div>
      )}

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          disabled={publishMut.isPending}
          onClick={closeOverlays}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          disabled={publishMut.isPending}
          onClick={handleConfirm}
        >
          {publishMut.isPending
            ? 'Publishing…'
            : mode === 'schedule'
            ? 'Schedule article'
            : 'Publish now'}
        </button>
      </div>
    </>
  );
}

/* ===== Delete Blog Post Modal ===== */

function DeleteBlogModal({
  post,
  onDeleted,
}: {
  post: { id: string; title: string };
  onDeleted?: () => void;
}) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const deleteMut = useDeleteBlogPostMutation();
  const [err, setErr] = useState('');

  const handleDelete = async () => {
    setErr('');
    try {
      await deleteMut.mutateAsync(post.id);
      closeOverlays();
      toast(`Deleted "${post.title}".`);
      onDeleted?.();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Unable to delete blog post.');
    }
  };

  return (
    <>
      <p style={{ marginBottom: 12 }}>
        Are you sure you want to permanently delete <b>{post.title}</b>? This cannot be undone.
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
          {deleteMut.isPending ? 'Deleting…' : 'Delete article'}
        </button>
      </div>
    </>
  );
}

/* ===== Blog Posts List Tab ===== */

const BLOG_SORT_OPTIONS = [
  { v: '-updated_at', l: 'Recently updated' },
  { v: '-published_at', l: 'Recently published' },
  { v: '-created_at', l: 'Newest created' },
  { v: 'title', l: 'Title (A–Z)' },
];

export function CmsBlogTab() {
  const navigate = useNavigate();
  const { openModal } = useOverlay();
  const { toast } = useToast();

  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'scheduled' | 'draft'>('all');
  const [catFilter, setCatFilter] = useState('');
  const [sort, setSort] = useState('-updated_at');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [page, setPage] = useState(1);
  const perPage = 10;

  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const catsQ = useBlogCategoriesQuery({ per_page: 100, sort: 'sort_order' });
  const postsQ = useBlogPostsListQuery({
    page,
    per_page: perPage,
    q: debouncedQuery || undefined,
    status: statusFilter === 'all' ? undefined : statusFilter,
    category_id: catFilter || undefined,
    sort,
  });

  const unpublishMut = useUnpublishBlogPostMutation();

  const categoryOptions = useMemo(
    () => [
      { v: '', l: 'All categories' },
      ...(catsQ.data?.data || []).map((c) => ({ v: c.id, l: c.name })),
    ],
    [catsQ.data],
  );

  const rows = postsQ.data?.data || [];
  const meta = postsQ.data?.meta;
  const totalPages = Math.max(1, meta?.last_page ?? 1);
  const totalRows = meta?.total ?? rows.length;
  const currentPage = meta?.current_page ?? page;

  const handleUnpublish = async (p: AdminBlogPost) => {
    setBusyId(p.id);
    try {
      await unpublishMut.mutateAsync(p.id);
      toast(`Moved "${p.title}" back to draft.`);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to unpublish article.', 'circle-alert');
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
          { id: 'scheduled', label: 'Scheduled' },
          { id: 'draft', label: 'Draft' },
        ]}
        active={statusFilter}
        onChange={(f) => {
          setStatusFilter(f as 'all' | 'published' | 'scheduled' | 'draft');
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
          placeholder="Search blog posts"
        />
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <div style={{ minWidth: 165 }}>
            <CustomDropdown
              value={catFilter}
              options={categoryOptions}
              onChange={(v) => {
                setCatFilter(v);
                setPage(1);
              }}
              placeholder="All categories"
            />
          </div>
          <div style={{ minWidth: 160 }}>
            <CustomDropdown
              value={sort}
              options={BLOG_SORT_OPTIONS}
              onChange={(v) => {
                setSort(v);
                setPage(1);
              }}
            />
          </div>
          <button
            type="button"
            className="btn btn-line btn-sm"
            onClick={() => openModal('Blog categories', () => <BlogCategoriesModal />)}
          >
            <Ic name="folder" />
            Categories
          </button>
          <button
            type="button"
            className="btn btn-brand btn-sm"
            onClick={() => navigate('/admin/cms/new/blog')}
          >
            <Ic name="plus" />
            New blog post
          </button>
        </div>
      </div>

      <Card>
        {postsQ.isLoading ? (
          <Loader label="Loading blog posts…" />
        ) : postsQ.isError ? (
          <div className="callout bad">
            <Ic name="circle-alert" />
            <span>{(postsQ.error as Error)?.message || 'Unable to load blog posts.'}</span>
            <button
              type="button"
              className="btn btn-line btn-sm"
              style={{ marginLeft: 'auto' }}
              onClick={() => postsQ.refetch()}
            >
              Retry
            </button>
          </div>
        ) : rows.length === 0 ? (
          <div className="empty">
            <Ic name="newspaper" />
            <p>No blog posts match the current filters.</p>
          </div>
        ) : (
          <>
            <DataTable
              rows={rows}
              rowKey={(p) => p.id}
              onRowClick={(p) => navigate(`/admin/cms/edit/blog/${p.id}`)}
              cols={[
                {
                  header: 'Article',
                  className: 'col-title',
                  render: (p) => {
                    const cover = blogCoverUrl(p);
                    const excerpt = p.excerpt || '';
                    return (
                      <div className="pc">
                        <BlogThumb
                          url={cover}
                          alt={p.cover_alt || ''}
                          icon={p.cover_icon || 'book'}
                        />
                        <span>
                          <b>{p.title}</b>
                          {excerpt && (
                            <small className="sub">
                              {excerpt.slice(0, 75)}
                              {excerpt.length > 75 ? '…' : ''}
                            </small>
                          )}
                        </span>
                      </div>
                    );
                  },
                },
                {
                  header: 'Category',
                  className: 'nowrap',
                  render: (p) => blogCategoryName(p),
                },
                {
                  header: 'Author',
                  className: 'nowrap',
                  render: (p) => {
                    const rt = blogReadTimeLabel(p);
                    return (
                      <>
                        <span>{p.author_name || 'TFN Academy'}</span>
                        {rt && <small className="sub">{rt}</small>}
                      </>
                    );
                  },
                },
                {
                  header: 'Status',
                  className: 'nowrap',
                  render: (p) => (
                    <>
                      <Pill status={blogStatusLabel(p)} />
                      {p.published_at && (
                        <small className="sub">{fD(safeDate(p.published_at))}</small>
                      )}
                    </>
                  ),
                },
                {
                  header: '',
                  className: 'ra',
                  render: (p) => {
                    const st = blogStatusKey(p);
                    const busy = busyId === p.id;
                    return (
                      <div
                        className="row"
                        style={{ justifyContent: 'flex-end' }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          className="btn btn-line btn-sm"
                          onClick={() => navigate(`/admin/cms/edit/blog/${p.id}`)}
                        >
                          Edit
                        </button>
                        {st === 'draft' ? (
                          <button
                            type="button"
                            className="btn btn-brand btn-sm"
                            onClick={() =>
                              openModal('Publish article', () => <PublishBlogModal post={p} />)
                            }
                          >
                            Publish
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-line btn-sm"
                            disabled={busy}
                            onClick={() => handleUnpublish(p)}
                          >
                            {busy ? '…' : 'Unpublish'}
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-line btn-sm"
                          title="Delete article"
                          onClick={() =>
                            openModal('Delete article', () => <DeleteBlogModal post={p} />)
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

/* ===== Blog Post Editor Page (Create & Edit) ===== */

export function CmsBlogEditor({ itemId }: { itemId?: string }) {
  const navigate = useNavigate();
  const { openModal } = useOverlay();
  const { toast } = useToast();

  const isNew = !itemId || itemId === 'new';
  const detailQ = useBlogPostDetailQuery(isNew ? null : itemId, !isNew);
  const catsQ = useBlogCategoriesQuery({ per_page: 100, sort: 'sort_order' });

  const createMut = useCreateBlogPostMutation();
  const updateMut = useUpdateBlogPostMutation();
  const uploadMut = useUploadBlogMediaMutation();
  const unpublishMut = useUnpublishBlogPostMutation();

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [categoryId, setCategoryId] = useState('');
  const [authorName, setAuthorName] = useState('TFN Academy');
  const [excerpt, setExcerpt] = useState('');
  const [coverIcon, setCoverIcon] = useState('book');
  const [coverUrl, setCoverUrl] = useState('');
  const [coverAlt, setCoverAlt] = useState('');
  const [coverImgBroken, setCoverImgBroken] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingPreviewUrl, setPendingPreviewUrl] = useState('');
  const [body, setBody] = useState<BlogBodyBlock[]>([]);
  const [editorSyncKey, setEditorSyncKey] = useState('new');
  const [hydratedId, setHydratedId] = useState<string | null>(null);
  const [fieldErrs, setFieldErrs] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState('');

  const categories = catsQ.data?.data || [];

  // Default category for new posts
  useEffect(() => {
    if (isNew && !categoryId && categories.length > 0) {
      setCategoryId(categories[0].id);
    }
  }, [isNew, categoryId, categories]);

  // Hydrate existing post
  useEffect(() => {
    const p = detailQ.data;
    if (!p || isNew || hydratedId === p.id) return;
    setTitle(p.title || '');
    setSlug(p.slug || '');
    setSlugTouched(true);
    setCategoryId(p.category_id || p.category?.id || '');
    setAuthorName(p.author_name || 'TFN Academy');
    setExcerpt(p.excerpt || '');
    setCoverIcon(p.cover_icon || 'book');
    setCoverUrl(blogCoverUrl(p));
    setCoverImgBroken(false);
    setCoverAlt(p.cover_alt || p.media?.alt_text || '');
    const initialBody = Array.isArray(p.body) ? p.body : [];
    setBody(initialBody);
    setEditorSyncKey(`${p.id}-${p.updated_at || ''}`);
    setHydratedId(p.id);
  }, [detailQ.data, isNew, hydratedId]);

  // Clean up object URL on unmount
  useEffect(() => {
    return () => {
      if (pendingPreviewUrl) URL.revokeObjectURL(pendingPreviewUrl);
    };
  }, [pendingPreviewUrl]);

  const effectiveSlug = slug.trim() || slugify(title);
  const selectedCatName =
    categories.find((c) => c.id === categoryId)?.name ||
    detailQ.data?.category?.name ||
    'Category';
  const estimatedMins = estimateReadMinutes(body);
  const displayedReadTime = `${estimatedMins} min read`;
  const previewImageUrl = pendingPreviewUrl || coverUrl;

  const isSaving = createMut.isPending || updateMut.isPending || uploadMut.isPending;

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!title.trim()) next.title = 'Enter an article title.';
    if (!categoryId) next.category_id = 'Select a blog category.';
    if (!excerpt.trim()) next.excerpt = 'Enter a short excerpt / summary.';
    if (body.length === 0) next.body = 'Write at least one paragraph, heading, or list item.';
    setFieldErrs(next);
    return Object.keys(next).length === 0;
  };

  const savePost = async (): Promise<AdminBlogPost | null> => {
    setFormErr('');
    if (!validate()) return null;

    try {
      let saved: AdminBlogPost;
      if (isNew) {
        const payload: CreateBlogPostPayload = {
          title: title.trim(),
          slug: slug.trim() || undefined,
          excerpt: excerpt.trim(),
          category_id: categoryId,
          body,
          cover_icon: coverIcon || 'book',
          author_name: authorName.trim() || 'TFN Academy',
          read_time: estimatedMins,
        };
        saved = await createMut.mutateAsync(payload);
      } else {
        const payload: UpdateBlogPostPayload = {
          title: title.trim(),
          slug: slug.trim() || undefined,
          excerpt: excerpt.trim(),
          category_id: categoryId,
          body,
          cover_icon: coverIcon || 'book',
          author_name: authorName.trim() || 'TFN Academy',
          read_time: estimatedMins,
        };
        saved = await updateMut.mutateAsync({ id: itemId!, payload });
      }

      if (pendingFile && saved.id) {
        try {
          const uploaded = await uploadMut.mutateAsync({
            id: saved.id,
            file: pendingFile,
            altText: coverAlt.trim() || title.trim(),
          });
          const nextUrl = blogCoverUrl(uploaded);
          if (nextUrl) {
            setCoverUrl(nextUrl);
            setCoverImgBroken(false);
          }
          setPendingFile(null);
          if (pendingPreviewUrl) {
            URL.revokeObjectURL(pendingPreviewUrl);
            setPendingPreviewUrl('');
          }
        } catch (upErr) {
          toast(
            upErr instanceof ApiError
              ? `Post saved, but cover upload failed: ${upErr.message}`
              : 'Post saved, but cover image upload failed.',
            'triangle-alert',
          );
        }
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
        setFormErr('Unable to save blog post.');
      }
      return null;
    }
  };

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast('Cover image must be JPEG, PNG, or WebP.', 'circle-alert');
      return;
    }

    // If editing an existing post, upload immediately via POST /media
    if (!isNew && itemId) {
      try {
        const updated = await uploadMut.mutateAsync({
          id: itemId,
          file,
          altText: coverAlt.trim() || title.trim(),
        });
        const nextUrl = blogCoverUrl(updated);
        if (nextUrl) {
          setCoverUrl(nextUrl);
          setCoverImgBroken(false);
        }
        toast('Cover image uploaded.');
      } catch (err) {
        toast(
          err instanceof ApiError ? err.message : 'Unable to upload cover image.',
          'circle-alert',
        );
      }
      return;
    }

    // For a brand-new post, queue for upload right after creation
    if (pendingPreviewUrl) URL.revokeObjectURL(pendingPreviewUrl);
    setPendingFile(file);
    setPendingPreviewUrl(URL.createObjectURL(file));
  };

  if (!isNew && detailQ.isLoading) {
    return <Loader label="Loading article…" />;
  }

  if (!isNew && detailQ.isError) {
    return (
      <Card>
        <div className="callout bad">
          <Ic name="circle-alert" />
          <span>{(detailQ.error as Error)?.message || 'Unable to load blog post.'}</span>
          <div className="row" style={{ marginLeft: 'auto', gap: 8 }}>
            <Link className="btn btn-line btn-sm" to="/admin/cms?tab=blog">
              Back to blog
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

  const currentStatus = detailQ.data ? blogStatusKey(detailQ.data) : 'draft';

  return (
    <>
      <div className="phd">
        <div>
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/admin/cms?tab=blog">Website CMS</Link>
            <Ic name="chevron-right" />
            <span>Blog posts</span>
          </nav>
          <h1>{isNew ? 'New blog post' : title || 'Edit blog post'}</h1>
          <p>
            {isNew
              ? 'Write and preview your article before publishing to the website.'
              : `Status: ${detailQ.data ? blogStatusLabel(detailQ.data) : 'Draft'}${
                  detailQ.data?.published_at
                    ? ` · ${fDT(safeDate(detailQ.data.published_at))}`
                    : ''
                }`}
          </p>
        </div>
        <div className="pha" style={{ gap: 8 }}>
          <Link className="btn btn-line btn-sm" to="/admin/cms?tab=blog">
            Back to blog
          </Link>
          {!isNew && detailQ.data && currentStatus !== 'draft' && (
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
                    err instanceof ApiError ? err.message : 'Unable to unpublish.',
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
                openModal('Delete article', () => (
                  <DeleteBlogModal
                    post={{ id: detailQ.data!.id, title: detailQ.data!.title }}
                    onDeleted={() => navigate('/admin/cms?tab=blog')}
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
            title="Article details"
            right={
              <div className="row" style={{ gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-line btn-sm"
                  disabled={isSaving}
                  onClick={async () => {
                    const saved = await savePost();
                    if (saved) {
                      toast(isNew ? 'Blog post created as draft.' : 'Changes saved.');
                      if (isNew) navigate(`/admin/cms/edit/blog/${saved.id}`, { replace: true });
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
                    const saved = await savePost();
                    if (saved) {
                      openModal('Publish article', () => (
                        <PublishBlogModal
                          post={{ id: saved.id, title: saved.title }}
                          onDone={() => navigate('/admin/cms?tab=blog')}
                        />
                      ));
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
                <label>Article title</label>
                <input
                  className="inp"
                  placeholder="e.g. Five beginner projects that make a portfolio stand out"
                  value={title}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    setTitle(nextTitle);
                    if (!slugTouched) setSlug(slugify(nextTitle));
                    setFieldErrs((prev) => ({ ...prev, title: '' }));
                  }}
                />
                {fieldErrs.title && <span className="emsg">{fieldErrs.title}</span>}
              </div>

              <div className="fld">
                <label>URL slug (optional)</label>
                <input
                  className="inp"
                  placeholder="auto-generated-from-title"
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value);
                  }}
                />
                <small className="muted">
                  academy.tfnsolutions.us/blog/{effectiveSlug || 'your-slug'}
                </small>
                {fieldErrs.slug && <span className="emsg">{fieldErrs.slug}</span>}
              </div>

              <div className="fld">
                <label
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                >
                  <span>Category</span>
                  <button
                    type="button"
                    className="btn btn-line btn-sm"
                    style={{ padding: '2px 8px', fontSize: 11 }}
                    onClick={() => openModal('Blog categories', () => <BlogCategoriesModal />)}
                  >
                    Manage
                  </button>
                </label>
                <CustomDropdown
                  value={categoryId}
                  options={categories.map((c) => ({ v: c.id, l: c.name }))}
                  onChange={(v) => {
                    setCategoryId(v);
                    setFieldErrs((prev) => ({ ...prev, category_id: '' }));
                  }}
                  placeholder={catsQ.isLoading ? 'Loading categories…' : 'Select category'}
                />
                {fieldErrs.category_id && <span className="emsg">{fieldErrs.category_id}</span>}
              </div>

              <div className="fld">
                <label>Author name</label>
                <input
                  className="inp"
                  placeholder="TFN Academy"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                />
                {fieldErrs.author_name && <span className="emsg">{fieldErrs.author_name}</span>}
              </div>

              <div className="fld">
                <label>Read time (auto-calculated)</label>
                <input
                  className="inp"
                  value={displayedReadTime}
                  readOnly
                  disabled
                />
                <small className="muted">
                  Auto-calculated from the article's word count and sent on save.
                </small>
              </div>

              <div className="fld" style={{ gridColumn: '1 / -1' }}>
                <label>Excerpt / lede</label>
                <textarea
                  className="inp"
                  rows={3}
                  placeholder="A 1–2 sentence summary shown on the blog index and below the article title."
                  value={excerpt}
                  onChange={(e) => {
                    setExcerpt(e.target.value);
                    setFieldErrs((prev) => ({ ...prev, excerpt: '' }));
                  }}
                />
                {fieldErrs.excerpt && <span className="emsg">{fieldErrs.excerpt}</span>}
              </div>

              <div className="fld">
                <label>Cover icon (fallback)</label>
                <CustomDropdown
                  value={coverIcon}
                  options={COVER_ICON_OPTIONS}
                  onChange={setCoverIcon}
                />
              </div>

              <div className="fld">
                <label>Cover image alt text</label>
                <input
                  className="inp"
                  placeholder="Describe the cover image for accessibility"
                  value={coverAlt}
                  onChange={(e) => setCoverAlt(e.target.value)}
                />
              </div>
            </div>

            <div className="fld" style={{ marginTop: 14 }}>
              <label>Cover image (JPEG, PNG or WebP)</label>
              <div className="logo-row" style={{ flexWrap: 'wrap', gap: 12 }}>
                {previewImageUrl && !coverImgBroken ? (
                  <img
                    src={previewImageUrl}
                    alt={coverAlt || title}
                    onError={() => setCoverImgBroken(true)}
                    style={{
                      width: 120,
                      height: 72,
                      objectFit: 'cover',
                      borderRadius: 10,
                      border: '1px solid var(--line)',
                    }}
                  />
                ) : (
                  <span className="rt big">
                    <Ic name={coverIcon || 'book'} />
                  </span>
                )}
                <label className="btn btn-line btn-sm" style={{ cursor: 'pointer' }}>
                  <Ic name="upload" />
                  {uploadMut.isPending
                    ? 'Uploading…'
                    : previewImageUrl
                    ? 'Replace cover image'
                    : 'Upload cover image'}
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
            </div>

            <div className="fld" style={{ marginTop: 18 }}>
              <label>Article body</label>
              <BlogRichTextEditor
                blocks={body}
                syncKey={editorSyncKey}
                onChange={(next) => {
                  setBody(next);
                  setFieldErrs((prev) => ({ ...prev, body: '' }));
                }}
              />
              {fieldErrs.body && <span className="emsg">{fieldErrs.body}</span>}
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
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: 8,
                  marginBottom: 10,
                  fontSize: 12,
                }}
              >
                <span className="pl info">{selectedCatName}</span>
                <span className="muted">{displayedReadTime}</span>
                <span className="muted">· By {authorName.trim() || 'TFN Academy'}</span>
              </div>

              <h3 style={{ marginBottom: 6 }}>{title || 'Untitled article'}</h3>
              <p className="muted" style={{ fontSize: 13, marginBottom: 12 }}>
                {excerpt || 'Your short summary / lede will appear here.'}
              </p>

              {previewImageUrl && !coverImgBroken ? (
                <img
                  src={previewImageUrl}
                  alt={coverAlt || title}
                  onError={() => setCoverImgBroken(true)}
                  style={{
                    width: '100%',
                    height: 150,
                    objectFit: 'cover',
                    borderRadius: 10,
                    marginBottom: 14,
                  }}
                />
              ) : (
                <div
                  style={{
                    height: 110,
                    borderRadius: 10,
                    marginBottom: 14,
                    display: 'grid',
                    placeItems: 'center',
                    background: 'var(--bg-soft, rgba(59,130,246,.08))',
                    border: '1px dashed var(--line-2)',
                  }}
                >
                  <span className="rt big">
                    <Ic name={coverIcon || 'book'} />
                  </span>
                </div>
              )}

              <div style={{ fontSize: 13, lineHeight: 1.6 }}>
                {body.length === 0 ? (
                  <p className="muted">Start writing in the editor to preview your article body.</p>
                ) : (
                  body.map((blk, i) => {
                    if (blk.type === 'heading') {
                      return (
                        <h4
                          key={i}
                          style={{
                            fontFamily: 'var(--display)',
                            fontSize: 15,
                            fontWeight: 700,
                            margin: '14px 0 6px',
                          }}
                        >
                          {blk.text}
                        </h4>
                      );
                    }
                    if (blk.type === 'list') {
                      return (
                        <ul key={i} style={{ margin: '0 0 10px', paddingLeft: 18 }}>
                          {(blk.items || []).map((it, j) => (
                            <li key={j} style={{ marginBottom: 4 }}>
                              {it}
                            </li>
                          ))}
                        </ul>
                      );
                    }
                    return (
                      <p key={i} style={{ margin: '0 0 10px' }}>
                        {blk.text}
                      </p>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
