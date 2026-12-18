export type ReportName =
  | 'conversion'
  | 'completion'
  | 'attendance'
  | 'hub-occupancy'
  | 'admissions-funnel'
  | 'revenue'
  | 'applicant-sources'
  | 'learners-by-programme'
  | 'cohort-health';

export interface ReportParams {
  from?: string;
  to?: string;
}

export type ActivityKind =
  | 'request'
  | 'payment'
  | 'admissions'
  | 'cohort'
  | 'people'
  | 'certificate'
  | 'hub'
  | 'cms'
  | 'classroom'
  | 'system';

export const ACTIVITY_KINDS: ActivityKind[] = [
  'request',
  'payment',
  'admissions',
  'cohort',
  'people',
  'certificate',
  'hub',
  'cms',
  'classroom',
  'system',
];

export interface ActivityLogParams {
  page?: number;
  per_page?: number;
  q?: string;
  kind?: string;
  actor_id?: string;
  action?: string;
  from?: string;
  to?: string;
  sort?: string;
}

export interface ActivityLogActor {
  id?: string;
  name?: string;
  email?: string;
}

export interface ActivityLogItem {
  id: string;
  kind?: string;
  action?: string;
  description?: string;
  text?: string;
  message?: string;
  summary?: string;
  actor?: ActivityLogActor | string | null;
  actor_name?: string;
  user?: ActivityLogActor | null;
  icon?: string;
  created_at: string;
  metadata?: Record<string, unknown>;
}

export interface NotificationParams {
  page?: number;
  per_page?: number;
  q?: string;
  read?: boolean;
  type?: string;
  sort?: string;
}

export interface NotificationItem {
  id: string;
  type?: string;
  title?: string;
  message?: string;
  body?: string;
  icon?: string;
  url?: string;
  data?: Record<string, unknown>;
  read_at?: string | null;
  is_read?: boolean;
  created_at: string;
}

/**
 * Admin Dashboard response blocks are permission-gated by the backend:
 * each block appears only if the authenticated staff user holds its permission.
 */
export type AdminDashboardResponse = Record<string, unknown>;

export type AdminReportResponse = Record<string, unknown> | unknown[];
