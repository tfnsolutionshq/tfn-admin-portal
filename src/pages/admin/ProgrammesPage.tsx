import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useOverlay } from '@/app/providers/OverlayContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import { COURSE_FEE } from '@/data/constants';
import { getProg } from '@/data/selectors';
import type { Programme } from '@/data/types';
import { Ic } from '@/shared/components/Icon';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { DataTable, Pagination, SearchBox } from '@/shared/components/ui/DataTable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ChipsBar, TabsBar } from '@/shared/components/ui/TabsBar';
import { ngn, uid } from '@/shared/utils/format';

function NewProgrammeModal() {
  const { db, updateDb, logAct } = usePlatformData();
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [cat, setCat] = useState('software');
  const [line, setLine] = useState('');
  const [errs, setErrs] = useState<{ name?: string; line?: string }>({});

  const handleCreate = () => {
    const nextErrs: { name?: string; line?: string } = {};
    if (!name.trim()) nextErrs.name = 'Enter a name';
    if (!line.trim()) nextErrs.line = 'Add a short description';
    setErrs(nextErrs);
    if (Object.keys(nextErrs).length) return;

    const id = uid('p-');
    const prog: Programme = {
      id,
      name: name.trim(),
      full: name.trim(),
      cat,
      line: line.trim(),
      tags: [],
      certs: [],
      tools: '',
      status: 'Draft',
      version: 1,
      kids: cat === 'kids',
      levels: 1,
      modules: ['Module 1'],
      priceEnabled: true,
    };
    updateDb((draft) => {
      draft.progs.push(prog);
    });
    logAct('Tochukwu Anyanwu', `created programme ${prog.name}`, 'book-open', 'cms');
    closeOverlays();
    toast('Draft created');
    navigate(`/admin/programmes/${id}`);
  };

  return (
    <>
      <div className="fgrid">
        <div className="fld">
          <label>Programme name</label>
          <input
            className="inp"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          {errs.name && <span className="emsg">{errs.name}</span>}
        </div>
        <div className="fld">
          <label>Category</label>
          <CustomDropdown
            value={cat}
            options={db.cats.map((c) => ({ v: c.id, l: c.name }))}
            onChange={setCat}
          />
        </div>
      </div>
      <div className="fld" style={{ marginTop: 12 }}>
        <label>Short description</label>
        <textarea
          className="inp"
          rows={3}
          value={line}
          onChange={(e) => setLine(e.target.value)}
        />
        {errs.line && <span className="emsg">{errs.line}</span>}
      </div>
      <div className="mf">
        <button type="button" className="btn btn-line" onClick={closeOverlays}>
          Cancel
        </button>
        <button type="button" className="btn btn-brand" onClick={handleCreate}>
          Create draft
        </button>
      </div>
    </>
  );
}

