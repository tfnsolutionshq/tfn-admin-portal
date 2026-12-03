import { useState } from 'react';
import { useToast } from '@/app/providers/ToastContext';
import { useAdminReportQuery } from '@/hooks/queries';
import { Ic } from '@/shared/components/Icon';
import { BarChart, DonutChart, HorizontalBars } from '@/shared/components/ui/Charts';
import { DataTable } from '@/shared/components/ui/DataTable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { KpiCard } from '@/shared/components/ui/KpiCard';
import { Loader } from '@/shared/components/ui/Loader';
import { Bar, Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { downloadFile } from '@/shared/utils/ics';
import { asArray, asRecord, pickNum, pickStr } from './generalHelpers';

const DONUT_COLORS = ['#1F4FE0', '#16803C', '#FF7A1A', '#6D3BD2', '#0EA5E9', '#D97706'];

function extractPct(raw: unknown): number | null {
  if (typeof raw === 'number' && !Number.isNaN(raw)) return Math.round(raw);
  const rec = asRecord(raw);
  if (!rec) return null;
  for (const k of ['rate', 'percentage', 'pct', 'value', 'average', 'occupancy', 'conversion_rate', 'completion_rate', 'attendance_rate']) {
    const val = rec[k];
    if (typeof val === 'number' && !Number.isNaN(val)) return Math.round(val);
    if (typeof val === 'string' && val.trim() !== '' && !Number.isNaN(Number(val))) {
      return Math.round(Number(val));
    }
  }
  return null;
}

function extractSeries(raw: unknown): Record<string, unknown>[] {
  if (Array.isArray(raw)) return asArray<Record<string, unknown>>(raw);
  const rec = asRecord(raw);
  if (!rec) return [];
  for (const k of ['items', 'series', 'rows', 'months', 'stages', 'sources', 'programmes', 'cohorts', 'data']) {
    if (Array.isArray(rec[k])) return asArray<Record<string, unknown>>(rec[k]);
  }
  return [];
}

interface CohortHealthRow {
  id: string;
  name: string;
  progress: number;
  attendance: number | null;
  atRisk: number;
}

export function ReportsPage() {
  const { toast } = useToast();
  const year = new Date().getFullYear();
  const [from, setFrom] = useState(`${year}-01-01`);
  const [to, setTo] = useState(`${year}-12-31`);

  const params = { from, to };

  const conversionQ = useAdminReportQuery('conversion', params);
  const completionQ = useAdminReportQuery('completion', params);
  const attendanceQ = useAdminReportQuery('attendance', params);
  const hubOccQ = useAdminReportQuery('hub-occupancy', params);
  const learnersQ = useAdminReportQuery('learners-by-programme', params);
  const revenueQ = useAdminReportQuery('revenue', params);
  const funnelQ = useAdminReportQuery('admissions-funnel', params);
  const sourcesQ = useAdminReportQuery('applicant-sources', params);
  const healthQ = useAdminReportQuery('cohort-health', params);

  const conversionPct = extractPct(conversionQ.data);
  const completionPct = extractPct(completionQ.data);
  const attendancePct = extractPct(attendanceQ.data);
  const hubOccPct = extractPct(hubOccQ.data);

  const progCounts = extractSeries(learnersQ.data)
    .map((item) => ({
      l: pickStr(item, ['label', 'programme', 'programme_name', 'name'], 'Prog').split(' ')[0],
      v: pickNum(item, ['count', 'learners', 'value', 'total']),
    }))
    .slice(0, 7);

  const revenueBars = extractSeries(revenueQ.data).map((item) => {
    const rawVal = pickNum(item, ['millions', 'amount_millions', 'amount', 'revenue', 'total', 'value']);
    // If backend returns raw NGN (>= 10000), scale to millions for the chart label
    const inMillions = rawVal >= 10000 ? rawVal / 1e6 : rawVal;
    return {
      l: pickStr(item, ['month', 'label', 'period', 'name'], ''),
      v: +inMillions.toFixed(1),
      t: inMillions.toFixed(1),
      c: 'var(--accent)',
    };
  });

  const funnelData = extractSeries(funnelQ.data).map((item) => ({
    l: pickStr(item, ['label', 'stage', 'name'], 'Stage'),
    v: pickNum(item, ['count', 'value', 'total']),
  }));

  const sourceData = extractSeries(sourcesQ.data).map((item, idx) => ({
    l: pickStr(item, ['label', 'source', 'channel', 'name'], `Source ${idx + 1}`),
    v: pickNum(item, ['count', 'percentage', 'value', 'total']),
    c: pickStr(item, ['color'], DONUT_COLORS[idx % DONUT_COLORS.length]),
  }));

  const healthRows: CohortHealthRow[] = extractSeries(healthQ.data).map((item, idx) => {
    const attRaw = item.attendance ?? item.attendance_rate ?? item.average_attendance;
    const attendance =
      typeof attRaw === 'number' && !Number.isNaN(attRaw)
        ? Math.round(attRaw)
        : typeof attRaw === 'string' && attRaw.trim() !== '' && !Number.isNaN(Number(attRaw))
        ? Math.round(Number(attRaw))
        : null;
    return {
      id: String(item.id ?? item.cohort_id ?? idx),
      name: pickStr(item, ['cohort', 'cohort_name', 'name'], 'Cohort'),
      progress: Math.min(100, Math.max(0, Math.round(pickNum(item, ['progress', 'average_progress', 'avg_progress'])))),
      attendance,
      atRisk: pickNum(item, ['at_risk', 'at_risk_count', 'risk_count']),
    };
  });

  const handleExport = () => {
    const lines = [
      `TFN Academy Reports Summary (${from} to ${to})`,
      '',
      'Metric,Value',
      `Conversion,${conversionPct !== null ? `${conversionPct}%` : 'N/A'}`,
      `Completion rate,${completionPct !== null ? `${completionPct}%` : 'N/A'}`,
      `Average attendance,${attendancePct !== null ? `${attendancePct}%` : 'N/A'}`,
      `Hub occupancy,${hubOccPct !== null ? `${hubOccPct}%` : 'N/A'}`,
      '',
      'Cohort,Progress,Attendance,At risk',
      ...healthRows.map(
        (r) =>
          `"${r.name.replace(/"/g, '""')}",${r.progress}%,${
            r.attendance !== null ? `${r.attendance}%` : '-'
          },${r.atRisk}`,
      ),
    ];
    downloadFile(`tfn-reports-${from}-to-${to}.csv`, lines.join('\n'), 'text/csv;charset=utf-8');
    toast('Report exported');
  };

  return (
    <>
      <PageHeader
        title="Reports"
        sub="How admissions, learning, finance and the hub are performing."
        actions={
          <div className="row" style={{ gap: 8 }}>
            <input
              type="date"
              className="inp sm"
              aria-label="From date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              style={{ width: 'auto' }}
            />
            <input
              type="date"
              className="inp sm"
              aria-label="To date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              style={{ width: 'auto' }}
            />
            <button type="button" className="btn btn-line btn-sm" onClick={handleExport}>
              <Ic name="download" />
              Export summary
            </button>
          </div>
        }
      />

      <div className="kpis">
        <KpiCard
          label="Conversion"
          value={conversionQ.isLoading ? '…' : conversionPct !== null ? `${conversionPct}%` : '—'}
          sub="Requests to paid"
          icon="trending-up"
        />
        <KpiCard
          label="Completion rate"
          value={completionQ.isLoading ? '…' : completionPct !== null ? `${completionPct}%` : '—'}
          sub="Of past cohorts"
          icon="graduation-cap"
          tone="accent"
        />
        <KpiCard
          label="Average attendance"
          value={attendanceQ.isLoading ? '…' : attendancePct !== null ? `${attendancePct}%` : '—'}
          sub="Running cohorts"
          icon="users"
        />
        <KpiCard
          label="Hub occupancy"
          value={hubOccQ.isLoading ? '…' : hubOccPct !== null ? `${hubOccPct}%` : '—'}
          sub="Selected range"
          icon="door-closed"
          tone="accent"
        />
      </div>

      <div className="cols c2">
        <Card title="Learners by programme">
          {learnersQ.isLoading ? (
            <Loader size="sm" label="Loading report…" />
          ) : progCounts.length ? (
            <BarChart data={progCounts} label="Learners by programme" />
          ) : (
            <EmptyState title="No learner data" icon="bar-chart-3" />
          )}
        </Card>
        <Card title="Revenue by month (NGN millions)">
          {revenueQ.isLoading ? (
            <Loader size="sm" label="Loading report…" />
          ) : revenueBars.length ? (
            <BarChart data={revenueBars} label="Revenue by month" />
          ) : (
            <EmptyState title="No revenue data" icon="wallet" />
          )}
        </Card>
      </div>

      <div className="cols c2">
        <Card title="Admissions funnel">
          {funnelQ.isLoading ? (
            <Loader size="sm" label="Loading report…" />
          ) : funnelData.length ? (
            <HorizontalBars data={funnelData} />
          ) : (
            <EmptyState title="No funnel data" icon="trending-up" />
          )}
        </Card>
        <Card title="Where applicants come from">
          {sourcesQ.isLoading ? (
            <Loader size="sm" label="Loading report…" />
          ) : sourceData.length ? (
            <DonutChart data={sourceData} />
          ) : (
            <EmptyState title="No source data" icon="users" />
          )}
        </Card>
      </div>

      <Card title="Cohort health">
        {healthQ.isLoading ? (
          <Loader size="sm" label="Loading cohort health…" />
        ) : (
          <DataTable
            rows={healthRows}
            rowKey={(c) => c.id}
            emptyTitle="No cohort health data"
            emptyText="Running cohort progress and attendance metrics appear here."
            emptyIcon="layers"
            cols={[
              { header: 'Cohort', className: 'col-cohort', render: (c) => c.name },
              {
                header: 'Progress',
                className: 'nowrap',
                render: (c) => (
                  <div className="seatc">
                    <Bar pct={c.progress} />
                    <small>{c.progress}%</small>
                  </div>
                ),
              },
              {
                header: 'Attendance',
                className: 'nowrap',
                render: (c) => (c.attendance !== null ? `${c.attendance}%` : '-'),
              },
              {
                header: 'At risk',
                className: 'nowrap',
                render: (c) => c.atRisk,
              },
            ]}
          />
        )}
      </Card>
    </>
  );
}
