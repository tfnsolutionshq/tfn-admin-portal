import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  ActivityLogParams,
  AdminReportResponse,
  NotificationParams,
  ReportName,
  ReportParams,
} from '@/core/api/general.types';
import { queryKeys } from '@/core/query';
import { generalService } from '@/services/general.service';

export function useAdminDashboardQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.dashboard(),
    queryFn: () => generalService.getDashboard(),
    enabled,
  });
}

export function useAdminReportQuery<T = AdminReportResponse>(
  reportName: ReportName,
  params?: ReportParams,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.admin.reports.detail(
      reportName,
      params as Record<string, unknown> | undefined,
    ),
    queryFn: () => generalService.getReport<T>(reportName, params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useNotificationsQuery(params?: NotificationParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.notifications.list(
      params as Record<string, unknown> | undefined,
    ),
    queryFn: () => generalService.listNotifications(params),
    enabled,
    refetchInterval: 60_000,
  });
}

export function useMarkNotificationReadMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => generalService.markNotificationRead(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.notifications.all });
    },
  });
}

export function useMarkAllNotificationsReadMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => generalService.markAllNotificationsRead(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.notifications.all });
    },
  });
}

export function useActivityLogQuery(params?: ActivityLogParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.activity.list(
      params as Record<string, unknown> | undefined,
    ),
    queryFn: () => generalService.listActivity(params),
    enabled,
    placeholderData: keepPreviousData,
  });
}
