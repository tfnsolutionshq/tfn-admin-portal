import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useOverlay } from '@/app/providers/OverlayContext';
import { useToast } from '@/app/providers/ToastContext';
import { httpClient } from '@/core/api';
import type {
  AdminTalentProfile,
  CreateTalentPayload,
  TalentAvailability,
  UpdateTalentPayload,
} from '@/core/api/cms.types';
import { ApiError } from '@/core/api/types';
import {
  useCreateTalentMutation,
  useDeleteTalentMutation,
  useProgrammesListQuery,
  usePublishTalentMutation,
  useRecordTalentConsentMutation,
  useStudentsListQuery,
  useTalentDetailQuery,
  useTalentListQuery,
  useUnpublishTalentMutation,
  useUpdateTalentMutation,
  useUploadTalentMediaMutation,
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

const AVAILABILITY_OPTIONS: { v: TalentAvailability; l: string }[] = [
  { v: 'Open to full-time', l: 'Open to full-time' },
  { v: 'Open to contract', l: 'Open to contract' },
  { v: 'Available for projects', l: 'Available for projects' },
];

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

function talentPhotoUrl(t: AdminTalentProfile | Record<string, unknown> | null | undefined): string {
  if (!t || typeof t !== 'object') return '';
  const rec = t as Record<string, unknown>;
  const media =
    rec.media && typeof rec.media === 'object' ? (rec.media as Record<string, unknown>) : null;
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

function talentStatusKey(t: AdminTalentProfile): 'draft' | 'published' {
  return String(t.status || '').toLowerCase() === 'published' ? 'published' : 'draft';
}

function talentStatusLabel(t: AdminTalentProfile): string {
  return talentStatusKey(t) === 'published' ? 'Published' : 'Draft';
}

function talentHasConsent(t: AdminTalentProfile): boolean {
  if (typeof t.consent === 'boolean') return t.consent;
  if (typeof t.has_consent === 'boolean') return t.has_consent;
  if (typeof t.consent_given === 'boolean') return t.consent_given;
  return Boolean(t.consent_recorded_at);
}

function talentProgrammeName(t: AdminTalentProfile): string {
  return t.programme?.name || t.programme?.title || t.programme_name || '—';
}

function TalentAvatar({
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

/* ===== Record Written Consent Modal ===== */

function RecordConsentModal({ talent }: { talent: AdminTalentProfile }) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const consentMut = useRecordTalentConsentMutation();

  const [consent, setConsent] = useState<boolean>(true);
  const [note, setNote] = useState(talent.consent_note || '');
  const [fieldErr, setFieldErr] = useState('');
  const [formErr, setFormErr] = useState('');

  const handleSave = async () => {
    setFieldErr('');
    setFormErr('');
    if (consent && !note.trim()) {
      setFieldErr('Enter a note describing where the signed consent is filed.');
      return;
    }

    try {
      await consentMut.mutateAsync({
        id: talent.id,
        payload: {
          consent,
          note: note.trim() || undefined,
        },
      });
      closeOverlays();
      toast(
        consent
          ? `Written consent recorded for ${talent.name}.`
          : `Consent withdrawn for ${talent.name}.`,
      );
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.errors?.note?.[0]) setFieldErr(err.errors.note[0]);
        setFormErr(err.message);
      } else {
        setFormErr('Unable to update consent.');
      }
    }
  };

  return (
    <>
      <div className="callout" style={{ marginBottom: 12 }}>
        <Ic name="info" />
        <span>
          Written consent can only be recorded manually while no student account is linked.
          Publishing a talent profile requires consent.
        </span>
      </div>

      {formErr && (
        <div className="callout bad" style={{ marginBottom: 12 }}>
          <Ic name="circle-alert" />
          <span>{formErr}</span>
        </div>
      )}

      <label className="chk" style={{ marginBottom: 12 }}>
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => {
            setConsent(e.target.checked);
            setFieldErr('');
          }}
        />
        <span>
          <b>Written consent received from {talent.name}</b>
          <small>Student has agreed to be featured publicly on the TFN Academy website.</small>
        </span>
      </label>

      <div className="fld">
        <label>Consent note {consent ? '(required)' : '(optional)'}</label>
        <textarea
          className="inp"
          rows={3}
          placeholder="e.g. Signed form filed in the student folder"
          value={note}
          onChange={(e) => {
            setNote(e.target.value);
            setFieldErr('');
          }}
        />
        {fieldErr && <span className="emsg">{fieldErr}</span>}
      </div>

      <div className="mf">
        <button
          type="button"
          className="btn btn-line"
          disabled={consentMut.isPending}
          onClick={closeOverlays}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-brand"
          disabled={consentMut.isPending}
          onClick={handleSave}
        >
          {consentMut.isPending ? 'Saving…' : 'Save consent'}
        </button>
      </div>
    </>
  );
}

