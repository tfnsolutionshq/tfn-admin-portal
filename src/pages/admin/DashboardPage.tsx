import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import { useOverlay } from '@/app/providers/OverlayContext';
import type { ActivityLogItem } from '@/core/api/general.types';
import {
  useActivityLogQuery,
  useAdminDashboardQuery,
  useAdminReportQuery,
} from '@/hooks/queries';
import { Ic } from '@/shared/components/Icon';
import { BarChart, HorizontalBars } from '@/shared/components/ui/Charts';
import { DataTable } from '@/shared/components/ui/DataTable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { KpiCard } from '@/shared/components/ui/KpiCard';
import { Loader } from '@/shared/components/ui/Loader';
import { Bar, Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { Pill } from '@/shared/components/ui/StatusPill';
import { ago, ngn } from '@/shared/utils/format';
import { NewCohortModal } from './CohortsPage';
import {
  activityActorName,
  activityText,
  asArray,
  asRecord,
  iconForKind,
  pickNum,
  pickStr,
  safeDate,
} from './generalHelpers';

interface DashboardCohortRow {
  id: string;
  name: string;
  programme: string;
  facilitator: string;
  enrolled: number;
  capacity: number;
  seatsLeft: number;
  status: string;
}

interface DashboardSpaceRow {
  id: string;
  name: string;
  statusLabel: string;
  tone: string;
  occupancyPct: number;
}

const ATTENTION_META: Record<string, { label: string; route: string; icon: string }> = {
  requests: {
    label: 'Applications and requests to review',
    route: 'inbox',
    icon: 'inbox',
  },
  allocation_queue: {
    label: 'Paid students awaiting a cohort',
    route: 'admissions',
    icon: 'user-check',
  },
  transfers_to_confirm: {
    label: 'Bank transfers to confirm',
    route: 'finance',
    icon: 'wallet',
  },
  hub_requests: {
    label: 'Hub booking requests',
    route: 'hub',
    icon: 'door-closed',
  },
  ready_for_certificates: {
    label: 'Students ready for certificates',
    route: 'certificates',
    icon: 'badge-check',
  },
  failed_jobs: {
    label: 'Failed background jobs',
    route: 'settings',
    icon: 'circle-alert',
  },
};

function titleCaseStatus(status: string): string {
  if (!status) return 'Open';
  return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
}

function extractSeries(raw: unknown): Record<string, unknown>[] {
  if (Array.isArray(raw)) return asArray<Record<string, unknown>>(raw);
  const rec = asRecord(raw);
  if (!rec) return [];
  for (const k of ['items', 'series', 'rows', 'stages', 'programmes', 'spaces', 'data']) {
    if (Array.isArray(rec[k])) return asArray<Record<string, unknown>>(rec[k]);
  }
  return [];
}

function formatYmd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function DashboardPage() {
  const { user, canAccess } = useAuth();
  const { openModal } = useOverlay();
  const navigate = useNavigate();

  const now = new Date();
  const monthFrom = formatYmd(new Date(now.getFullYear(), now.getMonth(), 1));
  const monthTo = formatYmd(new Date(now.getFullYear(), now.getMonth() + 1, 0));
  const todayStr = formatYmd(now);

  const canInbox = canAccess('inbox');
  const canAdmissions = canAccess('admissions');
  const canCohorts = canAccess('cohorts');
  const canPeople = canAccess('people');
  const canFinance = canAccess('finance');
  const canHub = canAccess('hub');
  const canReports = canAccess('reports');
  const canActivity = canAccess(['reports', 'settings']);

  const dashQuery = useAdminDashboardQuery();
  const activityQuery = useActivityLogQuery(
    { page: 1, per_page: 7, sort: '-created_at' },
    canActivity,
  );
  const learnersReportQ = useAdminReportQuery('learners-by-programme', undefined, canReports);
  const funnelReportQ = useAdminReportQuery(
    'admissions-funnel',
    { from: monthFrom, to: monthTo },
    canReports,
  );
  const hubOccReportQ = useAdminReportQuery(
    'hub-occupancy',
    { from: todayStr, to: todayStr },
    canHub && canReports,
  );

  const data = asRecord(dashQuery.data);
  const firstName = user?.name?.split(' ')[0] || 'Admin';

  // Extract KPIs / summary numbers cleanly across possible backend block shapes
  const kpisObj = asRecord(data?.kpis) || asRecord(data?.summary) || asRecord(data?.metrics) || data;
  const inboxBlock = asRecord(data?.inbox);
  const cohortsBlock = asRecord(data?.cohorts_summary) || asRecord(data?.cohorts);
  const admissionsBlock = asRecord(data?.admissions);
  const financeBlock = asRecord(data?.finance);

  // Attention list (exact backend contract: needs_attention: [{ key, count }])
  const rawAttention = asArray<Record<string, unknown>>(data?.needs_attention || data?.attention);
  const attentionCounts = new Map<string, number>();
  for (const item of rawAttention) {
    const key = pickStr(item, ['key']);
    if (key) attentionCounts.set(key, pickNum(item, ['count', 'value', 'total']));
  }

  const newRequests = pickNum(
    kpisObj,
    ['new_requests', 'inbox_new', 'unread_requests'],
    pickNum(inboxBlock, ['new', 'open', 'pending', 'count'], attentionCounts.get('requests') ?? 0),
  );
  const seatsOpen = pickNum(
    kpisObj,
    ['seats_open', 'open_seats', 'available_seats'],
    pickNum(cohortsBlock, ['seats_open', 'open_seats']),
  );
  const activeStudents = pickNum(
    kpisObj,
    ['active_students', 'students_active'],
    pickNum(asRecord(data?.people), ['active_students', 'active']),
  );
  const awaitingAllocation = pickNum(
    kpisObj,
    ['awaiting_allocation', 'allocation_queue', 'paid_waiting'],
    pickNum(
      admissionsBlock,
      ['awaiting_allocation', 'queue', 'paid_waiting'],
      attentionCounts.get('allocation_queue') ?? 0,
    ),
  );
  const revenueCollected = pickNum(
    kpisObj,
    ['revenue_collected', 'revenue', 'total_revenue'],
    pickNum(financeBlock, ['collected', 'revenue', 'total_collected']),
  );
  const toConfirm = pickNum(
    kpisObj,
    ['to_confirm', 'pending_payments', 'bank_transfers_to_confirm'],
    pickNum(
      financeBlock,
      ['to_confirm', 'pending_transfers', 'awaiting_confirmation'],
      attentionCounts.get('transfers_to_confirm') ?? 0,
    ),
  );

  const attention: { label: string; count: number; route: string; icon: string }[] = rawAttention
    .map((item) => {
      const key = pickStr(item, ['key', 'route', 'area', 'section']);
      const meta = ATTENTION_META[key];
      const count = pickNum(item, ['count', 'value', 'total']);
      const fallbackLabel = key
        ? key.replace(/[_-]+/g, ' ').replace(/^\w/, (c) => c.toUpperCase())
        : '';
      let route = (meta?.route || pickStr(item, ['route', 'area'], 'inbox')).replace(
        /^\/?admin\//,
        '',
      );
      let label = pickStr(item, ['label', 'title', 'name']) || meta?.label || fallbackLabel;
      if (key === 'requests' && !canInbox && canAdmissions) {
        route = 'admissions';
        label = 'Applications to review';
      }
      return {
        label,
        count,
        route,
        icon: pickStr(item, ['icon']) || meta?.icon || iconForKind(key),
      };
    })
    .filter((a) => a.label && a.count > 0);

  // Cohorts at a glance (exact backend fields: id, name, programme, status, seats_total, seats_taken, seats_left — capped at 6)
  const rawCohorts = asArray<Record<string, unknown>>(
    Array.isArray(data?.cohorts)
      ? data?.cohorts
      : data?.cohorts_at_a_glance || cohortsBlock?.items || cohortsBlock?.list,
  );
  const cohortRows: DashboardCohortRow[] = rawCohorts.slice(0, 6).map((c, idx) => {
    const progObj = asRecord(c.programme);
    const facArr = asArray<Record<string, unknown>>(c.facilitators || c.instructors);
    const facObj = asRecord(c.facilitator) || asRecord(c.lead_facilitator) || facArr[0];
    const enrolled = pickNum(c, ['seats_taken', 'enrolled_count', 'enrolled', 'students_count']);
    const capacity = pickNum(c, ['seats_total', 'capacity', 'cap', 'max_seats'], 0);
    const seatsLeftVal =
      typeof c.seats_left === 'number'
        ? c.seats_left
        : Math.max(0, capacity - enrolled);
    return {
      id: String(c.id ?? idx),
      name: pickStr(c, ['name', 'title'], 'Cohort'),
      programme:
        pickStr(progObj, ['name', 'title']) || pickStr(c, ['programme_name', 'programme']),
      facilitator:
        pickStr(facObj, ['name']) ||
        pickStr(c, ['facilitator_name', 'instructor_name'], 'Unassigned'),
      enrolled,
      capacity,
      seatsLeft: seatsLeftVal,
      status: titleCaseStatus(pickStr(c, ['status'], 'Open')),
    };
  });

  // Recent activity (prefer inline dashboard block, fallback to GET /admin/activity)
  const rawActivity = asArray<ActivityLogItem>(data?.recent_activity || data?.activity);
  const recentActivity: ActivityLogItem[] = rawActivity.length
    ? rawActivity.slice(0, 7)
    : (activityQuery.data?.data || []).slice(0, 7);

  // Learners by programme (GET /admin/reports/learners-by-programme)
  const rawByProg = extractSeries(learnersReportQ.data);
  const byProg = rawByProg
    .map((item) => ({
      l: pickStr(item, ['label', 'programme', 'programme_name', 'name'], 'Prog').split(' ')[0],
      v: pickNum(item, ['count', 'learners', 'students', 'value', 'total']),
    }))
    .slice(0, 6);

  // Hub right now (GET /admin/reports/hub-occupancy)
  const rawSpaces = extractSeries(hubOccReportQ.data);
  const spaces: DashboardSpaceRow[] = rawSpaces.map((sp, idx) => {
    const pct = Math.min(
      100,
      Math.max(
        0,
        Math.round(pickNum(sp, ['occupancy_pct', 'occupancy_rate', 'occupancy', 'booked_pct', 'pct'])),
      ),
    );
    const statusLabel = pickStr(
      sp,
      ['status_label', 'now_label', 'availability', 'status'],
      pct >= 100 ? 'Booked' : 'Available',
    );
    const tone =
      statusLabel.toLowerCase().includes('book') ||
      statusLabel.toLowerCase().includes('full') ||
      statusLabel.toLowerCase().includes('in use')
        ? 'warn'
        : 'ok';
    return {
      id: String(sp.id ?? sp.space_id ?? idx),
      name: pickStr(sp, ['name', 'space', 'space_name', 'title'], 'Space'),
      statusLabel: titleCaseStatus(statusLabel),
      tone,
      occupancyPct: pct,
    };
  });

  // Funnel this month (GET /admin/reports/admissions-funnel)
  const rawFunnel = extractSeries(funnelReportQ.data);
  const funnelData = rawFunnel.map((item) => ({
    l: pickStr(item, ['label', 'stage', 'name'], 'Stage'),
    v: pickNum(item, ['count', 'value', 'total']),
  }));

  return (
    <>
      <PageHeader
        title={`Good day, ${firstName}`}
        sub="Here is what is happening across TFN Academy today."
        actions={
          <>
            {canAccess('cohorts') && (
              <button
                type="button"
                className="btn btn-brand btn-sm"
                onClick={() => openModal('Create a cohort', () => <NewCohortModal />)}
              >
                <Ic name="plus" />
                New cohort
              </button>
            )}
            {canAccess('inbox') && (
              <Link className="btn btn-line btn-sm" to="/admin/inbox">
                <Ic name="inbox" />
                Review inbox
              </Link>
            )}
          </>
        }
      />

      {dashQuery.isError && (
        <div className="callout bad" style={{ marginBottom: 18 }}>
          <Ic name="circle-alert" />
          <span>
            {(dashQuery.error as Error)?.message || 'Unable to load dashboard metrics right now.'}
          </span>
          <button
            type="button"
            className="btn btn-line btn-sm"
            style={{ marginLeft: 'auto' }}
            onClick={() => dashQuery.refetch()}
          >
            Retry
          </button>
        </div>
      )}

      <div className="kpis k3">
        {(canInbox || canAdmissions) && (
          <KpiCard
            label={canInbox ? 'New requests' : 'New applications'}
            value={dashQuery.isLoading ? '…' : newRequests}
            sub={canInbox ? 'In the inbox' : 'Pending review'}
            icon="inbox"
          />
        )}
        {canCohorts && (
          <KpiCard
            label="Seats open"
            value={dashQuery.isLoading ? '…' : seatsOpen}
            sub="Across open cohorts"
            icon="layers"
            tone="accent"
          />
        )}
        {canPeople && (
          <KpiCard
            label="Active students"
            value={dashQuery.isLoading ? '…' : activeStudents}
            sub="In running cohorts"
            icon="users"
          />
        )}
        {canAdmissions && (
          <KpiCard
            label="Awaiting allocation"
            value={dashQuery.isLoading ? '…' : awaitingAllocation}
            sub="Paid, no cohort yet"
            icon="user-check"
            tone="accent"
          />
        )}
        {canFinance && (
          <KpiCard
            label="Revenue collected"
            value={dashQuery.isLoading ? '…' : ngn(revenueCollected)}
            sub="Confirmed payments"
            icon="wallet"
          />
        )}
        {canFinance && (
          <KpiCard
            label="To confirm"
            value={dashQuery.isLoading ? '…' : toConfirm}
            sub="Bank transfers"
            icon="banknote"
            tone="accent"
          />
        )}
      </div>

      <div className={canActivity || canReports ? 'cols c21' : ''}>
        <div>
          <Card title="Needs your attention">
            {dashQuery.isLoading ? (
              <Loader size="sm" label="Loading items…" />
            ) : attention.length ? (
              <ul className="todo">
                {attention.map((item) => (
                  <li key={`${item.route}-${item.label}`}>
                    <Link to={`/admin/${item.route}`}>
                      <Ic name={item.icon} />
                      <span>{item.label}</span>
                      <b>{item.count}</b>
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

          {canCohorts && (
            <Card
              title="Cohorts at a glance"
              right={
                <Link className="btn btn-line btn-sm" to="/admin/cohorts">
                  All cohorts
                </Link>
              }
            >
              {dashQuery.isLoading ? (
                <Loader size="sm" label="Loading cohorts…" />
              ) : (
                <DataTable
                  rows={cohortRows}
                  rowKey={(c) => c.id}
                  onRowClick={(c) => navigate(`/admin/cohorts/${c.id}`)}
                  emptyTitle="No cohorts yet"
                  emptyText="Create your first cohort to start enrolling learners."
                  emptyIcon="layers"
                  cols={[
                    {
                      header: 'Cohort',
                      className: 'col-cohort',
                      render: (c) => (
                        <>
                          <b>{c.name}</b>
                          {c.programme && <small className="sub">{c.programme}</small>}
                        </>
                      ),
                    },
                    {
                      header: 'Facilitator',
                      className: 'nowrap',
                      render: (c) => c.facilitator,
                    },
                    {
                      header: 'Seats',
                      className: 'nowrap',
                      render: (c) => {
                        const pct =
                          c.capacity > 0
                            ? Math.min(100, Math.round((c.enrolled / c.capacity) * 100))
                            : 0;
                        return (
                          <div className="seatc">
                            <Bar pct={pct} tone={c.seatsLeft === 0 ? 'warn' : ''} />
                            <small>
                              {c.seatsLeft} left of {c.capacity}
                            </small>
                          </div>
                        );
                      },
                    },
                    {
                      header: 'Status',
                      className: 'nowrap',
                      render: (c) => (
                        <Pill
                          status={c.seatsLeft === 0 && c.status === 'Open' ? 'Full' : c.status}
                        />
                      ),
                    },
                  ]}
                />
              )}
            </Card>
          )}
        </div>

        {(canActivity || canReports) && (
          <div>
            {canActivity && (
              <Card title="Recent activity" right={<Link to="/admin/activity">View all</Link>}>
                {activityQuery.isLoading && !recentActivity.length ? (
                  <Loader size="sm" label="Loading activity…" />
                ) : recentActivity.length ? (
                  <ul className="feed">
                    {recentActivity.map((a) => (
                      <li key={a.id}>
                        <Ic name={a.icon || iconForKind(a.kind)} />
                        <span>
                          <b>{activityActorName(a)}</b> {activityText(a)}
                          <small>{ago(safeDate(a.created_at))}</small>
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState title="No recent activity" icon="activity" />
                )}
              </Card>
            )}

            {canReports && (
              <Card title="Learners by programme">
                {dashQuery.isLoading || (learnersReportQ.isLoading && !byProg.length) ? (
                  <Loader size="sm" label="Loading chart…" />
                ) : byProg.length ? (
                  <BarChart data={byProg} height={120} label="Learners by programme" />
                ) : (
                  <EmptyState title="No enrolment data yet" icon="bar-chart-3" />
                )}
              </Card>
            )}
          </div>
        )}
      </div>

      {((canHub && canReports) || canReports) && (
        <div className="cols c2">
          {canHub && canReports && (
            <Card title="Hub right now" right={<Link to="/admin/hub">Open hub</Link>}>
              {dashQuery.isLoading || (hubOccReportQ.isLoading && !spaces.length) ? (
                <Loader size="sm" label="Loading hub occupancy…" />
              ) : spaces.length ? (
                <div className="hubnow">
                  {spaces.map((sp) => (
                    <div key={sp.id}>
                      <b>{sp.name}</b>
                      <span className={`pl ${sp.tone}`}>{sp.statusLabel}</span>
                      <Bar pct={sp.occupancyPct} />
                      <small>{sp.occupancyPct}% booked today</small>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState title="No hub spaces configured" icon="door-closed" />
              )}
            </Card>
          )}

          {canReports && (
            <Card title="Funnel this month">
              {dashQuery.isLoading || (funnelReportQ.isLoading && !funnelData.length) ? (
                <Loader size="sm" label="Loading funnel…" />
              ) : funnelData.length ? (
                <HorizontalBars data={funnelData} />
              ) : (
                <EmptyState title="No funnel data yet" icon="trending-up" />
              )}
            </Card>
          )}
        </div>
      )}
    </>
  );
}
