import { ENDPOINTS, httpClient, type PaginatedResponse } from '@/core/api';
import type {
  ActivityLogItem,
  ActivityLogParams,
  AdminDashboardResponse,
  AdminReportResponse,
  NotificationItem,
  NotificationParams,
  ReportName,
  ReportParams,
} from '@/core/api/general.types';

function toQueryString(entries: Record<string, string | number | boolean | undefined>): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(entries)) {
    if (value !== undefined && value !== '') {
      qs.set(key, String(value));
    }
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export const generalService = {
  getDashboard(): Promise<AdminDashboardResponse> {
    return httpClient.get<AdminDashboardResponse>(ENDPOINTS.admin.dashboard);
  },

  getReport<T = AdminReportResponse>(reportName: ReportName, params?: ReportParams): Promise<T> {
    const query = toQueryString({
      from: params?.from,
      to: params?.to,
    });
    return httpClient.get<T>(`${ENDPOINTS.admin.report(reportName)}${query}`);
  },

  listNotifications(params?: NotificationParams): Promise<PaginatedResponse<NotificationItem>> {
    const query = toQueryString({
      page: params?.page ?? 1,
      per_page: params?.per_page ?? 15,
      q: params?.q,
      'filter[read]': params?.read !== undefined ? String(params.read) : undefined,
      'filter[type]': params?.type,
      sort: params?.sort ?? '-created_at',
    });
    return httpClient.getRaw<PaginatedResponse<NotificationItem>>(
      `${ENDPOINTS.admin.notifications.list}${query}`,
    );
  },

  markNotificationRead(id: string): Promise<unknown> {
    return httpClient.post(ENDPOINTS.admin.notifications.markRead(id));
  },

  markAllNotificationsRead(): Promise<unknown> {
    return httpClient.post(ENDPOINTS.admin.notifications.markAllRead);
  },

  listActivity(params?: ActivityLogParams): Promise<PaginatedResponse<ActivityLogItem>> {
    const query = toQueryString({
      page: params?.page ?? 1,
      per_page: params?.per_page ?? 15,
      q: params?.q,
      'filter[kind]': params?.kind,
      'filter[actor_id]': params?.actor_id,
      'filter[action]': params?.action,
      'filter[from]': params?.from,
      'filter[to]': params?.to,
      sort: params?.sort ?? '-created_at',
    });
    return httpClient.getRaw<PaginatedResponse<ActivityLogItem>>(
      `${ENDPOINTS.admin.activity.list}${query}`,
    );
  },
};
