import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useOverlay } from '@/app/providers/OverlayContext';
import { useToast } from '@/app/providers/ToastContext';
import type { AdminFaq, CreateFaqPayload, UpdateFaqPayload } from '@/core/api/cms.types';
import { ApiError } from '@/core/api/types';
import {
  useCreateFaqMutation,
  useDeleteFaqMutation,
  useFaqDetailQuery,
  useFaqsListQuery,
  usePublishFaqMutation,
  useUnpublishFaqMutation,
  useUpdateFaqMutation,
} from '@/hooks/queries';
import { Ic } from '@/shared/components/Icon';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { DataTable, Pagination, SearchBox } from '@/shared/components/ui/DataTable';
import { Loader } from '@/shared/components/ui/Loader';
import { Card } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ChipsBar } from '@/shared/components/ui/TabsBar';

function faqStatusKey(f: AdminFaq): 'draft' | 'published' {
  return String(f.status || '').toLowerCase() === 'published' ? 'published' : 'draft';
}

function faqStatusLabel(f: AdminFaq): string {
  return faqStatusKey(f) === 'published' ? 'Published' : 'Draft';
}

/* ===== Delete FAQ Modal ===== */

function DeleteFaqModal({
  faq,
  onDeleted,
}: {
  faq: { id: string; question: string };
  onDeleted?: () => void;
}) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const deleteMut = useDeleteFaqMutation();
  const [err, setErr] = useState('');

  const handleDelete = async () => {
    setErr('');
    try {
      await deleteMut.mutateAsync(faq.id);
      closeOverlays();
      toast('FAQ deleted.');
      onDeleted?.();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Unable to delete FAQ.');
    }
  };

  return (
    <>
      <p style={{ marginBottom: 12 }}>
        Are you sure you want to permanently delete <b>{faq.question}</b>? This cannot be undone.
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
          {deleteMut.isPending ? 'Deleting…' : 'Delete FAQ'}
        </button>
      </div>
    </>
  );
}

/* ===== FAQs List Tab ===== */

const FAQ_SORT_OPTIONS = [
  { v: 'sort_order', l: 'Display order' },
  { v: 'question', l: 'Question (A–Z)' },
  { v: '-updated_at', l: 'Recently updated' },
  { v: '-created_at', l: 'Newest created' },
];

