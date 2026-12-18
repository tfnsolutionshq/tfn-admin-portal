import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import { useOverlay } from '@/app/providers/OverlayContext';
import { useToast } from '@/app/providers/ToastContext';
import { ApiError } from '@/core/api';
import { formatRoleLabel } from '@/core/api/auth.types';
import type {
  ClassroomPostItem,
  ClassroomPostType,
  CohortItem,
} from '@/core/api/cohorts.types';
import {
  useClassroomPostsQuery,
  useCohortDetailQuery,
  useCohortsListQuery,
  useCreateClassroomPostMutation,
  useLikeClassroomPostMutation,
  usePinClassroomPostMutation,
  useRemoveClassroomPostMutation,
  useUnpinClassroomPostMutation,
} from '@/hooks/queries';
import { Ic } from '@/shared/components/Icon';
import { Av } from '@/shared/components/ui/Avatar';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { Pagination, SearchBox } from '@/shared/components/ui/DataTable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { Loader } from '@/shared/components/ui/Loader';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ChipsBar } from '@/shared/components/ui/TabsBar';
import { ago } from '@/shared/utils/format';
import { safeDate } from './generalHelpers';

/* ===== Helpers ===== */

const TYPE_LABELS: Record<string, string> = {
  announcement: 'Announcement',
  discussion: 'Discussion',
  question: 'Question',
};

function postTypeLabel(type?: string | null): string {
  const key = (type || 'discussion').toLowerCase();
  return TYPE_LABELS[key] || (type ? type.charAt(0).toUpperCase() + type.slice(1) : 'Post');
}

function postBodyOf(p: ClassroomPostItem): string {
  return p.body || p.text || '';
}

function postAuthorName(p: ClassroomPostItem): string {
  if (typeof p.author === 'string' && p.author.trim()) return p.author;
  if (p.author && typeof p.author === 'object' && p.author.name) return p.author.name;
  if (p.user?.name) return p.user.name;
  if (p.author_name) return p.author_name;
  return 'User';
}

function postAuthorRole(p: ClassroomPostItem): string {
  if (p.author_role) return formatRoleLabel([p.author_role]);
  if (p.author && typeof p.author === 'object') {
    if (p.author.role) return formatRoleLabel([p.author.role]);
    if (p.author.roles?.length) return formatRoleLabel(p.author.roles);
  }
  if (p.user?.role) return formatRoleLabel([p.user.role]);
  if (p.user?.roles?.length) return formatRoleLabel(p.user.roles);
  return 'Member';
}

function isPostPinned(p: ClassroomPostItem): boolean {
  return Boolean(p.pinned || p.is_pinned || p.pinned_at);
}

function postLikesCount(p: ClassroomPostItem): number {
  const n = p.likes_count ?? p.likes ?? 0;
  return typeof n === 'number' && !Number.isNaN(n) ? n : 0;
}

function isPostLiked(p: ClassroomPostItem): boolean {
  return Boolean(p.liked_by_me || p.is_liked || p.liked);
}

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function postAttachmentMeta(p: ClassroomPostItem): {
  name: string;
  url?: string;
  isImage: boolean;
  sizeLabel: string;
  alt?: string;
} | null {
  if (p.attachment && typeof p.attachment === 'object') {
    const att = p.attachment;
    const name = att.original_name || att.name || att.filename || 'Attachment';
    const url = att.download_url || att.url || p.attachment_url || undefined;
    const isImage =
      att.kind === 'image' ||
      Boolean(att.mime_type && att.mime_type.toLowerCase().startsWith('image/')) ||
      /\.(png|jpe?g|gif|webp|avif)$/i.test(name);
    return {
      name,
      url,
      isImage,
      sizeLabel: formatFileSize(att.size_bytes),
      alt: att.alt_text || name,
    };
  }
  if (typeof p.attachment === 'string' && p.attachment.trim()) {
    const name = p.attachment_name || p.attachment.split('/').pop() || 'Attachment';
    const url = /^https?:\/\//i.test(p.attachment) ? p.attachment : p.attachment_url || undefined;
    return {
      name,
      url,
      isImage: /\.(png|jpe?g|gif|webp|avif)$/i.test(name),
      sizeLabel: '',
      alt: name,
    };
  }
  if (p.attachment_url) {
    const name = p.attachment_name || p.attachment_url.split('/').pop() || 'Attachment';
    return {
      name,
      url: p.attachment_url,
      isImage: /\.(png|jpe?g|gif|webp|avif)$/i.test(name),
      sizeLabel: '',
      alt: name,
    };
  }
  return null;
}

