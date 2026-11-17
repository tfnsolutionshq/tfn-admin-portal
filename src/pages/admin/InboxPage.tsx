import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOverlay } from '@/app/providers/OverlayContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import { RT, SCHOLS } from '@/data/constants';
import { progTitle } from '@/data/selectors';
import { Ic } from '@/shared/components/Icon';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';
import { DataTable, Pagination, SearchBox } from '@/shared/components/ui/DataTable';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ChipsBar } from '@/shared/components/ui/TabsBar';
import { ago, covLong, uid } from '@/shared/utils/format';

function RequestDetailDrawer({ reqId }: { reqId: string }) {
  const { db, updateDb, logAct } = usePlatformData();
  const { closeOverlays } = useOverlay();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [noteInput, setNoteInput] = useState('');
  const r = db.requests.find((x) => x.id === reqId);
  if (!r) return null;

  const linkedAward =
    r.type === 'scholarship'
      ? db.awards.find((a) => a.scheme === r.scheme && a.applicant === r.from.name)
      : undefined;

  const actionsMap: Record<string, [string, string, string][]> = {
    application: [
      ['Approve and hold seat', 'approve', 'btn-brand'],
      ['Decline', 'decline', 'btn-line'],
    ],
    scholarship:
      linkedAward && linkedAward.status !== 'Awaiting test'
        ? [
            ['Open in scholarship pipeline', 'goto-adm-sch', 'btn-brand'],
            ['Decline', 'decline', 'btn-line'],
          ]
        : [
            ['Send aptitude test', 'test', 'btn-brand'],
            ['Decline', 'decline', 'btn-line'],
          ],
    consultation: [['Mark proposal sent', 'sent', 'btn-brand']],
    proposal: [['Mark proposal sent', 'sent', 'btn-brand']],
    contact: [['Mark replied', 'replied', 'btn-brand']],
    career: [
      ['Shortlist', 'shortlist', 'btn-brand'],
      ['Reject', 'decline', 'btn-line'],
    ],
    hub: [
      ['Confirm booking', 'hubok', 'btn-brand'],
      ['Decline', 'decline', 'btn-line'],
    ],
    kids: [['Add to holiday waitlist', 'waitlist', 'btn-brand']],
  };
  const acts = actionsMap[r.type] || [];

  const handleAction = (k: string) => {
    if (k === 'goto-adm-sch') {
      closeOverlays();
      navigate('/admin/admissions?tab=sch');
      return;
    }
    const msgs: Record<string, string> = {
      approve: 'Approved. Seat held and the applicant notified.',
      decline: 'Declined and the applicant notified.',
      test: 'Aptitude test sent. Follow progress in Admissions > Scholarships.',
      sent: 'Marked as proposal sent.',
      replied: 'Marked as replied.',
      shortlist: 'Candidate shortlisted.',
      hubok: 'Booking confirmed and added to the hub calendar.',
      waitlist: 'Added to the holiday waitlist.',
    };
    const msg = msgs[k] || 'Updated';
    updateDb((draft) => {
      const target = draft.requests.find((x) => x.id === reqId);
      if (!target) return;
      if (k === 'test') {
        let a = draft.awards.find(
          (x) => x.scheme === target.scheme && x.applicant === target.from.name
        );
        if (!a) {
          a = {
            id: uid('a'),
            applicant: target.from.name,
            email: target.from.email,
            scheme: target.scheme || 'merit',
            prog: String(target.details?.programme || 'frontend'),
            status: 'Awaiting test',
            score: null,
            code: null,
          };
          draft.awards.unshift(a);
        } else {
          a.status = 'Awaiting test';
        }
      }
      if (k === 'hubok') {
        const start = new Date();
        start.setDate(start.getDate() + 6);
        start.setHours(10, 0, 0, 0);
        const end = new Date(start);
        end.setHours(14, 0, 0, 0);
        draft.bookings.push({
          id: `BK-${2100 + draft.bookings.length}`,
          space: 'training',
          client: target.from.name,
          plan: 'Hourly',
          start,
          end,
          guests: 22,
          status: 'Confirmed',
          amount: 40000,
          email: target.from.email,
          phone: target.phone || '',
        });
      }
      target.status = ['decline', 'replied', 'approve', 'hubok', 'waitlist', 'shortlist'].includes(k)
        ? 'Resolved'
        : 'In progress';
    });
    logAct('Tochukwu Anyanwu', `${msg.split('.')[0].toLowerCase()}: ${r.title}`, 'inbox', 'request');
    toast(msg);
  };

  const schemeObj = r.scheme ? SCHOLS.find((s) => s.id === r.scheme) : undefined;

  return (
    <>
      <div className="dh">
        <span className="rt big">
          <Ic name={RT[r.type][1]} />
        </span>
        <div>
          <h3>{r.title}</h3>
          <small>
            {RT[r.type][0]} · received {ago(r.at)}
          </small>
        </div>
        <Pill status={r.status} />
      </div>

      <div className="dsec">
        <h5>From</h5>
        <p>
          <b>{r.from.name}</b>
          <br />
          <a href={`mailto:${r.from.email}`}>{r.from.email}</a>
          {r.phone && (
            <>
              <br />
              {r.phone}
            </>
          )}
        </p>
      </div>

      <div className="dsec">
        <h5>Summary</h5>
        <p>{r.summary}</p>
      </div>

      {r.details && (
        <div className="dsec">
          <h5>Application details (as submitted on the website)</h5>
          <div className="kvl">
            {[
              ['Full name', r.details.fullName],
              ['Email', r.details.email],
              ['Phone', r.details.phone],
              ['Gender', r.details.gender],
              ['State', r.details.state],
              ['Education', r.details.education],
              ['Current status', r.details.status],
              ['Programme', r.details.programme ? progTitle(db, String(r.details.programme)) : ''],
              [
                'Path',
                r.details.path === 'scholarship' ? 'Scholarship application' : 'Enrol and pay',
              ],
              ['Learning mode', r.details.mode === 'in-person' ? 'In person' : r.details.mode],
            ]
              .filter(([, v]) => Boolean(v))
              .map(([k, v]) => (
                <div key={String(k)}>
                  <dt>{k}</dt>
                  <dd>{String(v)}</dd>
                </div>
              ))}
          </div>
          {r.details.motivation && (
            <p className="muted small" style={{ marginTop: 10 }}>
              <b>Motivation letter:</b> {String(r.details.motivation)}
            </p>
          )}
        </div>
      )}

      {schemeObj && (
        <div className="dsec">
          <h5>Scholarship scheme</h5>
          <p>
            {schemeObj.n}: {covLong(schemeObj)}
          </p>
          {linkedAward && (
            <p className="muted small">
              Current pipeline status: <Pill status={linkedAward.status} />
              {linkedAward.score !== null && ` · test score ${linkedAward.score}%`}
            </p>
          )}
        </div>
      )}

      <div className="dsec">
        <h5>Status</h5>
        <ChipsBar
          chips={[
            { id: 'New', label: 'New' },
            { id: 'In progress', label: 'In progress' },
            { id: 'Resolved', label: 'Resolved' },
          ]}
          active={r.status}
          onChange={(st) => {
            updateDb((draft) => {
              const target = draft.requests.find((x) => x.id === reqId);
              if (target) target.status = st as typeof r.status;
            });
            logAct('Tochukwu Anyanwu', `marked "${r.title}" as ${st.toLowerCase()}`, 'inbox', 'request');
          }}
        />
      </div>

      <div className="dsec">
        <h5>Owner</h5>
        <CustomDropdown
          value={r.owner || ''}
          options={[
            { v: '', l: 'Unassigned' },
            ...db.staff.map((u) => ({ v: u.id, l: u.name, r: u.role })),
          ]}
          onChange={(v) => {
            updateDb((draft) => {
              const target = draft.requests.find((x) => x.id === reqId);
              if (target) target.owner = v || null;
            });
            const staffName = v ? db.staff.find((u) => u.id === v)?.name : 'nobody';
            logAct('Tochukwu Anyanwu', `assigned "${r.title}" to ${staffName}`, 'user-check', 'request');
          }}
          placeholder="Assign an owner"
        />
      </div>

      <div className="dsec">
        <h5>Actions</h5>
        <div className="row">
          {acts.map(([label, key, cls]) => (
            <button
              key={key}
              type="button"
              className={`btn ${cls} btn-sm`}
              onClick={() => handleAction(key)}
            >
              {label}
            </button>
          ))}
          <a className="btn btn-line btn-sm" href={`mailto:${r.from.email}`}>
            <Ic name="mail" />
            Reply by email
          </a>
        </div>
      </div>

      <div className="dsec">
        <h5>Internal notes</h5>
        {r.notes.length ? (
          r.notes.map((n, idx) => (
            <div key={idx} className="note">
              <b>{n.author}</b>
              <small> {ago(n.at)}</small>
              <p>{n.text}</p>
            </div>
          ))
        ) : (
          <p className="muted" style={{ marginBottom: 8 }}>
            No notes yet.
          </p>
        )}
        <div className="reply-box">
          <input
            className="inp sm"
            placeholder="Add a note for your team"
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            aria-label="Add a note"
          />
          <button
            type="button"
            className="btn btn-line btn-sm"
            onClick={() => {
              const t = noteInput.trim();
              if (!t) return;
              updateDb((draft) => {
                const target = draft.requests.find((x) => x.id === reqId);
                if (target) target.notes.push({ author: 'Tochukwu Anyanwu', text: t, at: new Date() });
              });
              setNoteInput('');
            }}
          >
            Add
          </button>
        </div>
      </div>
    </>
  );
}