function ProgPreviewModal({
  name,
  line,
  tagsText,
  modules,
  certs,
  tools,
  priceEnabled,
  priceOverride,
  featured,
  syllabusFile,
}: {
  name: string;
  line: string;
  tagsText: string;
  modules: string[];
  certs: string[];
  tools: string;
  priceEnabled: boolean;
  priceOverride: string;
  featured: boolean;
  syllabusFile: string | null;
}) {
  const { closeOverlays } = useOverlay();
  const tags = tagsText
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
  const price = priceOverride ? Number(priceOverride) : COURSE_FEE;

  return (
    <>
      <div className="prevweb">
        <div className="prevweb-hero">
          <span className="mi" style={{ background: 'rgba(255,255,255,.2)', color: '#fff' }}>
            <Ic name="book-open" />
          </span>
          <h2>{name}</h2>
          <p>{line}</p>
          {tags.length > 0 && (
            <div className="row">
              {tags.map((t) => (
                <span key={t} className="pl lt">
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>
        <div style={{ padding: 20 }}>
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 16 }}>
            <span className={`pl ${priceEnabled ? 'ok' : 'mute'}`}>
              {priceEnabled ? ngn(price) : 'Contact for pricing'}
            </span>
            {featured && <span className="pl info">Featured on homepage</span>}
          </div>
          <h4>Modules</h4>
          <ol className="plain" style={{ marginTop: 8 }}>
            {modules.map((m, i) => (
              <li key={i}>
                <Ic name="check" />
                {m}
              </li>
            ))}
          </ol>
          <h4 style={{ marginTop: 14 }}>Certifications</h4>
          <div className="tagl" style={{ marginTop: 8 }}>
            {certs.length ? (
              certs.map((c) => (
                <span key={c} className="tg">
                  {c}
                </span>
              ))
            ) : (
              <span className="muted">None listed</span>
            )}
          </div>
          <h4 style={{ marginTop: 14 }}>Tools and requirements</h4>
          <p className="muted small" style={{ marginTop: 4 }}>
            {tools || 'Not specified'}
          </p>
          <h4 style={{ marginTop: 14 }}>Syllabus</h4>
          <p className="muted small" style={{ marginTop: 4 }}>
            {syllabusFile
              ? `Downloads the uploaded file: ${syllabusFile}`
              : 'Downloads an auto-generated outline (no file uploaded yet)'}
          </p>
        </div>
      </div>
      <div className="mf">
        <button type="button" className="btn btn-brand" onClick={closeOverlays}>
          Close preview
        </button>
      </div>
    </>
  );
}

export function ProgrammeEditorPage() {
  const { id } = useParams<{ id: string }>();
  const { db, updateDb, logAct } = usePlatformData();
  const { openModal } = useOverlay();
  const { toast } = useToast();

  const prog = id ? getProg(db, id) : undefined;
  const [tab, setTab] = useState('details');
  const [name, setName] = useState(prog?.name || '');
  const [cat, setCat] = useState(prog?.cat || 'software');
  const [status, setStatus] = useState<Programme['status']>(prog?.status || 'Draft');
  const [tagsText, setTagsText] = useState(prog?.tags.join(', ') || '');
  const [line, setLine] = useState(prog?.line || '');
  const [modules, setModules] = useState<string[]>(prog?.modules || []);
  const [tools, setTools] = useState(prog?.tools || '');
  const [certs, setCerts] = useState<string[]>(prog?.certs || []);
  const [newCert, setNewCert] = useState('');
  const [priceEnabled, setPriceEnabled] = useState(prog?.priceEnabled !== false);
  const [priceOverride, setPriceOverride] = useState(
    prog?.feeOverride ? String(prog.feeOverride) : ''
  );
  const [featured, setFeatured] = useState(Boolean(prog?.featured));
  const [syllabusFile, setSyllabusFile] = useState<string | null>(prog?.syllabusFile || null);

  if (!prog) {
    return <EmptyState title="Programme not found" icon="book-open" />;
  }

  const cohorts = db.cohorts.filter((c) => c.prog === prog.id);

  const handleSave = () => {
    updateDb((draft) => {
      const target = draft.progs.find((p) => p.id === prog.id);
      if (!target) return;
      target.name = name;
      target.full = name;
      target.cat = cat;
      target.status = status;
      target.line = line;
      target.modules = [...modules];
      target.tools = tools;
      target.certs = [...certs];
      target.tags = tagsText
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean);
      target.kids = cat === 'kids';
      target.priceEnabled = priceEnabled;
      target.feeOverride = priceOverride ? Number(priceOverride) : null;
      target.featured = featured;
      target.syllabusFile = syllabusFile;
    });
    logAct('Tochukwu Anyanwu', `updated programme ${name}`, 'book-open', 'cms');
    toast(status === 'Published' ? 'Saved. Live on the website.' : 'Saved');
  };

  const handleDiscard = () => {
    setName(prog.name);
    setCat(prog.cat);
    setStatus(prog.status);
    setTagsText(prog.tags.join(', '));
    setLine(prog.line);
    setModules([...prog.modules]);
    setTools(prog.tools);
    setCerts([...prog.certs]);
    setPriceEnabled(prog.priceEnabled !== false);
    setPriceOverride(prog.feeOverride ? String(prog.feeOverride) : '');
    setFeatured(Boolean(prog.featured));
    setSyllabusFile(prog.syllabusFile || null);
    toast('Changes discarded');
  };

  const openPreview = () => {
    openModal(
      `Preview: ${name}`,
      () => (
        <ProgPreviewModal
          name={name}
          line={line}
          tagsText={tagsText}
          modules={modules}
          certs={certs}
          tools={tools}
          priceEnabled={priceEnabled}
          priceOverride={priceOverride}
          featured={featured}
          syllabusFile={syllabusFile}
        />
      ),
      { wide: true }
    );
  };

  const moveMod = (idx: number, dir: -1 | 1) => {
    const to = idx + dir;
    if (to < 0 || to >= modules.length) return;
    setModules((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(to, 0, item);
      return next;
    });
  };

  return (
    <>
      <div className="phd">
        <div>
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/admin/programmes">Programmes</Link>
            <Ic name="chevron-right" />
            <span>{prog.name}</span>
          </nav>
          <h1>{name}</h1>
          <p>
            <Pill status={status} /> · v{prog.version} · {modules.length} modules
          </p>
        </div>
        <div className="pha">
          <button type="button" className="btn btn-line btn-sm" onClick={handleDiscard}>
            Discard changes
          </button>
          <button type="button" className="btn btn-line btn-sm" onClick={openPreview}>
            <Ic name="eye" />
            Preview
          </button>
          <button type="button" className="btn btn-brand btn-sm" onClick={handleSave}>
            <Ic name="check" />
            Save changes
          </button>
        </div>
      </div>

      <TabsBar
        tabs={[
          { id: 'details', label: 'Details' },
          { id: 'modules', label: 'Modules', count: modules.length },
          { id: 'certs', label: 'Certifications and tools' },
          { id: 'web', label: 'Website settings' },
          { id: 'versions', label: 'Versions' },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === 'details' && (
        <Card>
          <div className="fgrid">
            <div className="fld">
              <label htmlFor="f-name">Programme name</label>
              <input
                id="f-name"
                className="inp"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="fld">
              <label>Category</label>
              <CustomDropdown
                value={cat}
                options={db.cats.map((c) => ({ v: c.id, l: c.name }))}
                onChange={setCat}
              />
            </div>
            <div className="fld">
              <label>Status</label>
              <CustomDropdown
                value={status}
                options={['Draft', 'In review', 'Published'].map((s) => ({ v: s, l: s }))}
                onChange={(v) => setStatus(v as Programme['status'])}
              />
            </div>
            <div className="fld">
              <label htmlFor="f-tags">Tags (comma separated)</label>
              <input
                id="f-tags"
                className="inp"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
              />
            </div>
          </div>
          <div className="fld" style={{ marginTop: 14 }}>
            <label htmlFor="f-line">Short description</label>
            <textarea
              id="f-line"
              className="inp"
              rows={3}
              value={line}
              onChange={(e) => setLine(e.target.value)}
            />
          </div>
        </Card>
      )}

      {tab === 'modules' && (
        <Card
          title="Modules"
          right={
            <button
              type="button"
              className="btn btn-line btn-sm"
              onClick={() => setModules((prev) => [...prev, 'New module'])}
            >
              <Ic name="plus" />
              Add module
            </button>
          }
        >
          <ol className="mods-e">
            {modules.map((m, i) => (
              <li key={i}>
                <span className="mi">{i + 1}</span>
                <input
                  className="inp sm"
                  value={m}
                  aria-label={`Module ${i + 1} title`}
                  onChange={(e) => {
                    const val = e.target.value;
                    setModules((prev) => prev.map((x, idx) => (idx === i ? val : x)));
                  }}
                />
                <button
                  type="button"
                  className="iconbtn sm"
                  onClick={() => moveMod(i, -1)}
                  aria-label="Move up"
                >
                  <Ic name="arrow-up" />
                </button>
                <button
                  type="button"
                  className="iconbtn sm"
                  onClick={() => moveMod(i, 1)}
                  aria-label="Move down"
                >
                  <Ic name="arrow-down" />
                </button>
                <button
                  type="button"
                  className="iconbtn sm"
                  onClick={() => setModules((prev) => prev.filter((_, idx) => idx !== i))}
                  aria-label="Remove"
                >
                  <Ic name="trash-2" />
                </button>
              </li>
            ))}
          </ol>
        </Card>
      )}

      {tab === 'certs' && (
        <div className="cols c2">
          <Card title="Certifications">
            <div className="tagl">
              {certs.length ? (
                certs.map((c, i) => (
                  <span key={i} className="tg">
                    {c}
                    <button
                      type="button"
                      onClick={() => setCerts((prev) => prev.filter((_, idx) => idx !== i))}
                      aria-label="Remove"
                    >
                      <Ic name="x" />
                    </button>
                  </span>
                ))
              ) : (
                <span className="muted">None yet</span>
              )}
            </div>
            <div className="reply-box" style={{ marginTop: 14 }}>
              <input
                className="inp sm"
                placeholder="Add a certification"
                value={newCert}
                onChange={(e) => setNewCert(e.target.value)}
                aria-label="Add certification"
              />
              <button
                type="button"
                className="btn btn-line btn-sm"
                onClick={() => {
                  if (!newCert.trim()) return;
                  setCerts((prev) => [...prev, newCert.trim()]);
                  setNewCert('');
                }}
              >
                Add
              </button>
            </div>
          </Card>

          <Card title="Tools and accounts">
            <textarea
              className="inp"
              rows={6}
              value={tools}
              onChange={(e) => setTools(e.target.value)}
              aria-label="Tools"
            />
          </Card>
        </div>
      )}

      {tab === 'web' && (
        <>
          <div className="cols c2">
            <Card title="Course fee on the website">
              <div className="swrow">
                <b>Show a price on this programme</b>
                <button
                  type="button"
                  className={`swt ${priceEnabled ? 'on' : ''}`}
                  aria-pressed={priceEnabled}
                  aria-label="Show a price on this programme"
                  onClick={() => setPriceEnabled((v) => !v)}
                />
              </div>
              {priceEnabled ? (
                <>
                  <div className="fld" style={{ marginTop: 12 }}>
                    <label htmlFor="f-price">
                      Price shown (NGN) — leave blank to use the standard fee
                    </label>
                    <input
                      id="f-price"
                      type="number"
                      className="inp"
                      placeholder={String(COURSE_FEE)}
                      value={priceOverride}
                      onChange={(e) => setPriceOverride(e.target.value)}
                    />
                  </div>
                  <p className="muted small">
                    Shown on the programme card and detail page as{' '}
                    {ngn(priceOverride ? Number(priceOverride) : COURSE_FEE)}.
                  </p>
                </>
              ) : (
                <p className="muted small" style={{ marginTop: 8 }}>
                  The website will show "Contact for pricing" instead of an amount.
                </p>
              )}
            </Card>

            <Card title="Featured / Interested card">
              <div className="swrow">
                <b>Feature on the homepage "Interested" card</b>
                <button
                  type="button"
                  className={`swt ${featured ? 'on' : ''}`}
                  aria-pressed={featured}
                  aria-label="Feature on the homepage"
                  onClick={() => setFeatured((v) => !v)}
                />
              </div>
              <p className="muted small">
                Featured programmes appear in the homepage showcase strip visitors see first.
              </p>
            </Card>
          </div>

          <div className="cols c2">
            <Card title="Syllabus download">
              <p className="muted small" style={{ marginBottom: 12 }}>
                Upload a designed syllabus PDF. When present, it replaces the auto-generated outline
                on the website's download button.
              </p>
              {syllabusFile ? (
                <div className="docp">
                  <Ic name="file-text" />
                  <div>
                    <b>{syllabusFile}</b>
                    <small>Uploaded file</small>
                  </div>
                  <button
                    type="button"
                    className="iconbtn sm"
                    onClick={() => setSyllabusFile(null)}
                    aria-label="Remove file"
                  >
                    <Ic name="x" />
                  </button>
                </div>
              ) : (
                <label className="docp" style={{ cursor: 'pointer' }}>
                  <Ic name="upload" />
                  <div>
                    <b>Click to upload a PDF</b>
                    <small>Replaces the generated outline</small>
                  </div>
                  <input
                    type="file"
                    accept="application/pdf"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        setSyllabusFile(f.name);
                        toast(`${f.name} attached`);
                      }
                    }}
                  />
                </label>
              )}
            </Card>

            <Card title="Preview before publishing">
              <p className="muted small" style={{ marginBottom: 14 }}>
                See how this programme will look on the public site with your current edits, before
                anyone else does.
              </p>
              <button type="button" className="btn btn-brand btn-sm" onClick={openPreview}>
                <Ic name="eye" />
                Preview programme page
              </button>
            </Card>
          </div>
        </>
      )}

      {tab === 'versions' && (
        <Card
          title="Versions"
          right={
            <button
              type="button"
              className="btn btn-brand btn-sm"
              onClick={() => {
                updateDb((draft) => {
                  const target = draft.progs.find((p) => p.id === prog.id);
                  if (target) target.version += 1;
                });
                logAct(
                  'Tochukwu Anyanwu',
                  `published ${prog.name} v${prog.version + 1}`,
                  'layers',
                  'cms'
                );
                toast(`Version ${prog.version + 1} published. Running cohorts keep their version.`);
              }}
            >
              Publish new version
            </button>
          }
        >
          <p style={{ marginBottom: 14 }}>
            Current live version: <b>v{prog.version}</b>. Cohorts stay on the version they started
            with, so editing never breaks a running class.
          </p>
          <DataTable
            rows={cohorts}
            rowKey={(c) => c.id}
            emptyTitle="No cohorts yet"
            emptyText="Records will appear here."
            cols={[
              { header: 'Cohort', render: (c) => c.name },
              { header: 'Pinned to', render: () => `v${prog.version}` },
              { header: 'Status', render: (c) => <Pill status={c.status} /> },
            ]}
          />
        </Card>
      )}
    </>
  );
}