function cohortStatusDisplay(status?: string): string {
  const s = (status || 'draft').toLowerCase();
  if (s === 'open') return 'Open';
  if (s === 'running' || s === 'active') return 'Running';
  if (s === 'completed') return 'Completed';
  return 'Draft';
}

function cohortEnrolledCount(c: CohortItem): number {
  return c.seats_taken ?? c.enrolled_count ?? c.members_count ?? 0;
}

function cohortProgrammeName(c: CohortItem): string {
  if (typeof c.programme === 'string' && c.programme.trim()) return c.programme;
  if (c.programme && typeof c.programme === 'object') {
    return c.programme.name || c.programme.title || '';
  }
  return c.programme_name || '';
}

function cohortFacilitatorSummary(c: CohortItem): string {
  if (!Array.isArray(c.facilitators) || !c.facilitators.length) return 'No facilitator';
  return c.facilitators
    .map((f) => f.name)
    .filter(Boolean)
    .join(', ');
}

/* ===== Remove Post Confirmation Modal ===== */

function RemovePostModal({
  cohortId,
  post,
}: {
  cohortId: string;
  post: ClassroomPostItem;
}) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const removeMut = useRemoveClassroomPostMutation();

  const [reason, setReason] = useState('');
  const [errMsg, setErrMsg] = useState('');

  const handleConfirm = async () => {
    setErrMsg('');
    try {
      await removeMut.mutateAsync({
        cohortId,
        postId: post.id,
        reason: reason.trim() || undefined,
      });
      closeOverlays();
      toast('Post removed');
    } catch (err) {
      setErrMsg(err instanceof ApiError ? err.message : 'Unable to remove post.');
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

      <div className="callout warn" style={{ marginBottom: 14 }}>
        <Ic name="circle-alert" />
        <span>
          Removing this post by <b>{postAuthorName(post)}</b> hides it from the classroom feed.
          Every moderation action is logged.
        </span>
      </div>

      <div className="fld">
        <label htmlFor="rem-reason">Reason (optional)</label>
        <input
          id="rem-reason"
          className="inp"
          placeholder="e.g. Off-topic"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          disabled={removeMut.isPending}
        />
      </div>

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          onClick={closeOverlays}
          disabled={removeMut.isPending}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          onClick={handleConfirm}
          disabled={removeMut.isPending}
        >
          {removeMut.isPending ? 'Removing…' : 'Remove post'}
        </button>
      </div>
    </>
  );
}

/* ===== Live Admin Classroom Feed ===== */

