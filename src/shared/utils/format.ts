export function fD(d: Date): string {
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export function fDY(d: Date): string {
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function fT(d: Date): string {
  return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

export function fDT(d: Date): string {
  return `${fD(d)}, ${fT(d)}`;
}

export function fDow(d: Date): string {
  return d.toLocaleDateString('en-GB', { weekday: 'short' });
}

export function sameDay(a: Date, b: Date): boolean {
  return a.toDateString() === b.toDateString();
}

export function ago(d: Date): string {
  const s = (Date.now() - d.getTime()) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} hr ago`;
  return `${Math.round(s / 86400)} days ago`;
}

export function ngn(n: number): string {
  return `NGN ${Number(n).toLocaleString('en-NG')}`;
}

export function uid(prefix: string): string {
  return prefix + Math.random().toString(36).slice(2, 7);
}

export function ymd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function initials(name: string): string {
  return (name || '?')
    .split(' ')
    .map((x) => x[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

const AV_COLORS = ['#1F4FE0', '#6D3BD2', '#0D9488', '#D97706', '#C2263A', '#16803C'];

export function avColor(name: string): string {
  let h = 0;
  for (let i = 0; i < (name || '').length; i++) {
    h = (h * 31 + name.charCodeAt(i)) % AV_COLORS.length;
  }
  return AV_COLORS[h];
}

export function covShort(x: { pct: number }): string {
  return `${x.pct}%`;
}

export function covLong(x: { pct: number }): string {
  return x.pct === 100 ? 'Full tuition (100%)' : `Partial (${x.pct}%)`;
}