/* ===== Delete Talent Modal ===== */

function DeleteTalentModal({
  talent,
  onDeleted,
}: {
  talent: { id: string; name: string };
  onDeleted?: () => void;
}) {
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const deleteMut = useDeleteTalentMutation();
  const [err, setErr] = useState('');

  const handleDelete = async () => {
    setErr('');
    try {
      await deleteMut.mutateAsync(talent.id);
      closeOverlays();
      toast(`Deleted talent profile for ${talent.name}.`);
      onDeleted?.();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Unable to delete talent profile.');
    }
  };

  return (
    <>
      <p style={{ marginBottom: 12 }}>
        Are you sure you want to permanently delete the talent profile for <b>{talent.name}</b>?
        This cannot be undone.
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
          {deleteMut.isPending ? 'Deleting…' : 'Delete profile'}
        </button>
      </div>
    </>
  );
}

/* ===== Talent Profiles List Tab ===== */

const TALENT_SORT_OPTIONS = [
  { v: 'sort_order', l: 'Display order' },
  { v: 'name', l: 'Name (A–Z)' },
  { v: '-updated_at', l: 'Recently updated' },
  { v: '-created_at', l: 'Newest created' },
];

export function CmsTalentTab() {
  const navigate = useNavigate();
  const { openModal } = useOverlay();
  const { toast } = useToast();

  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [progFilter, setProgFilter] = useState('');
  const [availFilter, setAvailFilter] = useState('');
  const [consentFilter, setConsentFilter] = useState<'' | 'true' | 'false'>('');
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
  const talentQ = useTalentListQuery({
    page,
    per_page: perPage,
    q: debouncedQuery || undefined,
    status: statusFilter === 'all' ? undefined : statusFilter,
    programme_id: progFilter || undefined,
    availability: availFilter || undefined,
    consent: consentFilter === '' ? undefined : consentFilter === 'true',
    sort,
  });

  const publishMut = usePublishTalentMutation();
  const unpublishMut = useUnpublishTalentMutation();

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

  const rows = talentQ.data?.data || [];
  const meta = talentQ.data?.meta;
  const totalPages = Math.max(1, meta?.last_page ?? 1);
  const totalRows = meta?.total ?? rows.length;
  const currentPage = meta?.current_page ?? page;

  const handleTogglePublish = async (t: AdminTalentProfile) => {
    const published = talentStatusKey(t) === 'published';
    if (!published && !talentHasConsent(t)) {
      toast('Cannot publish: student consent has not been recorded yet.', 'triangle-alert');
      return;
    }
    setBusyId(t.id);
    try {
      if (published) {
        await unpublishMut.mutateAsync(t.id);
        toast(`Moved ${t.name} back to draft.`);
      } else {
        await publishMut.mutateAsync(t.id);
        toast(`Published ${t.name} to the website.`);
      }
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Unable to update talent profile status.',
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
          placeholder="Search talent name, role, skills"
        />
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <div style={{ minWidth: 160 }}>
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
          <div style={{ minWidth: 165 }}>
            <CustomDropdown
              value={availFilter}
              options={[{ v: '', l: 'All availability' }, ...AVAILABILITY_OPTIONS]}
              onChange={(v) => {
                setAvailFilter(v);
                setPage(1);
              }}
              placeholder="All availability"
            />
          </div>
          <div style={{ minWidth: 145 }}>
            <CustomDropdown
              value={consentFilter}
              options={[
                { v: '', l: 'All consent' },
                { v: 'true', l: 'Consent given' },
                { v: 'false', l: 'Consent missing' },
              ]}
              onChange={(v) => {
                setConsentFilter(v as '' | 'true' | 'false');
                setPage(1);
              }}
            />
          </div>
          <div style={{ minWidth: 155 }}>
            <CustomDropdown
              value={sort}
              options={TALENT_SORT_OPTIONS}
              onChange={(v) => {
                setSort(v);
                setPage(1);
              }}
            />
          </div>
          <button
            type="button"
            className="btn btn-brand btn-sm"
            onClick={() => navigate('/admin/cms/new/talent')}
          >
            <Ic name="plus" />
            New talent profile
          </button>
        </div>
      </div>

      <Card>
        {talentQ.isLoading ? (
          <Loader label="Loading talent profiles…" />
        ) : talentQ.isError ? (
          <div className="callout bad">
            <Ic name="circle-alert" />
            <span>{(talentQ.error as Error)?.message || 'Unable to load talent profiles.'}</span>
            <button
              type="button"
              className="btn btn-line btn-sm"
              style={{ marginLeft: 'auto' }}
              onClick={() => talentQ.refetch()}
            >
              Retry
            </button>
          </div>
        ) : rows.length === 0 ? (
          <div className="empty">
            <Ic name="award" />
            <p>No talent profiles match the current filters.</p>
          </div>
        ) : (
          <>
            <DataTable
              rows={rows}
              rowKey={(t) => t.id}
              onRowClick={(t) => navigate(`/admin/cms/edit/talent/${t.id}`)}
              cols={[
                {
                  header: 'Talent',
                  className: 'col-title',
                  render: (t) => (
                    <div className="pc">
                      <TalentAvatar url={talentPhotoUrl(t)} name={t.name} size={36} />
                      <span>
                        <b>{t.name}</b>
                        {t.role_title && <small className="sub">{t.role_title}</small>}
                      </span>
                    </div>
                  ),
                },
                {
                  header: 'Programme',
                  className: 'nowrap',
                  render: (t) => talentProgrammeName(t),
                },
                {
                  header: 'Availability',
                  className: 'nowrap',
                  render: (t) => t.availability || '—',
                },
                {
                  header: 'Consent',
                  className: 'nowrap',
                  render: (t) =>
                    talentHasConsent(t) ? (
                      <span className="pl ok">Given</span>
                    ) : (
                      <span className="pl bad">Missing</span>
                    ),
                },
                {
                  header: 'Status',
                  className: 'nowrap',
                  render: (t) => <Pill status={talentStatusLabel(t)} />,
                },
                {
                  header: '',
                  className: 'ra',
                  render: (t) => {
                    const published = talentStatusKey(t) === 'published';
                    const busy = busyId === t.id;
                    return (
                      <div
                        className="row"
                        style={{ justifyContent: 'flex-end' }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        {!t.user_id && (
                          <button
                            type="button"
                            className="btn btn-line btn-sm"
                            onClick={() =>
                              openModal('Written consent', () => (
                                <RecordConsentModal talent={t} />
                              ))
                            }
                          >
                            Consent
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-line btn-sm"
                          onClick={() => navigate(`/admin/cms/edit/talent/${t.id}`)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${published ? 'btn-line' : 'btn-brand'}`}
                          disabled={busy}
                          onClick={() => handleTogglePublish(t)}
                        >
                          {busy ? '…' : published ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-line btn-sm"
                          title="Delete profile"
                          onClick={() =>
                            openModal('Delete talent profile', () => (
                              <DeleteTalentModal talent={t} />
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

/* ===== Talent Profile Editor Page (Create & Edit) ===== */

export function CmsTalentEditor({ itemId }: { itemId?: string }) {
  const navigate = useNavigate();
  const { openModal } = useOverlay();
  const { toast } = useToast();

  const isNew = !itemId || itemId === 'new';
  const detailQ = useTalentDetailQuery(isNew ? null : itemId, !isNew);
  const programmesQ = useProgrammesListQuery({ per_page: 100 });
  const studentsQ = useStudentsListQuery({ per_page: 100 });

  const createMut = useCreateTalentMutation();
  const updateMut = useUpdateTalentMutation();
  const uploadMut = useUploadTalentMediaMutation();
  const publishMut = usePublishTalentMutation();
  const unpublishMut = useUnpublishTalentMutation();

  const [name, setName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [programmeId, setProgrammeId] = useState('');
  const [availability, setAvailability] = useState<string>('Open to full-time');
  const [userId, setUserId] = useState('');
  const [sortOrder, setSortOrder] = useState('1');
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState('');
  const [bio, setBio] = useState('');
  const [signatureProject, setSignatureProject] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoAlt, setPhotoAlt] = useState('');
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingPreviewUrl, setPendingPreviewUrl] = useState('');
  const [hydratedId, setHydratedId] = useState<string | null>(null);
  const [fieldErrs, setFieldErrs] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState('');

  const programmes = programmesQ.data?.data || [];
  const students = studentsQ.data?.data || [];

  useEffect(() => {
    const t = detailQ.data;
    if (!t || isNew || hydratedId === t.id) return;
    setName(t.name || '');
    setRoleTitle(t.role_title || '');
    setProgrammeId(t.programme_id || t.programme?.id || '');
    setAvailability(t.availability || 'Open to full-time');
    setUserId(t.user_id || t.user?.id || '');
    setSortOrder(t.sort_order !== null && t.sort_order !== undefined ? String(t.sort_order) : '1');
    setSkills(Array.isArray(t.skills) ? t.skills.filter(Boolean) : []);
    setBio(t.bio || '');
    setSignatureProject(t.signature_project || '');
    setPhotoUrl(talentPhotoUrl(t));
    setPhotoAlt(t.media?.alt_text || '');
    setHydratedId(t.id);
  }, [detailQ.data, isNew, hydratedId]);

  useEffect(() => {
    return () => {
      if (pendingPreviewUrl) URL.revokeObjectURL(pendingPreviewUrl);
    };
  }, [pendingPreviewUrl]);

  const addSkillsFromInput = (raw: string) => {
    const parts = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!parts.length) return;
    setSkills((prev) => {
      const next = [...prev];
      for (const p of parts) {
        if (!next.some((x) => x.toLowerCase() === p.toLowerCase())) next.push(p);
      }
      return next;
    });
    setSkillInput('');
  };

  const previewPhotoUrl = pendingPreviewUrl || photoUrl;
  const isSaving =
    createMut.isPending ||
    updateMut.isPending ||
    uploadMut.isPending ||
    publishMut.isPending;

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = 'Enter the graduate’s name.';
    if (!roleTitle.trim()) next.role_title = 'Enter a role title (e.g. Junior Frontend Developer).';
    if (!bio.trim()) next.bio = 'Enter a short bio.';
    setFieldErrs(next);
    return Object.keys(next).length === 0;
  };

  const saveProfile = async (andPublish = false): Promise<AdminTalentProfile | null> => {
    setFormErr('');
    if (!validate()) return null;

    const finalSkills = [...skills];
    if (skillInput.trim()) {
      for (const p of skillInput.split(',').map((s) => s.trim()).filter(Boolean)) {
        if (!finalSkills.some((x) => x.toLowerCase() === p.toLowerCase())) finalSkills.push(p);
      }
      setSkills(finalSkills);
      setSkillInput('');
    }

    const orderNum = sortOrder.trim() ? Number(sortOrder) : undefined;

    try {
      let saved: AdminTalentProfile;
      if (isNew) {
        const payload: CreateTalentPayload = {
          name: name.trim(),
          programme_id: programmeId || null,
          role_title: roleTitle.trim(),
          skills: finalSkills,
          availability,
          bio: bio.trim(),
          signature_project: signatureProject.trim() || null,
          sort_order: orderNum,
          user_id: userId || null,
        };
        saved = await createMut.mutateAsync(payload);
      } else {
        const payload: UpdateTalentPayload = {
          name: name.trim(),
          programme_id: programmeId || null,
          role_title: roleTitle.trim(),
          skills: finalSkills,
          availability,
          bio: bio.trim(),
          signature_project: signatureProject.trim() || null,
          sort_order: orderNum,
          user_id: userId || null,
        };
        saved = await updateMut.mutateAsync({ id: itemId!, payload });
      }

      if (pendingFile && saved.id) {
        try {
          const uploaded = await uploadMut.mutateAsync({
            id: saved.id,
            file: pendingFile,
            altText: photoAlt.trim() || name.trim(),
          });
          const nextUrl = talentPhotoUrl(uploaded);
          if (nextUrl) setPhotoUrl(nextUrl);
          setPendingFile(null);
          if (pendingPreviewUrl) {
            URL.revokeObjectURL(pendingPreviewUrl);
            setPendingPreviewUrl('');
          }
        } catch (upErr) {
          toast(
            upErr instanceof ApiError
              ? `Profile saved, but photo upload failed: ${upErr.message}`
              : 'Profile saved, but photo upload failed.',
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
        setFormErr('Unable to save talent profile.');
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
          altText: photoAlt.trim() || name.trim(),
        });
        const nextUrl = talentPhotoUrl(uploaded);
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
    return <Loader label="Loading talent profile…" />;
  }

  if (!isNew && detailQ.isError) {
    return (
      <Card>
        <div className="callout bad">
          <Ic name="circle-alert" />
          <span>{(detailQ.error as Error)?.message || 'Unable to load talent profile.'}</span>
          <div className="row" style={{ marginLeft: 'auto', gap: 8 }}>
            <Link className="btn btn-line btn-sm" to="/admin/cms?tab=talent">
              Back to talent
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

  const existing = detailQ.data;
  const isPublished = existing ? talentStatusKey(existing) === 'published' : false;
  const hasConsent = existing ? talentHasConsent(existing) : false;

  return (
    <>
      <div className="phd">
        <div>
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/admin/cms?tab=talent">Website CMS</Link>
            <Ic name="chevron-right" />
            <span>Talent showcase</span>
          </nav>
          <h1>{isNew ? 'New talent profile' : name || 'Edit talent profile'}</h1>
          <p>
            {isNew
              ? 'Create a graduate profile for the public Talent Showcase. Consent is required before publishing.'
              : `Status: ${isPublished ? 'Published' : 'Draft'} · Consent: ${
                  hasConsent ? 'Given' : 'Missing'
                }`}
          </p>
        </div>
        <div className="pha" style={{ gap: 8 }}>
          <Link className="btn btn-line btn-sm" to="/admin/cms?tab=talent">
            Back to talent
          </Link>
          {!isNew && existing && !existing.user_id && (
            <button
              type="button"
              className="btn btn-line btn-sm"
              onClick={() =>
                openModal('Written consent', () => <RecordConsentModal talent={existing} />)
              }
            >
              <Ic name="shield-check" />
              {hasConsent ? 'Update consent' : 'Record consent'}
            </button>
          )}
          {!isNew && existing && isPublished && (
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
                    err instanceof ApiError ? err.message : 'Unable to unpublish profile.',
                    'circle-alert',
                  );
                }
              }}
            >
              Unpublish
            </button>
          )}
          {!isNew && existing && (
            <button
              type="button"
              className="btn btn-line btn-sm"
              onClick={() =>
                openModal('Delete talent profile', () => (
                  <DeleteTalentModal
                    talent={{ id: existing.id, name: existing.name }}
                    onDeleted={() => navigate('/admin/cms?tab=talent')}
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
            title="Profile details"
            right={
              <div className="row" style={{ gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-line btn-sm"
                  disabled={isSaving}
                  onClick={async () => {
                    const saved = await saveProfile(false);
                    if (saved) {
                      toast(isNew ? 'Talent profile created as draft.' : 'Changes saved.');
                      if (isNew) navigate(`/admin/cms/edit/talent/${saved.id}`, { replace: true });
                    }
                  }}
                >
                  {isSaving ? 'Saving…' : isNew ? 'Save as draft' : 'Save changes'}
                </button>
                {!isNew && (
                  <button
                    type="button"
                    className="btn btn-brand btn-sm"
                    disabled={isSaving || !hasConsent}
                    title={
                      !hasConsent ? 'Record student consent before publishing' : undefined
                    }
                    onClick={async () => {
                      const saved = await saveProfile(true);
                      if (saved) {
                        toast('Published to the website.');
                        navigate('/admin/cms?tab=talent');
                      }
                    }}
                  >
                    Save &amp; publish
                  </button>
                )}
              </div>
            }
          >
            {!isNew && existing && !hasConsent && (
              <div className="callout warn" style={{ marginBottom: 14 }}>
                <Ic name="triangle-alert" />
                <span>
                  {existing.user_id
                    ? 'This profile is linked to a student account and is waiting for the student to grant consent.'
                    : 'Written consent has not been recorded yet. Record consent before publishing.'}
                </span>
                {!existing.user_id && (
                  <button
                    type="button"
                    className="btn btn-line btn-sm"
                    style={{ marginLeft: 'auto' }}
                    onClick={() =>
                      openModal('Written consent', () => <RecordConsentModal talent={existing} />)
                    }
                  >
                    Record consent
                  </button>
                )}
              </div>
            )}

            {formErr && (
              <div className="callout bad" style={{ marginBottom: 14 }}>
                <Ic name="circle-alert" />
                <span>{formErr}</span>
              </div>
            )}

            <div className="fgrid">
              <div className="fld">
                <label>Full name</label>
                <input
                  className="inp"
                  placeholder="e.g. Emeka Obi"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setFieldErrs((prev) => ({ ...prev, name: '' }));
                  }}
                />
                {fieldErrs.name && <span className="emsg">{fieldErrs.name}</span>}
              </div>

              <div className="fld">
                <label>Role title</label>
                <input
                  className="inp"
                  placeholder="e.g. Junior Frontend Developer"
                  value={roleTitle}
                  onChange={(e) => {
                    setRoleTitle(e.target.value);
                    setFieldErrs((prev) => ({ ...prev, role_title: '' }));
                  }}
                />
                {fieldErrs.role_title && <span className="emsg">{fieldErrs.role_title}</span>}
              </div>

              <div className="fld">
                <label>Programme</label>
                <CustomDropdown
                  value={programmeId}
                  options={[
                    { v: '', l: 'None / select programme' },
                    ...programmes.map((pr) => ({
                      v: pr.id,
                      l: pr.name || pr.short_name || pr.slug || 'Programme',
                    })),
                  ]}
                  onChange={setProgrammeId}
                  placeholder="Select programme"
                />
                {fieldErrs.programme_id && <span className="emsg">{fieldErrs.programme_id}</span>}
              </div>

              <div className="fld">
                <label>Availability</label>
                <CustomDropdown
                  value={availability}
                  options={AVAILABILITY_OPTIONS}
                  onChange={setAvailability}
                />
                {fieldErrs.availability && <span className="emsg">{fieldErrs.availability}</span>}
              </div>

              <div className="fld">
                <label>Link student account (optional)</label>
                <CustomDropdown
                  value={userId}
                  options={[
                    { v: '', l: 'No linked account (manual written consent)' },
                    ...students.map((st) => ({
                      v: st.id,
                      l: `${st.name} (${st.email})`,
                    })),
                  ]}
                  onChange={(v) => {
                    setUserId(v);
                    if (v && !name.trim()) {
                      const stu = students.find((s) => s.id === v);
                      if (stu?.name) setName(stu.name);
                    }
                  }}
                  placeholder="No linked account"
                />
                {fieldErrs.user_id && <span className="emsg">{fieldErrs.user_id}</span>}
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
                <label>Skills</label>
                <div className="row" style={{ gap: 8 }}>
                  <input
                    className="inp"
                    placeholder="Type a skill (or comma-separated list) and press Enter"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addSkillsFromInput(skillInput);
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-line btn-sm"
                    onClick={() => addSkillsFromInput(skillInput)}
                  >
                    <Ic name="plus" />
                    Add
                  </button>
                </div>
                {skills.length > 0 && (
                  <div className="tagl" style={{ marginTop: 8 }}>
                    {skills.map((sk, idx) => (
                      <span
                        key={`${sk}-${idx}`}
                        className="tg"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                      >
                        {sk}
                        <button
                          type="button"
                          aria-label={`Remove ${sk}`}
                          onClick={() => setSkills((prev) => prev.filter((_, i) => i !== idx))}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'inherit',
                            cursor: 'pointer',
                            padding: 0,
                            lineHeight: 1,
                            fontSize: 13,
                          }}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                {fieldErrs.skills && <span className="emsg">{fieldErrs.skills}</span>}
              </div>

              <div className="fld" style={{ gridColumn: '1 / -1' }}>
                <label>Short bio</label>
                <textarea
                  className="inp"
                  rows={3}
                  placeholder="e.g. Builds accessible web interfaces."
                  value={bio}
                  onChange={(e) => {
                    setBio(e.target.value);
                    setFieldErrs((prev) => ({ ...prev, bio: '' }));
                  }}
                />
                {fieldErrs.bio && <span className="emsg">{fieldErrs.bio}</span>}
              </div>

              <div className="fld" style={{ gridColumn: '1 / -1' }}>
                <label>Signature project (optional)</label>
                <textarea
                  className="inp"
                  rows={2}
                  placeholder="e.g. A booking website for a local business."
                  value={signatureProject}
                  onChange={(e) => setSignatureProject(e.target.value)}
                />
                {fieldErrs.signature_project && (
                  <span className="emsg">{fieldErrs.signature_project}</span>
                )}
              </div>

              <div className="fld" style={{ gridColumn: '1 / -1' }}>
                <label>Photo alt text (optional)</label>
                <input
                  className="inp"
                  placeholder="e.g. Headshot of Emeka Obi"
                  value={photoAlt}
                  onChange={(e) => setPhotoAlt(e.target.value)}
                />
              </div>
            </div>

            <div className="fld" style={{ marginTop: 14 }}>
              <label>Profile photo (JPEG, PNG or WebP)</label>
              <div className="logo-row" style={{ flexWrap: 'wrap', gap: 12 }}>
                <TalentAvatar
                  url={previewPhotoUrl}
                  name={name || '?'}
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
              <div className="row" style={{ gap: 12, marginBottom: 10 }}>
                <TalentAvatar
                  url={previewPhotoUrl}
                  name={name || '?'}
                  size={56}
                  className="cms-thumb lg"
                />
                <div>
                  <h3 style={{ margin: 0 }}>{name || 'Graduate name'}</h3>
                  <p className="muted small" style={{ margin: '2px 0 4px' }}>
                    {roleTitle || 'Role title'}
                  </p>
                  <span className="pl ok">{availability}</span>
                </div>
              </div>

              <p style={{ fontSize: 13.5, marginBottom: 10 }}>
                {bio || 'Short bio will appear here.'}
              </p>

              {skills.length > 0 && (
                <div className="tagl" style={{ marginBottom: 10 }}>
                  {skills.map((sk, i) => (
                    <span key={i} className="tg">
                      {sk}
                    </span>
                  ))}
                </div>
              )}

              {signatureProject.trim() && (
                <div
                  style={{
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: '1px solid var(--line)',
                    fontSize: 12.5,
                  }}
                >
                  <small className="muted" style={{ display: 'block', marginBottom: 2 }}>
                    Signature project
                  </small>
                  {signatureProject}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
