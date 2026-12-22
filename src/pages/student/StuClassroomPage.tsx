import { useState } from 'react';
import { useToast } from '@/app/providers/ToastContext';
import { ApiError } from '@/core/api';
import type { StudentPostType } from '@/core/api/student.types';
import { useCreateStudentPostMutation, useStudentPostsQuery } from '@/hooks/queries';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { Pagination } from '@/shared/components/ui/DataTable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { Loader } from '@/shared/components/ui/Loader';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { CohortOnly } from './CohortOnly';
import { LoadError } from './LoadError';
import { StudentPostCard } from './StudentPostCard';

function Composer() {
  const { toast } = useToast();
  const createMut = useCreateStudentPostMutation();
  const [type, setType] = useState<StudentPostType>('question');
  const [body, setBody] = useState('');
  const [error, setError] = useState('');

  const handlePost = async () => {
    setError('');
    try {
      await createMut.mutateAsync({ type, body: body.trim() });
      setBody('');
      toast('Posted to your classroom');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.errors.body?.[0] || err.message
          : 'Unable to post right now. Please try again.',
      );
    }
  };

  return (
    <Card>
      <textarea
        className="inp"
        rows={3}
        placeholder="Ask a question or share something with your cohort"
        aria-label="New post"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        disabled={createMut.isPending}
      />
      {error && <span className="emsg">{error}</span>}
      <div style={{ display: 'flex', gap: 10, marginTop: 12, justifyContent: 'space-between' }}>
        <div style={{ width: 200 }}>
          <CustomDropdown
            value={type}
            options={[
              { v: 'question', l: 'Question' },
              { v: 'discussion', l: 'Discussion' },
            ]}
            onChange={(v) => setType(v as StudentPostType)}
          />
        </div>
        <button
          type="button"
          className="btn btn-brand btn-sm"
          disabled={createMut.isPending || !body.trim()}
          onClick={handlePost}
        >
          {createMut.isPending ? 'Posting…' : 'Post'}
        </button>
      </div>
    </Card>
  );
}

function Posts() {
  const [page, setPage] = useState(1);
  const postsQ = useStudentPostsQuery(page);

  if (postsQ.isLoading) return <Loader label="Loading your classroom…" />;
  if (!postsQ.data) return <LoadError onRetry={() => postsQ.refetch()} />;

  const { data: posts, meta } = postsQ.data;
  if (!posts.length) {
    return (
      <Card>
        <EmptyState
          title="No posts yet"
          text="Be the first to ask a question or start a discussion."
          icon="message-square"
        />
      </Card>
    );
  }
  return (
    <>
      {posts.map((p) => (
        <StudentPostCard key={p.id} post={p} />
      ))}
      {meta.last_page > 1 && (
        <Pagination
          page={meta.current_page}
          totalPages={meta.last_page}
          totalRows={meta.total}
          perPage={meta.per_page}
          onPageChange={setPage}
        />
      )}
    </>
  );
}

export function StuClassroomPage() {
  return (
    <CohortOnly>
      {(d) => (
        <>
          <PageHeader
            title="Classroom"
            sub={`${d.cohort.name} · your facilitator and the academy team can read this classroom.`}
          />
          <Composer />
          <Posts />
        </>
      )}
    </CohortOnly>
  );
}
