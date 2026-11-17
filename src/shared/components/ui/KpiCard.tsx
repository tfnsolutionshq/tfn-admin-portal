import { Ic } from '../Icon';

export function KpiCard({
  label,
  value,
  sub,
  icon,
  tone = 'brand',
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon: string;
  tone?: 'brand' | 'accent';
}) {
  return (
    <div className="kpi">
      <span className={`kic ${tone}`}>
        <Ic name={icon} />
      </span>
      <div>
        <span className="kl">{label}</span>
        <b className="kv">{value}</b>
        {sub && <span className="ks">{sub}</span>}
      </div>
    </div>
  );
}

