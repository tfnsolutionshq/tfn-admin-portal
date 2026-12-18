export function formatNairaInput(val: string): string {
  const clean = val.replace(/[^0-9.]/g, '');
  const parts = clean.split('.');
  const intPart = parts[0] ? parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') : '';
  return parts.length > 1 ? `${intPart}.${parts[1].slice(0, 2)}` : intPart;
}

export function toDecimalString(val: string): string | undefined {
  const clean = val.replace(/,/g, '').trim();
  if (!clean) return undefined;
  const n = Number(clean);
  if (!Number.isFinite(n) || n < 0) return undefined;
  return n.toFixed(2);
}

export const RATE_PLANS: { key: 'hourly' | 'daily' | 'monthly' | 'annual'; label: string }[] = [
  { key: 'hourly', label: 'Per hour' },
  { key: 'daily', label: 'Per day' },
  { key: 'monthly', label: 'Per month' },
  { key: 'annual', label: 'Per year' },
];

/** Features plus anything typed but not yet added with the Add button. */
export function withDraftFeature(features: string[], draft: string): string[] {
  const trimmed = draft.trim();
  if (!trimmed || features.some((f) => f.toLowerCase() === trimmed.toLowerCase())) return features;
  return [...features, trimmed];
}
