import {
  Bar,
  BarChart as RechartsBarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Pie,
  PieChart,
  ResponsiveContainer,
  XAxis,
} from 'recharts';

export interface BarDatum {
  l: string;
  v: number;
  t?: string;
  c?: string;
}

export function BarChart({
  data,
  height = 140,
  label,
}: {
  data: BarDatum[];
  height?: number;
  label?: string;
}) {
  if (!data.length) return <p className="muted">No data yet.</p>;
  const chartData = data.map((d) => ({
    name: d.l,
    value: d.v,
    display: d.t ?? String(d.v),
    fill: d.c || 'var(--brand)',
  }));

  return (
    <div style={{ width: '100%', height: height + 44 }} aria-label={label}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsBarChart data={chartData} margin={{ top: 28, right: 8, left: 8, bottom: 4 }}>
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis
            dataKey="name"
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--muted)', fontSize: 11.5 }}
          />
          <Bar dataKey="value" radius={[7, 7, 7, 7]} maxBarSize={38}>
            {chartData.map((entry, idx) => (
              <Cell key={idx} fill={entry.fill} />
            ))}
            <LabelList
              dataKey="display"
              position="top"
              style={{ fill: 'var(--ink)', fontSize: 12, fontWeight: 700 }}
            />
          </Bar>
        </RechartsBarChart>
      </ResponsiveContainer>
    </div>
  );
}

export interface DonutDatum {
  l: string;
  v: number;
  c: string;
}

export function DonutChart({ data }: { data: DonutDatum[] }) {
  const total = data.reduce((a, b) => a + b.v, 0) || 1;
  return (
    <div className="donut">
      <div style={{ width: 132, height: 132, flex: 'none' }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="v"
              nameKey="l"
              cx="50%"
              cy="50%"
              innerRadius={40}
              outerRadius={58}
              strokeWidth={0}
              isAnimationActive={false}
            >
              {data.map((entry, idx) => (
                <Cell key={idx} fill={entry.c} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul>
        {data.map((d) => (
          <li key={d.l}>
            <i style={{ background: d.c }} />
            <span>{d.l}</span>
            <b>{Math.round((d.v / total) * 100)}%</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function HorizontalBars({ data }: { data: { l: string; v: number; t?: string }[] }) {
  const max = Math.max(...data.map((d) => d.v), 1);
  return (
    <div className="hbars">
      {data.map((d) => (
        <div key={d.l}>
          <span className="hl">{d.l}</span>
          <span className="bar">
            <i style={{ width: `${Math.round((d.v / max) * 100)}%` }} />
          </span>
          <b>{d.t ?? d.v}</b>
        </div>
      ))}
    </div>
  );
}

export function ProgressRing({
  pct,
  size = 64,
  stroke = 6,
}: {
  pct: number;
  size?: number;
  stroke?: number;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="ringw" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--line)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--brand)"
          strokeWidth={stroke}
          strokeDasharray={c.toFixed(1)}
          strokeDashoffset={(c * (1 - pct / 100)).toFixed(1)}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <b>{pct}%</b>
    </div>
  );
}

