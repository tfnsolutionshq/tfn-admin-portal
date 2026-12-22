import { useState } from 'react';
import { useToast } from '@/app/providers/ToastContext';
import { ApiError } from '@/core/api';
import type { StudentPost } from '@/core/api/student.types';
import {
  useCreateStudentReplyMutation,
  useDeleteStudentPostMutation,
  useLikeStudentPostMutation,
  useStudentRepliesQuery,
} from '@/hooks/queries';
import { Ic } from '@/shared/components/Icon';
import { Av } from '@/shared/components/ui/Avatar';
import { Loader } from '@/shared/components/ui/Loader';
import { ago } from '@/shared/utils/format';
import { LoadError } from './LoadError';

const TYPE_LABELS: Record<string, string> = {
  announcement: 'Announcement',
  question: 'Question',
  discussion: 'Discussion',
};

function authorName(p: StudentPost): string {
  const name = p.author?.name || 'Former member';
  return p.is_mine ? `${name} (you)` : name;
}

function Byline({ post }: { post: StudentPost }) {
  return (
    <small>
      {post.author?.is_staff ? 'TFN Academy team · ' : ''}
      {ago(new Date(post.created_at))}
    </small>
  );
}

export function StudentPostCard({ post }: { post: StudentPost }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [reply, setReply] = useState('');
  const [confirming, setConfirming] = useState(false);
  const repliesQ = useStudentRepliesQuery(post.id, open);
  const likeMut = useLikeStudentPostMutation();
  const replyMut = useCreateStudentReplyMutation();
  const deleteMut = useDeleteStudentPostMutation();

  const showError = (err: unknown) =>
    toast(err instanceof ApiError ? err.message : 'Something went wrong', 'circle-alert');

  const handleReply = () => {
    const body = reply.trim();
    if (!body) return;
    replyMut.mutate(
      { postId: post.id, body },
      { onSuccess: () => setReply(''), onError: showError },
    );
  };

  return (
    <article className={`post ${post.pinned ? 'pinned' : ''}`}>
      <div className="post-h">
        <Av name={post.author?.name || '?'} size={40} />
        <div>
          <b>{authorName(post)}</b>
          <Byline post={post} />
        </div>
        <div className="post-tags">
          {post.pinned && <span className="pl info">Pinned</span>}
          {post.type && (
            <span className={`pl ${post.type === 'announcement' ? 'warn' : 'mute'}`}>
              {TYPE_LABELS[post.type] || post.type}
            </span>
          )}
        </div>
      </div>
      <p className="post-t" style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
        {post.body}
      </p>

      <div className="post-a">
        <button
          type="button"
          className="btn btn-line btn-sm"
          aria-pressed={post.liked_by_me}
          disabled={likeMut.isPending}
          onClick={() =>
            likeMut.mutate({ postId: post.id, liked: !post.liked_by_me }, { onError: showError })
          }
        >
          <Ic name="heart" />
          {post.liked_by_me ? 'Liked' : 'Like'} · {post.likes_count}
        </button>
        <button
          type="button"
          className="btn btn-line btn-sm"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <Ic name="message-square" />
          Replies · {post.replies_count}
        </button>
        {post.is_mine && (
          <button
            type="button"
            className="btn btn-line btn-sm"
            disabled={deleteMut.isPending}
            onClick={() =>
              confirming
                ? deleteMut.mutate(post.id, {
                    onSuccess: () => toast('Post deleted'),
                    onError: showError,
                  })
                : setConfirming(true)
            }
            onBlur={() => setConfirming(false)}
          >
            {confirming ? 'Click again to delete' : 'Delete'}
          </button>
        )}
      </div>

      {open && (
        <div style={{ marginTop: 14 }}>
          {repliesQ.isLoading ? (
            <Loader inline size="sm" label="Loading replies…" />
          ) : !repliesQ.data ? (
            <LoadError onRetry={() => repliesQ.refetch()} />
          ) : (
            repliesQ.data.map((r) => (
              <div key={r.id} className="reply" style={{ marginBottom: 12 }}>
                <Av name={r.author?.name || '?'} size={30} />
                <div>
                  <b>{authorName(r)}</b> <Byline post={r} />
                  <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{r.body}</p>
                </div>
              </div>
            ))
          )}
          <div className="reply-box">
            <input
              className="inp"
              placeholder="Write a reply"
              aria-label="Write a reply"
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !replyMut.isPending && handleReply()}
            />
            <button
              type="button"
              className="btn btn-brand btn-sm"
              disabled={replyMut.isPending || !reply.trim()}
              onClick={handleReply}
            >
              {replyMut.isPending ? 'Sending…' : 'Reply'}
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
