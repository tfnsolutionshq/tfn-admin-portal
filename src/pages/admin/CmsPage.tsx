import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import { Ic } from '@/shared/components/Icon';
import { Av } from '@/shared/components/ui/Avatar';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { DataTable, Pagination, SearchBox } from '@/shared/components/ui/DataTable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ChipsBar, TabsBar } from '@/shared/components/ui/TabsBar';
import { uid } from '@/shared/utils/format';

export function CmsEditorPage() {
  const { colKey, itemId } = useParams<{ colKey: string; itemId?: string }>();
  const { db, updateDb, logAct } = usePlatformData();
  const { toast } = useToast();
  const navigate = useNavigate();

  const col = colKey ? db.cms[colKey] : undefined;
  const existing = itemId && col ? col.items.find((x) => x.id === itemId) : undefined;

  const [title, setTitle] = useState(existing?.title || '');
  const [cat, setCat] = useState(existing?.cat || '');
  const [excerpt, setExcerpt] = useState(existing?.excerpt || '');
  const [photo, setPhoto] = useState<string | null>(existing?.photo || null);
  const [videoFile, setVideoFile] = useState<string | null>(existing?.videoFile || null);
  const [err, setErr] = useState('');

  if (!col || !colKey) {
    return <EmptyState title="Collection not found" icon="newspaper" />;
  }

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
      <PageHeader
        title={existing ? `Edit ${col.label.slice(0, -1).toLowerCase()}` : `New ${col.label.slice(0, -1).toLowerCase()}`}
        sub={col.label}
        crumbs={[
          { label: 'Website CMS', to: `/admin/cms?tab=${colKey}` },
          { label: existing ? existing.title : 'New' },
        ]}
        actions={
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
              Save draft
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
      />

      <div className="cols c2">
        <Card title="Content">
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

          {['stories', 'talent', 'blog'].includes(colKey) && (
            <div className="fld">
              <label>Photo</label>
              <div className="logo-row">
                {photo && <img src={photo} alt="" className="cms-thumb lg" />}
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
            </div>
          )}

          {colKey === 'videos' && (
            <div className="fld">
              <label>Video file</label>
              <div className="logo-row">
                <label className="btn btn-line btn-sm" style={{ cursor: 'pointer' }}>
                  <Ic name="video" />
                  {videoFile ? 'Replace video' : 'Upload video file'}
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
                {videoFile && (
                  <>
                    <span className="pl ok">{videoFile}</span>
                    <button
                      type="button"
                      className="btn btn-line btn-sm"
                      onClick={() => setVideoFile(null)}
                    >
                      Remove
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </Card>

        <div className="cms-prev-wrap">
          <div className="cms-prev-label">
            <Ic name="eye" />
            Live card preview
          </div>
          <div className="cms-prev-card">
            {photo ? (
              <img src={photo} alt="" className="cms-thumb lg" />
            ) : (
              <Av name={title || 'TFN'} size={56} />
            )}
            <span className="pl info" style={{ marginTop: 10 }}>
              {cat || col.label}
            </span>
            <h3>{title || 'Untitled item'}</h3>
            <p className="muted" style={{ marginTop: 8 }}>
              {excerpt || 'Your summary or quote appears here as you type.'}
            </p>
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

  const [tab, setTab] = useState('blog');
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const col = db.cms[tab] || db.cms.blog;
  const q = query.trim().toLowerCase();
  const rows = col.items
    .filter((i) => filter === 'all' || i.status === filter)
    .filter((i) => !q || `${i.title} ${i.cat} ${i.excerpt}`.toLowerCase().includes(q));

  const perPage = 10;
  const totalPages = Math.max(1, Math.ceil(rows.length / perPage));
  const safePage = Math.min(page, totalPages);
  const pageRows = rows.slice((safePage - 1) * perPage, safePage * perPage);

  return (
    <>
      <PageHeader
        title="Website CMS"
        sub="Edit the blog, stories, talent directory, careers, FAQs and videos."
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

      <TabsBar
        tabs={Object.entries(db.cms).map(([k, v]) => ({
          id: k,
          label: v.label,
          count: v.items.length,
        }))}
        active={tab}
        onChange={(t) => {
          setTab(t);
          setPage(1);
        }}
      />

      <ChipsBar
        chips={[
          { id: 'all', label: 'All' },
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
          cols={[
            {
              header: 'Title',
              render: (i) => (
                <div className="pc">
                  {i.photo && <img src={i.photo} alt="" className="cms-thumb" />}
                  <span>
                    <b>{i.title}</b>
                    <small className="sub">{i.excerpt.slice(0, 72)}</small>
                  </span>
                </div>
              ),
            },
            { header: 'Group', render: (i) => i.cat || '-' },
            { header: 'Status', render: (i) => <Pill status={i.status} /> },
            {
              header: '',
              className: 'ra',
              render: (i) => (
                <div
                  className="row"
                  style={{ justifyContent: 'flex-end' }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    className="btn btn-line btn-sm"
                    onClick={() => navigate(`/admin/cms/edit/${tab}/${i.id}`)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-line btn-sm"
                    onClick={() => {
                      if (i.status !== 'Published' && i.consent === false) {
                        toast(
                          'Cannot publish: this student has not given consent',
                          'triangle-alert'
                        );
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
                      toast(
                        next === 'Published'
                          ? 'Published to the website'
                          : 'Moved back to draft'
                      );
                    }}
                  >
                    {i.status === 'Published' ? 'Unpublish' : 'Publish'}
                  </button>
                </div>
              ),
            },
          ]}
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

