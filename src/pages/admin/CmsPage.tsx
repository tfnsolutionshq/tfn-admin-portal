import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import { Ic } from '@/shared/components/Icon';
import { Av } from '@/shared/components/ui/Avatar';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { DataTable, Pagination, SearchBox, type TableCol } from '@/shared/components/ui/DataTable';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ChipsBar } from '@/shared/components/ui/TabsBar';
import type { CmsItem } from '@/data/types';
import { uid } from '@/shared/utils/format';

export function CmsEditorPage() {
  const { colKey, itemId } = useParams<{ colKey: string; itemId?: string }>();
  const { db, updateDb, logAct } = usePlatformData();
  const { toast } = useToast();
  const navigate = useNavigate();

  const col = colKey ? db.cms[colKey] : undefined;
  const isNew = !itemId || itemId === 'new';
  const existing = !isNew && col ? col.items.find((x) => x.id === itemId) : undefined;

  const [title, setTitle] = useState(existing?.title || '');
  const [cat, setCat] = useState(existing?.cat || '');
  const [excerpt, setExcerpt] = useState(existing?.excerpt || '');
  const [photo, setPhoto] = useState<string | null>(existing?.photo || null);
  const [videoFile, setVideoFile] = useState<string | null>(existing?.videoFile || null);
  const [err, setErr] = useState('');

  if (!col || !colKey) {
    return <CmsPage />;
  }

  const hasPhoto = colKey === 'talent' || colKey === 'stories';

  const commit = (pubStatus?: 'Published' | 'Draft') => {
    if (!title.trim()) {
      setErr('Enter a title');
      return false;
    }
    updateDb((draft) => {
      const targetCol = draft.cms[colKey];
      if (!targetCol) return;
      if (existing) {
        const target = targetCol.items.find((x) => x.id === existing.id);
        if (target) {
          target.title = title.trim();
          target.cat = cat;
          target.excerpt = excerpt;
          target.photo = photo;
          target.videoFile = videoFile;
          if (pubStatus) target.status = pubStatus;
        }
      } else {
        targetCol.items.unshift({
          id: uid('i'),
          title: title.trim(),
          cat,
          excerpt,
          photo,
          videoFile,
          status: pubStatus || 'Draft',
          consent: true,
        });
      }
    });
    logAct(
      'Nkem Dike',
      `${existing ? 'edited' : 'created'} "${title.trim()}" (${col.label})`,
      'newspaper',
      'cms'
    );
    return true;
  };

  return (
    <>
      <div className="phd">
        <div>
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to={`/admin/cms?tab=${colKey}`}>Website CMS</Link>
            <Ic name="chevron-right" />
            <span>{col.label}</span>
          </nav>
          <h1>
            {isNew
              ? `New ${col.label.toLowerCase().replace(/s$/, '')}`
              : `Editing: ${title || ''}`}
          </h1>
          <p>Changes save as a draft until you publish.</p>
        </div>
        <div className="pha">
          <Link className="btn btn-line btn-sm" to={`/admin/cms?tab=${colKey}`}>
            Cancel
          </Link>
        </div>
      </div>

      <div className="cols c21">
        <div>
          <Card
            title="Content"
            right={
              <>
                <button
                  type="button"
                  className="btn btn-line btn-sm"
                  onClick={() => {
                    if (commit()) {
                      toast('Saved as draft');
                      navigate(`/admin/cms?tab=${colKey}`);
                    }
                  }}
                >
                  Save as draft
                </button>
                <button
                  type="button"
                  className="btn btn-brand btn-sm"
                  onClick={() => {
                    if (commit('Published')) {
                      toast('Published to the website');
                      navigate(`/admin/cms?tab=${colKey}`);
                    }
                  }}
                >
                  Save and publish
                </button>
              </>
            }
          >
            <div className="fgrid one">
              <div className="fld">
                <label>{col.fields[0][1]}</label>
                <input
                  className="inp"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    setErr('');
                  }}
                />
                {err && <span className="emsg">{err}</span>}
              </div>

              <div className="fld">
                <label>{col.fields[1][1]}</label>
                {col.fields[1][2] === 'select' && col.fields[1][3] ? (
                  <CustomDropdown
                    value={cat}
                    options={col.fields[1][3].map((o) => ({ v: o, l: o }))}
                    onChange={setCat}
                  />
                ) : (
                  <input className="inp" value={cat} onChange={(e) => setCat(e.target.value)} />
                )}
              </div>

              <div className="fld">
                <label>{col.fields[2][1]}</label>
                <textarea
                  className="inp"
                  rows={4}
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                />
              </div>
            </div>

            {hasPhoto && (
              <div className="fld" style={{ marginTop: 14 }}>
                <label>Photo</label>
                <div className="logo-row">
                  {photo ? (
                    <img src={photo} alt="" className="cms-thumb lg" />
                  ) : (
                    <Av name={title || '?'} size={56} />
                  )}
                  <label className="btn btn-line btn-sm" style={{ cursor: 'pointer' }}>
                    <Ic name="upload" />
                    {photo ? 'Replace photo' : 'Upload photo'}
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const reader = new FileReader();
                        reader.onload = () => setPhoto(String(reader.result));
                        reader.readAsDataURL(f);
                      }}
                    />
                  </label>
                  {photo && (
                    <button
                      type="button"
                      className="btn btn-line btn-sm"
                      onClick={() => setPhoto(null)}
                    >
                      Remove
                    </button>
                  )}
                </div>
                <p className="muted small" style={{ marginTop: 6 }}>
                  Shown as an avatar placeholder until a photo is uploaded.
                </p>
              </div>
            )}

            {colKey === 'videos' && (
              <div className="fld" style={{ marginTop: 14 }}>
                <label>Video file</label>
                {videoFile ? (
                  <div className="post-att">
                    <Ic name="video" />
                    <span>{videoFile}</span>
                    <button
                      type="button"
                      className="iconbtn sm"
                      onClick={() => setVideoFile(null)}
                      aria-label="Remove"
                    >
                      <Ic name="x" />
                    </button>
                  </div>
                ) : (
                  <label className="docp" style={{ cursor: 'pointer' }}>
                    <Ic name="upload" />
                    <div>
                      <b>Click to upload a video</b>
                      <small>MP4 recommended</small>
                    </div>
                    <input
                      type="file"
                      accept="video/*"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) setVideoFile(f.name);
                      }}
                    />
                  </label>
                )}
              </div>
            )}
          </Card>
        </div>

        <div>
          <div className="cms-prev-wrap">
            <div className="cms-prev-label">
              <Ic name="eye" />
              Live preview
            </div>

            {hasPhoto ? (
              <div className="cms-prev-card">
                {photo ? (
                  <img src={photo} alt="" className="cms-thumb lg" />
                ) : (
                  <Av name={title || '?'} size={64} />
                )}
                <h3>{title || 'Untitled'}</h3>
                <p className="muted small">{cat}</p>
                <p style={{ marginTop: 8 }}>
                  {colKey === 'stories' ? `“${excerpt}”` : excerpt}
                </p>
              </div>
            ) : colKey === 'videos' ? (
              <div className="cms-prev-card">
                <div className="vp" style={{ pointerEvents: 'none' }}>
                  <Ic name={videoFile ? 'play' : 'video'} />
                  <span>{videoFile || 'No video uploaded yet'}</span>
                </div>
                <h3>{title || 'Untitled'}</h3>
                <p className="muted small">{cat}</p>
                <p style={{ marginTop: 8 }}>{excerpt}</p>
              </div>
            ) : (
              <div className="cms-prev-card">
                <span className="rt big">
                  <Ic name={col.ic} />
                </span>
                <h3>{title || 'Untitled'}</h3>
                <p className="muted small">{cat}</p>
                <p style={{ marginTop: 8 }}>{excerpt}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export function CmsPage() {
  const { db, updateDb, logAct } = usePlatformData();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const tab = searchParams.get('tab') || 'blog';
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const col = db.cms[tab] || db.cms.blog;
  const hasPhoto = tab === 'talent' || tab === 'stories';
  const q = query.trim().toLowerCase();
  const rows = col.items
    .filter((i) => filter === 'all' || i.status === filter)
    .filter((i) => !q || `${i.title} ${i.cat}`.toLowerCase().includes(q));

  const perPage = 10;
  const totalPages = Math.max(1, Math.ceil(rows.length / perPage));
  const safePage = Math.min(page, totalPages);
  const pageRows = rows.slice((safePage - 1) * perPage, safePage * perPage);

  const cols: TableCol<CmsItem>[] = [
    {
      header: col.fields[0][1],
      className: 'col-title',
      render: (i) => (
        <div className="pc">
          {hasPhoto && (i.photo ? <img src={i.photo} alt="" className="cms-thumb" /> : <Av name={i.title} size={36} />)}
          <span>
            <b>{i.title}</b>
            <small className="sub">
              {i.excerpt.slice(0, 70)}
              {i.excerpt.length > 70 ? '...' : ''}
            </small>
          </span>
        </div>
      ),
    },
    { header: col.fields[1][1], className: 'nowrap', render: (i) => i.cat },
    ...(tab === 'talent'
      ? [
          {
            header: 'Student consent',
            className: 'nowrap',
            render: (i: CmsItem) =>
              i.consent === false ? (
                <span className="pl bad">Missing</span>
              ) : (
                <span className="pl ok">Given</span>
              ),
          },
        ]
      : []),
    ...(tab === 'videos'
      ? [
          {
            header: 'Video',
            className: 'nowrap',
            render: (i: CmsItem) =>
              i.videoFile ? (
                <span className="pl ok">
                  <Ic name="video" />
                  Uploaded
                </span>
              ) : (
                <span className="pl warn">No file</span>
              ),
          },
        ]
      : []),
    { header: 'Status', className: 'nowrap', render: (i) => <Pill status={i.status} /> },
    {
      header: '',
      className: 'ra',
      render: (i) => (
        <div className="row" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="btn btn-line btn-sm"
            onClick={() => navigate(`/admin/cms/edit/${tab}/${i.id}`)}
          >
            Edit
          </button>
          <button
            type="button"
            className={`btn btn-sm ${i.status === 'Published' ? 'btn-line' : 'btn-brand'}`}
            onClick={() => {
              if (i.status !== 'Published' && i.consent === false) {
                toast('Cannot publish: this student has not given consent', 'triangle-alert');
                return;
              }
              const next = i.status === 'Published' ? 'Draft' : 'Published';
              updateDb((draft) => {
                const target = draft.cms[tab]?.items.find((x) => x.id === i.id);
                if (target) target.status = next;
              });
              logAct(
                'Nkem Dike',
                `${next === 'Published' ? 'published' : 'unpublished'} "${i.title}"`,
                'newspaper',
                'cms'
              );
              toast(next === 'Published' ? 'Published to the website' : 'Moved back to draft');
            }}
          >
            {i.status === 'Published' ? 'Unpublish' : 'Publish'}
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Website content"
        sub="Edit and publish what visitors see, with a preview before anything goes live. Programmes are managed in the Programme library."
        actions={
          <button
            type="button"
            className="btn btn-brand btn-sm"
            onClick={() => navigate(`/admin/cms/new/${tab}`)}
          >
            <Ic name="plus" />
            New item
          </button>
        }
      />

      <ChipsBar
        chips={Object.entries(db.cms).map(([id, c]) => ({
          id,
          label: c.label,
          count: c.items.length,
        }))}
        active={tab}
        onChange={(nextTab) => {
          setSearchParams({ tab: nextTab });
          setQuery('');
          setPage(1);
        }}
      />

      <ChipsBar
        chips={[
          { id: 'all', label: 'All statuses' },
          { id: 'Published', label: 'Published' },
          { id: 'Draft', label: 'Draft' },
        ]}
        active={filter}
        onChange={(f) => {
          setFilter(f);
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
          placeholder={`Search ${col.label.toLowerCase()}`}
        />
      </div>

      <Card>
        <DataTable
          rows={pageRows}
          rowKey={(i) => i.id}
          onRowClick={(i) => navigate(`/admin/cms/edit/${tab}/${i.id}`)}
          emptyTitle="No items"
          cols={cols}
        />
        <Pagination
          page={safePage}
          totalPages={totalPages}
          totalRows={rows.length}
          perPage={perPage}
          onPageChange={setPage}
        />
      </Card>
    </>
  );
}