function AdminClassroomFeed({ cohort }: { cohort: CohortItem }) {
  const { user } = useAuth();
  const { openModal } = useOverlay();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [postBody, setPostBody] = useState('');
  const [postType, setPostType] = useState<ClassroomPostType>('announcement');
  const [attachment, setAttachment] = useState<File | null>(null);
  const [composerErr, setComposerErr] = useState('');
  const [replyMap, setReplyMap] = useState<Record<string, string>>({});
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [pinningId, setPinningId] = useState<string | null>(null);
  const [likingId, setLikingId] = useState<string | null>(null);

  const [typeFilter, setTypeFilter] = useState('all');
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [sort, setSort] = useState('-created_at');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [page, setPage] = useState(1);
  const perPage = 10;

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const postsQ = useClassroomPostsQuery(cohort.id, {
    page,
    per_page: perPage,
    q: debouncedQuery || undefined,
    type: typeFilter === 'all' ? undefined : typeFilter,
    pinned: pinnedOnly ? true : undefined,
    replies: false,
    removed: false,
    sort,
  });

  const repliesQ = useClassroomPostsQuery(cohort.id, {
    page: 1,
    per_page: 100,
    replies: true,
    removed: false,
    sort: 'created_at',
  });

  const createMut = useCreateClassroomPostMutation();
  const pinMut = usePinClassroomPostMutation();
  const unpinMut = useUnpinClassroomPostMutation();
  const likeMut = useLikeClassroomPostMutation();

  const myName = user?.name || 'Admin';
  const rawRows = postsQ.data?.data || [];

  // Always float pinned posts to the top of the current page while preserving order within each group
  const rows = useMemo(() => {
    const copy = [...rawRows];
    copy.sort((a, b) => {
      const aPin = isPostPinned(a) ? 1 : 0;
      const bPin = isPostPinned(b) ? 1 : 0;
      if (aPin !== bPin) return bPin - aPin;
      if (aPin && bPin && a.pinned_at && b.pinned_at) {
        return new Date(b.pinned_at).getTime() - new Date(a.pinned_at).getTime();
      }
      return 0;
    });
    return copy;
  }, [rawRows]);

  // Group replies returned with filter[replies]=true by parent_id
  const repliesByParent = useMemo(() => {
    const map: Record<string, ClassroomPostItem[]> = {};
    for (const r of repliesQ.data?.data || []) {
      if (!r.parent_id) continue;
      if (!map[r.parent_id]) map[r.parent_id] = [];
      map[r.parent_id].push(r);
    }
    return map;
  }, [repliesQ.data]);

  const meta = postsQ.data?.meta;
  const totalPages = Math.max(1, meta?.last_page ?? 1);
  const totalRows = meta?.total ?? rows.length;
  const currentPage = meta?.current_page ?? page;

  const handleCreatePost = async () => {
    setComposerErr('');
    const body = postBody.trim();
    if (!body) {
      setComposerErr('Write something before posting.');
      return;
    }

    try {
      await createMut.mutateAsync({
        cohortId: cohort.id,
        input: {
          type: postType,
          body,
          attachment,
        },
      });
      setPostBody('');
      setAttachment(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      toast(`Posted to ${cohort.name}`);
    } catch (err) {
      if (err instanceof ApiError) {
        setComposerErr(
          err.errors.body?.[0] || err.errors.attachment?.[0] || err.message,
        );
      } else {
        setComposerErr('Unable to publish post. Please try again.');
      }
    }
  };

  const handleReply = async (postId: string) => {
    const body = (replyMap[postId] || '').trim();
    if (!body) return;
    setReplyingTo(postId);
    try {
      await createMut.mutateAsync({
        cohortId: cohort.id,
        input: { parent_id: postId, body },
      });
      setReplyMap((prev) => ({ ...prev, [postId]: '' }));
      toast('Reply posted');
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Unable to post reply', 'circle-alert');
    } finally {
      setReplyingTo(null);
    }
  };

  const handleTogglePin = async (post: ClassroomPostItem) => {
    const pinned = isPostPinned(post);
    setPinningId(post.id);
    try {
      if (pinned) {
        await unpinMut.mutateAsync({ cohortId: cohort.id, postId: post.id });
        toast('Post unpinned');
      } else {
        await pinMut.mutateAsync({ cohortId: cohort.id, postId: post.id });
        toast('Post pinned');
      }
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to update pin status',
        'circle-alert',
      );
    } finally {
      setPinningId(null);
    }
  };

  const handleToggleLike = async (post: ClassroomPostItem) => {
    setLikingId(post.id);
    try {
      await likeMut.mutateAsync({ cohortId: cohort.id, postId: post.id });
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to like post',
        'circle-alert',
      );
    } finally {
      setLikingId(null);
    }
  };

  return (
    <div className="cr">
      <div className="composer">
        <Av name={myName} size={40} />
        <div className="comp-b">
          <textarea
            className="inp"
            rows={3}
            placeholder="Share an update, resource or question with the cohort"
            value={postBody}
            onChange={(e) => {
              setPostBody(e.target.value);
              if (composerErr) setComposerErr('');
            }}
            disabled={createMut.isPending}
            aria-label="New post"
          />
          {composerErr && <span className="emsg">{composerErr}</span>}
          {attachment && (
            <div className="post-att">
              <Ic name="paperclip" />
              <span>{attachment.name}</span>
              <button
                type="button"
                className="iconbtn sm"
                disabled={createMut.isPending}
                onClick={() => {
                  setAttachment(null);
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}
                aria-label="Remove attachment"
              >
                <Ic name="x" />
              </button>
            </div>
          )}
          <div className="comp-f">
            <CustomDropdown
              value={postType}
              options={[
                { v: 'announcement', l: 'Announcement' },
                { v: 'discussion', l: 'Discussion' },
                { v: 'question', l: 'Question' },
              ]}
              onChange={(v) => setPostType(v as ClassroomPostType)}
              placeholder="Type"
            />
            <div className="row" style={{ gap: 8 }}>
              <label className="btn btn-line btn-sm" style={{ cursor: 'pointer' }}>
                <Ic name="paperclip" />
                Attach
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,.pdf"
                  style={{ display: 'none' }}
                  disabled={createMut.isPending}
                  onChange={(e) => {
                    const f = e.target.files?.[0] || null;
                    setAttachment(f);
                  }}
                />
              </label>
              <button
                type="button"
                className="btn btn-brand btn-sm"
                disabled={createMut.isPending}
                onClick={handleCreatePost}
              >
                <Ic name="send" />
                {createMut.isPending && !replyingTo ? 'Posting…' : `Post to ${cohort.name}`}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="callout">
        <Ic name="info" />
        <span>
          Admin posts are labelled so students know they come from the academy team. Every
          moderation action is logged.
        </span>
      </div>

      <ChipsBar
        chips={[
          { id: 'all', label: 'All posts' },
          { id: 'announcement', label: 'Announcement' },
          { id: 'discussion', label: 'Discussion' },
          { id: 'question', label: 'Question' },
        ]}
        active={typeFilter}
        onChange={(t) => {
          setTypeFilter(t);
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
          placeholder="Search posts"
        />
        <div className="row" style={{ gap: 8 }}>
          <button
            type="button"
            className={`chip ${pinnedOnly ? 'on' : ''}`}
            onClick={() => {
              setPinnedOnly((v) => !v);
              setPage(1);
            }}
          >
            <Ic name="pin" />
            Pinned only
          </button>
          <div style={{ minWidth: 150 }}>
            <CustomDropdown
              value={sort}
              options={[
                { v: '-created_at', l: 'Newest first' },
                { v: '-pinned_at', l: 'Pinned first' },
                { v: 'created_at', l: 'Oldest first' },
              ]}
              onChange={(v) => {
                setSort(v);
                setPage(1);
              }}
            />
          </div>
          <span className="muted">
            {postsQ.isLoading ? 'Loading…' : `${totalRows} post${totalRows === 1 ? '' : 's'}`}
          </span>
        </div>
      </div>

      {postsQ.isError && (
        <div className="callout bad" style={{ marginBottom: 14 }}>
          <Ic name="circle-alert" />
          <span>{(postsQ.error as Error)?.message || 'Unable to load classroom posts.'}</span>
          <button
            type="button"
            className="btn btn-line btn-sm"
            style={{ marginLeft: 'auto' }}
            onClick={() => postsQ.refetch()}
          >
            Retry
          </button>
        </div>
      )}

      <div className="feed-l">
        {postsQ.isLoading ? (
          <Card>
            <Loader label="Loading classroom posts…" />
          </Card>
        ) : rows.length ? (
          <>
            {rows.map((p) => {
              const pinned = isPostPinned(p);
              const att = postAttachmentMeta(p);
              const nested = Array.isArray(p.replies) ? p.replies : [];
              const fetchedReplies = repliesByParent[p.id] || [];
              const seenReplyIds = new Set<string>();
              const replies: ClassroomPostItem[] = [];
              for (const r of [...nested, ...fetchedReplies]) {
                if (r.id && seenReplyIds.has(r.id)) continue;
                if (r.id) seenReplyIds.add(r.id);
                replies.push(r);
              }
              const typeKey = (p.type || 'discussion').toLowerCase();
              const isPinBusy = pinningId === p.id;
              const isReplyBusy = replyingTo === p.id;

              return (
                <article key={p.id} className={`post ${pinned ? 'pinned' : ''}`}>
                  <div className="post-h">
                    <Av name={postAuthorName(p)} size={38} />
                    <div>
                      <b>{postAuthorName(p)}</b>
                      <small>
                        {postAuthorRole(p)} · {ago(safeDate(p.created_at))}
                      </small>
                    </div>
                    <div className="post-tags">
                      {pinned && (
                        <span className="pl info">
                          <Ic name="pin" />
                          Pinned
                        </span>
                      )}
                      <span className={`pl ${typeKey === 'announcement' ? 'warn' : 'mute'}`}>
                        {postTypeLabel(p.type)}
                      </span>
                    </div>
                  </div>

                  <p className="post-t">{postBodyOf(p)}</p>

                  {att &&
                    (att.isImage && att.url ? (
                      <div style={{ margin: '10px 0 12px' }}>
                        <a
                          href={att.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ display: 'inline-block', maxWidth: '100%' }}
                        >
                          <img
                            src={att.url}
                            alt={att.alt || att.name}
                            style={{
                              maxWidth: '100%',
                              maxHeight: 340,
                              borderRadius: 12,
                              border: '1px solid var(--line)',
                              display: 'block',
                              objectFit: 'cover',
                            }}
                          />
                        </a>
                        <div className="muted small" style={{ marginTop: 4 }}>
                          {att.name}
                          {att.sizeLabel ? ` · ${att.sizeLabel}` : ''}
                        </div>
                      </div>
                    ) : (
                      <div className="post-att">
                        <Ic name="paperclip" />
                        {att.url ? (
                          <a href={att.url} target="_blank" rel="noopener noreferrer">
                            {att.name}
                          </a>
                        ) : (
                          <span>{att.name}</span>
                        )}
                        {att.sizeLabel && <small className="muted">({att.sizeLabel})</small>}
                      </div>
                    ))}

                  {replies.length > 0 && (
                    <div className="replies">
                      {replies.map((r, idx) => (
                        <div key={r.id || idx} className="reply">
                          <Av name={postAuthorName(r)} size={26} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <b>{postAuthorName(r)}</b>
                            <small> {ago(safeDate(r.created_at))}</small>
                            <p>{postBodyOf(r)}</p>
                          </div>
                          <button
                            type="button"
                            className="lnk bad"
                            title="Remove reply"
                            onClick={() =>
                              openModal('Remove reply', () => (
                                <RemovePostModal cohortId={cohort.id} post={r} />
                              ))
                            }
                          >
                            <Ic name="trash-2" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="post-a">
                    <button
                      type="button"
                      className="lnk"
                      style={isPostLiked(p) ? { color: 'var(--bad)' } : undefined}
                      disabled={likingId === p.id}
                      onClick={() => handleToggleLike(p)}
                      aria-label={isPostLiked(p) ? 'Unlike post' : 'Like post'}
                    >
                      <Ic name="heart" />
                      {postLikesCount(p)}
                    </button>

                    <div className="reply-box">
                      <input
                        className="inp sm"
                        placeholder="Write a reply"
                        value={replyMap[p.id] || ''}
                        onChange={(e) =>
                          setReplyMap((prev) => ({ ...prev, [p.id]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleReply(p.id);
                          }
                        }}
                        disabled={isReplyBusy}
                        aria-label="Reply"
                      />
                      <button
                        type="button"
                        className="btn btn-line btn-sm"
                        disabled={isReplyBusy || !(replyMap[p.id] || '').trim()}
                        onClick={() => handleReply(p.id)}
                      >
                        <Ic name="send" />
                      </button>
                    </div>

                    <button
                      type="button"
                      className="lnk"
                      disabled={isPinBusy}
                      onClick={() => handleTogglePin(p)}
                    >
                      <Ic name="pin" />
                      {isPinBusy ? 'Updating…' : pinned ? 'Unpin' : 'Pin'}
                    </button>

                    <button
                      type="button"
                      className="lnk bad"
                      onClick={() =>
                        openModal('Remove post', () => (
                          <RemovePostModal cohortId={cohort.id} post={p} />
                        ))
                      }
                    >
                      <Ic name="trash-2" />
                      Remove
                    </button>
                  </div>
                </article>
              );
            })}

            <Pagination
              page={currentPage}
              totalPages={totalPages}
              totalRows={totalRows}
              perPage={meta?.per_page ?? perPage}
              onPageChange={setPage}
            />
          </>
        ) : (
          <Card>
            <EmptyState
              title={
                debouncedQuery || typeFilter !== 'all' || pinnedOnly
                  ? 'No posts match'
                  : 'No posts yet'
              }
              text={
                debouncedQuery || typeFilter !== 'all' || pinnedOnly
                  ? 'Try clearing your search or filters.'
                  : 'Start the conversation with an announcement.'
              }
              icon="message-square"
            />
          </Card>
        )}
      </div>
    </div>
  );
}

/* ===== Main Classrooms Page ===== */

export function ClassroomsPage() {
  const { cid } = useParams<{ cid: string }>();

  const [statusFilter, setStatusFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [page, setPage] = useState(1);
  const perPage = 18;

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const detailQ = useCohortDetailQuery(cid || '', Boolean(cid));
  const listQ = useCohortsListQuery(
    {
      page,
      per_page: perPage,
      q: debouncedQuery || undefined,
      status: statusFilter === 'all' ? undefined : statusFilter,
      sort: '-created_at',
    },
    !cid,
  );

  if (cid) {
    if (detailQ.isLoading) {
      return (
        <Card>
          <Loader label="Loading classroom…" />
        </Card>
      );
    }

    if (detailQ.isError) {
      return (
        <>
          <PageHeader
            title="Classroom"
            crumbs={[
              { label: 'Classrooms', to: '/admin/classrooms' },
              { label: 'Cohort' },
            ]}
          />
          <div className="callout bad">
            <Ic name="circle-alert" />
            <span>{(detailQ.error as Error)?.message || 'Unable to load cohort classroom.'}</span>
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

    const cohort = detailQ.data;
    if (!cohort) {
      return (
        <Card>
          <EmptyState
            title="Cohort not found"
            text="This cohort may have been deleted or does not exist."
            icon="message-square"
          />
        </Card>
      );
    }

    return (
      <>
        <PageHeader
          title={`${cohort.name} classroom`}
          sub="You can read and post in every classroom. Private messages are not visible to admin."
          crumbs={[
            { label: 'Classrooms', to: '/admin/classrooms' },
            { label: cohort.name },
          ]}
          actions={
            <Link className="btn btn-line btn-sm" to={`/admin/cohorts/${cohort.id}`}>
              <Ic name="layers" />
              Cohort details
            </Link>
          }
        />
        <AdminClassroomFeed cohort={cohort} />
      </>
    );
  }

  const cohorts = listQ.data?.data || [];
  const meta = listQ.data?.meta;
  const totalPages = Math.max(1, meta?.last_page ?? 1);
  const totalRows = meta?.total ?? cohorts.length;
  const currentPage = meta?.current_page ?? page;

  return (
    <>
      <PageHeader
        title="Classrooms"
        sub="Read announcements and discussions across every cohort, and post when needed."
      />

      <ChipsBar
        chips={[
          { id: 'all', label: 'All' },
          { id: 'running', label: 'Running' },
          { id: 'open', label: 'Open' },
          { id: 'completed', label: 'Completed' },
          { id: 'draft', label: 'Draft' },
        ]}
        active={statusFilter}
        onChange={(s) => {
          setStatusFilter(s);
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
          placeholder="Search cohort classrooms"
        />
        <span className="muted">
          {listQ.isLoading ? 'Loading…' : `${totalRows} classroom${totalRows === 1 ? '' : 's'}`}
        </span>
      </div>

      {listQ.isError && (
        <div className="callout bad" style={{ marginBottom: 16 }}>
          <Ic name="circle-alert" />
          <span>{(listQ.error as Error)?.message || 'Unable to load classrooms.'}</span>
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

      {listQ.isLoading ? (
        <Card>
          <Loader label="Loading classrooms…" />
        </Card>
      ) : cohorts.length ? (
        <>
          <div className="grid3">
            {cohorts.map((c) => {
              const progName = cohortProgrammeName(c);
              return (
                <Link key={c.id} className="cardlink" to={`/admin/classrooms/${c.id}`}>
                  <div className="cl-h">
                    <Ic name="message-square" />
                    <b>{c.name}</b>
                    <Pill status={cohortStatusDisplay(c.status)} />
                  </div>
                  {progName && (
                    <p className="muted small" style={{ marginBottom: 4 }}>
                      {progName}
                    </p>
                  )}
                  <p className="muted small">
                    {cohortEnrolledCount(c)} student{cohortEnrolledCount(c) === 1 ? '' : 's'} ·{' '}
                    {cohortFacilitatorSummary(c)}
                  </p>
                </Link>
              );
            })}
          </div>
          {totalPages > 1 && (
            <Pagination
              page={currentPage}
              totalPages={totalPages}
              totalRows={totalRows}
              perPage={meta?.per_page ?? perPage}
              onPageChange={setPage}
            />
          )}
        </>
      ) : (
        <Card>
          <EmptyState
            title="No classrooms found"
            text="Try adjusting your search or status filter."
            icon="message-square"
          />
        </Card>
      )}
    </>
  );
}