export function ProgrammesPage() {
  const { db } = usePlatformData();
  const { openModal } = useOverlay();
  const navigate = useNavigate();

  const [cat, setCat] = useState('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const q = query.trim().toLowerCase();
  const rows = db.progs
    .filter((p) => cat === 'all' || p.cat === cat)
    .filter((p) => !q || `${p.name} ${p.line}`.toLowerCase().includes(q));

  const perPage = 12;
  const totalPages = Math.max(1, Math.ceil(rows.length / perPage));
  const safePage = Math.min(page, totalPages);
  const pageRows = rows.slice((safePage - 1) * perPage, safePage * perPage);

  return (
    <>
      <PageHeader
        title="Programme library"
        sub="The single source for the website and the learning engine. Edit once, publish everywhere."
        actions={
          <button
            type="button"
            className="btn btn-brand btn-sm"
            onClick={() => openModal('New programme', () => <NewProgrammeModal />)}
          >
            <Ic name="plus" />
            New programme
          </button>
        }
      />

      <ChipsBar
        chips={[
          { id: 'all', label: 'All', count: db.progs.length },
          ...db.cats.map((c) => ({
            id: c.id,
            label: c.name,
            count: db.progs.filter((p) => p.cat === c.id).length,
          })),
        ]}
        active={cat}
        onChange={(v) => {
          setCat(v);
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
          placeholder="Search programmes"
        />
        <span className="muted">{rows.length} programmes</span>
      </div>

      <Card>
        <DataTable
          rows={pageRows}
          rowKey={(p) => p.id}
          onRowClick={(p) => navigate(`/admin/programmes/${p.id}`)}
          cols={[
            {
              header: 'Programme',
              render: (p) => (
                <>
                  <b>{p.name}</b>
                  {p.kids && (
                    <>
                      {' '}
                      <span className="pl info">Kids</span>
                    </>
                  )}
                  <small className="sub">{p.line}</small>
                </>
              ),
            },
            {
              header: 'Category',
              render: (p) => db.cats.find((c) => c.id === p.cat)?.name || p.cat,
            },
            { header: 'Modules', render: (p) => p.modules.length },
            { header: 'Certifications', render: (p) => p.certs.length },
            { header: 'Version', render: (p) => `v${p.version}` },
            { header: 'Status', render: (p) => <Pill status={p.status} /> },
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
