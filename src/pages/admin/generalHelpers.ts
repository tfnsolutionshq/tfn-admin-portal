import type { ActivityLogItem, NotificationItem } from '@/core/api/general.types';

const KIND_ICON_MAP: Record<string, string> = {
  request: 'inbox',
  inbox: 'inbox',
  payment: 'wallet',
  finance: 'wallet',
  admissions: 'user-check',
  cohort: 'layers',
  people: 'users',
  staff: 'users',
  certificate: 'badge-check',
  certificates: 'badge-check',
  hub: 'door-closed',
  cms: 'newspaper',
  website: 'newspaper',
  classroom: 'message-square',
  system: 'settings',
  auth: 'lock',
};

export function iconForKind(kind?: string, fallback = 'activity'): string {
  if (!kind) return fallback;
  const k = kind.toLowerCase();
  if (KIND_ICON_MAP[k]) return KIND_ICON_MAP[k];
  for (const [key, ic] of Object.entries(KIND_ICON_MAP)) {
    if (k.includes(key)) return ic;
  }
  return fallback;
}

export function activityActorName(item: ActivityLogItem): string {
  if (typeof item.actor === 'string' && item.actor.trim()) return item.actor;
  if (item.actor && typeof item.actor === 'object' && item.actor.name) return item.actor.name;
  if (item.actor_name) return item.actor_name;
  if (item.user?.name) return item.user.name;
  return 'System';
}

export function activityText(item: ActivityLogItem): string {
  return (
    item.description ||
    item.text ||
    item.message ||
    item.summary ||
    item.action?.replace(/[._-]+/g, ' ') ||
    'performed an action'
  );
}

export function safeDate(val: unknown): Date {
  if (val instanceof Date) return val;
  if (typeof val === 'string' || typeof val === 'number') {
    const d = new Date(val);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return new Date();
}

export function isNotificationRead(n: NotificationItem): boolean {
  if (typeof n.is_read === 'boolean') return n.is_read;
  return Boolean(n.read_at);
}

export function notificationText(n: NotificationItem): string {
  const data = n.data || {};
  return (
    n.title ||
    n.message ||
    n.body ||
    (typeof data.title === 'string' ? data.title : '') ||
    (typeof data.message === 'string' ? data.message : '') ||
    (typeof data.body === 'string' ? data.body : '') ||
    n.type?.replace(/[._-]+/g, ' ') ||
    'New notification'
  );
}

export function asRecord(v: unknown): Record<string, unknown> | undefined {
  return v && typeof v === 'object' && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : undefined;
}

export function asArray<T = Record<string, unknown>>(v: unknown): T[] {
  return Array.isArray(v) ? (v as T[]) : [];
}

export function pickNum(obj: Record<string, unknown> | undefined, keys: string[], fallback = 0): number {
  if (!obj) return fallback;
  for (const k of keys) {
    const val = obj[k];
    if (typeof val === 'number' && !Number.isNaN(val)) return val;
    if (typeof val === 'string' && val.trim() !== '' && !Number.isNaN(Number(val))) {
      return Number(val);
    }
  }
  return fallback;
}

export function pickStr(obj: Record<string, unknown> | undefined, keys: string[], fallback = ''): string {
  if (!obj) return fallback;
  for (const k of keys) {
    const val = obj[k];
    if (typeof val === 'string' && val.trim() !== '') return val;
  }
  return fallback;
}