export function CmsFaqsTab() {
  const navigate = useNavigate();
  const { openModal } = useOverlay();
  const { toast } = useToast();

  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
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

  const faqsQ = useFaqsListQuery({
    page,
    per_page: perPage,
    q: debouncedQuery || undefined,
    status: statusFilter === 'all' ? undefined : statusFilter,
    sort,
  });

  const publishMut = usePublishFaqMutation();
  const unpublishMut = useUnpublishFaqMutation();

  const rows = faqsQ.data?.data || [];
  const meta = faqsQ.data?.meta;
  const totalPages = Math.max(1, meta?.last_page ?? 1);
  const totalRows = meta?.total ?? rows.length;
  const currentPage = meta?.current_page ?? page;

  const handleTogglePublish = async (f: AdminFaq) => {
    const published = faqStatusKey(f) === 'published';
    setBusyId(f.id);
    try {
      if (published) {
        await unpublishMut.mutateAsync(f.id);
        toast('FAQ moved back to draft.');
      } else {
        await publishMut.mutateAsync(f.id);
        toast('FAQ published to the website.');
      }
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to update FAQ status.',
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
          placeholder="Search questions or answers"
        />
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <div style={{ minWidth: 165 }}>
            <CustomDropdown
              value={sort}
              options={FAQ_SORT_OPTIONS}
              onChange={(v) => {
                setSort(v);
                setPage(1);
              }}
            />
          </div>
          <button
            type="button"
            className="btn btn-brand btn-sm"
            onClick={() => navigate('/admin/cms/new/faqs')}
          >
            <Ic name="plus" />
            New FAQ
          </button>
        </div>
      </div>

      <Card>
        {faqsQ.isLoading ? (
          <Loader label="Loading FAQs…" />
        ) : faqsQ.isError ? (
          <div className="callout bad">
            <Ic name="circle-alert" />
            <span>{(faqsQ.error as Error)?.message || 'Unable to load FAQs.'}</span>
            <button
              type="button"
              className="btn btn-line btn-sm"
              style={{ marginLeft: 'auto' }}
              onClick={() => faqsQ.refetch()}
            >
              Retry
            </button>
          </div>
        ) : rows.length === 0 ? (
          <div className="empty">
            <Ic name="help-circle" />
            <p>No FAQs match the current filters.</p>
          </div>
        ) : (
          <>
            <DataTable
              rows={rows}
              rowKey={(f) => f.id}
              onRowClick={(f) => navigate(`/admin/cms/edit/faqs/${f.id}`)}
              cols={[
                {
                  header: 'Question',
                  className: 'col-title',
                  render: (f) => (
                    <div className="pc">
                      <span className="rt">
                        <Ic name="help-circle" />
                      </span>
                      <span>
                        <b>{f.question}</b>
                        {f.answer && (
                          <small className="sub">
                            {f.answer.slice(0, 85)}
                            {f.answer.length > 85 ? '…' : ''}
                          </small>
                        )}
                      </span>
                    </div>
                  ),
                },
                {
                  header: 'Order',
                  className: 'c nowrap',
                  render: (f) => f.sort_order ?? 0,
                },
                {
                  header: 'Status',
                  className: 'nowrap',
                  render: (f) => <Pill status={faqStatusLabel(f)} />,
                },
                {
                  header: '',
                  className: 'ra',
                  render: (f) => {
                    const published = faqStatusKey(f) === 'published';
                    const busy = busyId === f.id;
                    return (
                      <div
                        className="row"
                        style={{ justifyContent: 'flex-end' }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          className="btn btn-line btn-sm"
                          onClick={() => navigate(`/admin/cms/edit/faqs/${f.id}`)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${published ? 'btn-line' : 'btn-brand'}`}
                          disabled={busy}
                          onClick={() => handleTogglePublish(f)}
                        >
                          {busy ? '…' : published ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-line btn-sm"
                          title="Delete FAQ"
                          onClick={() =>
                            openModal('Delete FAQ', () => <DeleteFaqModal faq={f} />)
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

/* ===== FAQ Editor Page (Create & Edit) ===== */

export function CmsFaqEditor({ itemId }: { itemId?: string }) {
  const navigate = useNavigate();
  const { openModal } = useOverlay();
  const { toast } = useToast();

  const isNew = !itemId || itemId === 'new';
  const detailQ = useFaqDetailQuery(isNew ? null : itemId, !isNew);

  const createMut = useCreateFaqMutation();
  const updateMut = useUpdateFaqMutation();
  const publishMut = usePublishFaqMutation();
  const unpublishMut = useUnpublishFaqMutation();

  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [sortOrder, setSortOrder] = useState('1');
  const [hydratedId, setHydratedId] = useState<string | null>(null);
  const [fieldErrs, setFieldErrs] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState('');

  useEffect(() => {
    const f = detailQ.data;
    if (!f || isNew || hydratedId === f.id) return;
    setQuestion(f.question || '');
    setAnswer(f.answer || '');
    setSortOrder(f.sort_order !== null && f.sort_order !== undefined ? String(f.sort_order) : '1');
    setHydratedId(f.id);
  }, [detailQ.data, isNew, hydratedId]);

  const isSaving = createMut.isPending || updateMut.isPending || publishMut.isPending;

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!question.trim()) next.question = 'Enter the question.';
    if (!answer.trim()) next.answer = 'Enter the answer.';
    setFieldErrs(next);
    return Object.keys(next).length === 0;
  };

  const saveFaq = async (andPublish = false): Promise<AdminFaq | null> => {
    setFormErr('');
    if (!validate()) return null;

    const orderNum = sortOrder.trim() ? Number(sortOrder) : undefined;

    try {
      let saved: AdminFaq;
      if (isNew) {
        const payload: CreateFaqPayload = {
          question: question.trim(),
          answer: answer.trim(),
          sort_order: orderNum,
        };
        saved = await createMut.mutateAsync(payload);
      } else {
        const payload: UpdateFaqPayload = {
          question: question.trim(),
          answer: answer.trim(),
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
        setFormErr('Unable to save FAQ.');
      }
      return null;
    }
  };

  if (!isNew && detailQ.isLoading) {
    return <Loader label="Loading FAQ…" />;
  }

  if (!isNew && detailQ.isError) {
    return (
      <Card>
        <div className="callout bad">
          <Ic name="circle-alert" />
          <span>{(detailQ.error as Error)?.message || 'Unable to load FAQ.'}</span>
          <div className="row" style={{ marginLeft: 'auto', gap: 8 }}>
            <Link className="btn btn-line btn-sm" to="/admin/cms?tab=faqs">
              Back to FAQs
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

  const isPublished = detailQ.data ? faqStatusKey(detailQ.data) === 'published' : false;

  return (
    <>
      <div className="phd">
        <div>
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/admin/cms?tab=faqs">Website CMS</Link>
            <Ic name="chevron-right" />
            <span>FAQs</span>
          </nav>
          <h1>{isNew ? 'New FAQ' : question || 'Edit FAQ'}</h1>
          <p>
            {isNew
              ? 'Add a frequently asked question for prospective students.'
              : `Status: ${isPublished ? 'Published' : 'Draft'}`}
          </p>
        </div>
        <div className="pha" style={{ gap: 8 }}>
          <Link className="btn btn-line btn-sm" to="/admin/cms?tab=faqs">
            Back to FAQs
          </Link>
          {!isNew && detailQ.data && isPublished && (
            <button
              type="button"
              className="btn btn-line btn-sm"
              disabled={unpublishMut.isPending}
              onClick={async () => {
                try {
                  await unpublishMut.mutateAsync(itemId!);
                  toast('FAQ moved back to draft.');
                } catch (err) {
                  toast(
                    err instanceof ApiError ? err.message : 'Unable to unpublish FAQ.',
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
                openModal('Delete FAQ', () => (
                  <DeleteFaqModal
                    faq={{ id: detailQ.data!.id, question: detailQ.data!.question }}
                    onDeleted={() => navigate('/admin/cms?tab=faqs')}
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
            title="FAQ details"
            right={
              <div className="row" style={{ gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-line btn-sm"
                  disabled={isSaving}
                  onClick={async () => {
                    const saved = await saveFaq(false);
                    if (saved) {
                      toast(isNew ? 'FAQ saved as draft.' : 'Changes saved.');
                      navigate('/admin/cms?tab=faqs');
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
                    const saved = await saveFaq(true);
                    if (saved) {
                      toast('FAQ published to the website.');
                      navigate('/admin/cms?tab=faqs');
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
                <label>Question</label>
                <input
                  className="inp"
                  placeholder="e.g. Do I need prior experience to join?"
                  value={question}
                  onChange={(e) => {
                    setQuestion(e.target.value);
                    setFieldErrs((prev) => ({ ...prev, question: '' }));
                  }}
                />
                {fieldErrs.question && <span className="emsg">{fieldErrs.question}</span>}
              </div>

              <div className="fld" style={{ gridColumn: '1 / -1' }}>
                <label>Answer</label>
                <textarea
                  className="inp"
                  rows={6}
                  placeholder="Write a clear, helpful answer..."
                  value={answer}
                  onChange={(e) => {
                    setAnswer(e.target.value);
                    setFieldErrs((prev) => ({ ...prev, answer: '' }));
                  }}
                />
                {fieldErrs.answer && <span className="emsg">{fieldErrs.answer}</span>}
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
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: 10,
                  marginBottom: 8,
                }}
              >
                <h3 style={{ margin: 0, fontSize: 16 }}>
                  {question || 'Frequently asked question'}
                </h3>
                <Ic name="chevron-down" />
              </div>
              <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, whiteSpace: 'pre-line' }}>
                {answer || 'Your answer will appear here when expanded on the website.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
