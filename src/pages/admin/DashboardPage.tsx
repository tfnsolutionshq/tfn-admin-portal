import { Link, useNavigate } from 'react-router-dom';
import { useOverlay } from '@/app/providers/OverlayContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import {
  enrolledCount,
  facOfCohort,
  newReqs,
  occToday,
  pendingPay,
  progTitle,
  queueOf,
  revenue,
  seatsLeft,
  spaceNow,
  stuStatus,
} from '@/data/selectors';
import { Ic } from '@/shared/components/Icon';
import { BarChart, HorizontalBars } from '@/shared/components/ui/Charts';
import { DataTable } from '@/shared/components/ui/DataTable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { KpiCard } from '@/shared/components/ui/KpiCard';
import { Bar, Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ago, ngn } from '@/shared/utils/format';
import { NewCohortModal } from './CohortsPage';

export function DashboardPage() {
  const { db } = usePlatformData();
  const { openModal } = useOverlay();
  const navigate = useNavigate();

  const active = db.students.filter((s) => stuStatus(db, s) === 'Active').length;
  const seats = db.cohorts
    .filter((c) => ['Open', 'Running'].includes(c.status))
    .reduce((a, c) => a + seatsLeft(db, c), 0);

  const attention: [string, number, string, string][] = (
    [
      ['Applications and requests to review', newReqs(db), 'inbox', 'inbox'],
      ['Paid students awaiting a cohort', queueOf(db).length, 'admissions', 'user-check'],
      ['Bank transfers to confirm', pendingPay(db).length, 'finance', 'wallet'],
      [
        'Hub booking requests',
        db.bookings.filter((b) => b.status === 'Requested').length,
        'hub',
        'door-closed',
      ],
      [
        'Students ready for certificates',
        db.enrols.filter((e) => e.eligible).length,
        'certificates',
        'badge-check',
      ],
    ] as [string, number, string, string][]
  ).filter((a) => a[1] > 0);

  const countsByProg = db.enrols
    .filter((e) => e.cohort)
    .reduce<Record<string, number>>((m, e) => {
      m[e.prog] = (m[e.prog] || 0) + 1;
      return m;
    }, {});

  const byProg = Object.entries(countsByProg)
    .map(([k, v]) => ({ l: progTitle(db, k).split(' ')[0], v }))
    .sort((a, b) => b.v - a.v)
    .slice(0, 6);

  return (
    <>
      <PageHeader
        title="Good day, Tochukwu"
        sub="Here is what is happening across TFN Academy today."
        actions={
          <>
            <button
              type="button"
              className="btn btn-brand btn-sm"
              onClick={() => openModal('Create a cohort', () => <NewCohortModal />)}
            >
              <Ic name="plus" />
              New cohort
            </button>
            <Link className="btn btn-line btn-sm" to="/admin/inbox">
              <Ic name="inbox" />
              Review inbox
            </Link>
          </>
        }
      />

      <div className="kpis k3">
        <KpiCard label="New requests" value={newReqs(db)} sub="In the inbox" icon="inbox" />
        <KpiCard
          label="Seats open"
          value={seats}
          sub="Across open cohorts"
          icon="layers"
          tone="accent"
        />
        <KpiCard label="Active students" value={active} sub="In running cohorts" icon="users" />
        <KpiCard
          label="Awaiting allocation"
          value={queueOf(db).length}
          sub="Paid, no cohort yet"
          icon="user-check"
          tone="accent"
        />
        <KpiCard
          label="Revenue collected"
          value={ngn(revenue(db))}
          sub="Confirmed payments"
          icon="wallet"
        />
        <KpiCard
          label="To confirm"
          value={pendingPay(db).length}
          sub="Bank transfers"
          icon="banknote"
          tone="accent"
        />
      </div>

      <div className="cols c21">
        <div>
          <Card title="Needs your attention">
            {attention.length ? (
              <ul className="todo">
                {attention.map(([label, count, route, icName]) => (
                  <li key={route}>
                    <Link to={`/admin/${route}`}>
                      <Ic name={icName} />
                      <span>{label}</span>
                      <b>{count}</b>
                      <Ic name="chevron-right" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                title="All clear"
                text="Nothing needs attention right now."
                icon="circle-check"
              />
            )}
          </Card>

          <Card
            title="Cohorts at a glance"
            right={
              <Link className="btn btn-line btn-sm" to="/admin/cohorts">
                All cohorts
              </Link>
            }
          >
            <DataTable
              rows={db.cohorts}
              rowKey={(c) => c.id}
              onRowClick={(c) => navigate(`/admin/cohorts/${c.id}`)}
              cols={[
                {
                  header: 'Cohort',
                  render: (c) => (
                    <>
                      <b>{c.name}</b>
                      <small className="sub">{progTitle(db, c.prog)}</small>
                    </>
                  ),
                },
                {
                  header: 'Facilitator',
                  render: (c) => facOfCohort(db, c).map((f) => f.name)[0] || 'Unassigned',
                },
                {
                  header: 'Seats',
                  render: (c) => {
                    const left = seatsLeft(db, c);
                    const pct = (enrolledCount(db, c) / c.cap) * 100;
                    return (
                      <div className="seatc">
                        <Bar pct={pct} tone={left === 0 ? 'warn' : ''} />
                        <small>
                          {left} left of {c.cap}
                        </small>
                      </div>
                    );
                  },
                },
                {
                  header: 'Status',
                  render: (c) => (
                    <Pill status={seatsLeft(db, c) === 0 && c.status === 'Open' ? 'Full' : c.status} />
                  ),
                },
              ]}
            />
          </Card>
        </div>

        <div>
          <Card title="Recent activity" right={<Link to="/admin/activity">View all</Link>}>
            <ul className="feed">
              {db.activity.slice(0, 7).map((a) => (
                <li key={a.id}>
                  <Ic name={a.ic} />
                  <span>
                    <b>{a.actor}</b> {a.text}
                    <small>{ago(a.at)}</small>
                  </span>
                </li>
              ))}
            </ul>
          </Card>

          <Card title="Learners by programme">
            <BarChart data={byProg} height={120} label="Learners by programme" />
          </Card>
        </div>
      </div>

      <div className="cols c2">
        <Card title="Hub right now" right={<Link to="/admin/hub">Open hub</Link>}>
          <div className="hubnow">
            {db.spaces.map((sp) => {
              const nowInfo = spaceNow(db, sp);
              const pct = occToday(db, sp.id, sp.cap);
              return (
                <div key={sp.id}>
                  <b>{sp.name}</b>
                  <span className={`pl ${nowInfo.tone}`}>{nowInfo.label}</span>
                  <Bar pct={pct} />
                  <small>{pct}% booked today</small>
                </div>
              );
            })}
          </div>
        </Card>

        <Card title="Funnel this month">
          <HorizontalBars
            data={[
              { l: 'Website requests', v: 48 },
              { l: 'Applications', v: 31 },
              { l: 'Paid', v: 22 },
              { l: 'Allocated', v: 18 },
              { l: 'Completed', v: 5 },
            ]}
          />
        </Card>
      </div>
    </>
  );
}

