import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import {
  attPct,
  occToday,
  progTitle,
  progressOf,
  revenue,
  rosterOf,
} from '@/data/selectors';
import { Ic } from '@/shared/components/Icon';
import { BarChart, DonutChart, HorizontalBars } from '@/shared/components/ui/Charts';
import { DataTable } from '@/shared/components/ui/DataTable';
import { KpiCard } from '@/shared/components/ui/KpiCard';
import { Bar, Card, PageHeader } from '@/shared/components/ui/PageHeader';

export function ReportsPage() {
  const { db } = usePlatformData();
  const { toast } = useToast();

  const counts = db.enrols
    .filter((e) => e.cohort)
    .reduce<Record<string, number>>((m, e) => {
      m[e.prog] = (m[e.prog] || 0) + 1;
      return m;
    }, {});

  const progCounts = Object.entries(counts)
    .map(([k, v]) => ({ l: progTitle(db, k).split(' ')[0], v }))
    .sort((a, b) => b.v - a.v)
    .slice(0, 7);

  const months: [string, number][] = [
    ['May', 3.1],
    ['Jun', 4.2],
    ['Jul', 3.8],
    ['Aug', 5.4],
    ['Sep', 6.1],
    ['Oct', revenue(db) / 1e6],
  ];

  const hubOcc = Math.round(
    db.spaces.reduce((a, s) => a + occToday(db, s.id, s.cap), 0) / db.spaces.length
  );

  return (
    <>
      <PageHeader
        title="Reports"
        sub="How admissions, learning, finance and the hub are performing."
        actions={
          <button
            type="button"
            className="btn btn-line btn-sm"
            onClick={() => toast('Report exported')}
          >
            <Ic name="download" />
            Export summary
          </button>
        }
      />

      <div className="kpis">
        <KpiCard label="Conversion" value="46%" sub="Requests to paid" icon="trending-up" />
        <KpiCard
          label="Completion rate"
          value="88%"
          sub="Of past cohorts"
          icon="graduation-cap"
          tone="accent"
        />
        <KpiCard label="Average attendance" value="84%" sub="Running cohorts" icon="users" />
        <KpiCard
          label="Hub occupancy"
          value={`${hubOcc}%`}
          sub="Today"
          icon="door-closed"
          tone="accent"
        />
      </div>

      <div className="cols c2">
        <Card title="Learners by programme">
          <BarChart data={progCounts} label="Learners by programme" />
        </Card>
        <Card title="Revenue by month (NGN millions)">
          <BarChart
            data={months.map(([l, val]) => ({
              l,
              v: +val.toFixed(1),
              t: val.toFixed(1),
              c: 'var(--accent)',
            }))}
            label="Revenue by month"
          />
        </Card>
      </div>

      <div className="cols c2">
        <Card title="Admissions funnel">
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
        <Card title="Where applicants come from">
          <DonutChart
            data={[
              { l: 'Website', v: 44, c: '#1F4FE0' },
              { l: 'WhatsApp', v: 26, c: '#16803C' },
              { l: 'Referral', v: 18, c: '#FF7A1A' },
              { l: 'Social media', v: 12, c: '#6D3BD2' },
            ]}
          />
        </Card>
      </div>

      <Card title="Cohort health">
        <DataTable
          rows={db.cohorts.filter((c) => c.status === 'Running')}
          rowKey={(c) => c.id}
          cols={[
            { header: 'Cohort', render: (c) => c.name },
            {
              header: 'Progress',
              render: (c) => {
                const r = rosterOf(db, c.id);
                const v = r.length
                  ? Math.round(
                      r.reduce(
                        (a, e) =>
                          a + (e.sid === 's1' ? progressOf(db, 's1', c.id) : e.progress),
                        0
                      ) / r.length
                    )
                  : 0;
                return (
                  <div className="seatc">
                    <Bar pct={v} />
                    <small>{v}%</small>
                  </div>
                );
              },
            },
            {
              header: 'Attendance',
              render: (c) => {
                const list = rosterOf(db, c.id)
                  .map((e) => attPct(db, e.sid, c.id))
                  .filter(Boolean);
                return list.length
                  ? `${Math.round(list.reduce((a, b) => a + b, 0) / list.length)}%`
                  : '-';
              },
            },
            {
              header: 'At risk',
              render: (c) =>
                rosterOf(db, c.id).filter((e) => e.progress < 30 && c.status === 'Running').length,
            },
          ]}
        />
      </Card>
    </>
  );
}