export function InboxPage() {
  const { db } = usePlatformData();
  const { openDrawer } = useOverlay();

  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const countOf = (t: string) =>
    db.requests.filter((r) => t === 'all' || r.type === t).length;

  const q = query.trim().toLowerCase();
  const rows = db.requests
    .filter((r) => filter === 'all' || r.type === filter)
    .filter((r) => !q || `${r.title} ${r.from.name} ${r.summary}`.toLowerCase().includes(q))
    .sort((a, b) => b.at.getTime() - a.at.getTime());

  const perPage = 10;
  const totalPages = Math.max(1, Math.ceil(rows.length / perPage));
  const safePage = Math.min(page, totalPages);
  const pageRows = rows.slice((safePage - 1) * perPage, safePage * perPage);

  return (
    <>
      <PageHeader
        title="Inbox"
        sub="Every application, enquiry, proposal and booking request in one place."
      />

      <ChipsBar
        chips={[
          { id: 'all', label: 'All', count: countOf('all') },
          ...Object.entries(RT).map(([k, v]) => ({
            id: k,
            label: v[0],
            count: countOf(k),
          })),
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
          placeholder="Search requests"
        />
        <span className="muted">{rows.length} requests</span>
      </div>

      <Card>
        <DataTable
          rows={pageRows}
          rowKey={(r) => r.id}
          onRowClick={(r) => openDrawer('Request', () => <RequestDetailDrawer reqId={r.id} />)}
          emptyTitle="No requests match"
          emptyText="Try a different filter or search."
          cols={[
            {
              header: 'Request',
              render: (r) => (
                <>
                  <span className="rt">
                    <Ic name={RT[r.type][1]} />
                  </span>
                  <b>{r.title}</b>
                  {r.urgent && (
                    <>
                      {' '}
                      <Pill status="Urgent" />
                    </>
                  )}
                  <small className="sub">{r.from.name}</small>
                </>
              ),
            },
            { header: 'Type', render: (r) => RT[r.type][0] },
            { header: 'Status', render: (r) => <Pill status={r.status} /> },
            {
              header: 'Owner',
              render: (r) =>
                r.owner ? (
                  db.staff.find((u) => u.id === r.owner)?.name || 'Assigned'
                ) : (
                  <span className="muted">Unassigned</span>
                ),
            },
            { header: 'Received', render: (r) => ago(r.at) },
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

