import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { UpdateStudentProfilePayload } from '@/core/api/student.types';
import { queryKeys } from '@/core/query';
import { studentService } from '@/services/student.service';

/** Admissions can move a student forward at any time, so status data is kept fresh. */
const STATUS_STALE_MS = 30_000;

export function useStudentDashboardQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.student.dashboard(),
    queryFn: () => studentService.getDashboard(),
    enabled,
    staleTime: STATUS_STALE_MS,
  });
}

export function useStudentProgressQuery() {
  return useQuery({
    queryKey: queryKeys.student.progress(),
    queryFn: () => studentService.getProgress(),
    staleTime: STATUS_STALE_MS,
  });
}

export function useStudentProfileQuery() {
  return useQuery({
    queryKey: queryKeys.student.profile(),
    queryFn: () => studentService.getProfile(),
  });
}

export function useUpdateStudentProfileMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateStudentProfilePayload) => studentService.updateProfile(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.student.profile() });
      qc.invalidateQueries({ queryKey: queryKeys.auth.me() });
    },
  });
}

export function useStudentApplicationsQuery() {
  return useQuery({
    queryKey: queryKeys.student.applications(),
    queryFn: () => studentService.listApplications(),
    staleTime: STATUS_STALE_MS,
  });
}

export function useStudentPaymentsQuery(page = 1) {
  return useQuery({
    queryKey: queryKeys.student.payments(page),
    queryFn: () => studentService.listPayments(page),
    staleTime: STATUS_STALE_MS,
    placeholderData: keepPreviousData,
  });
}

export function useStudentCertificatesQuery(page = 1) {
  return useQuery({
    queryKey: queryKeys.student.certificates(page),
    queryFn: () => studentService.listCertificates(page),
    placeholderData: keepPreviousData,
  });
}

export function useStudentNotificationsQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.student.notifications(),
    queryFn: () => studentService.listNotifications(),
    enabled,
    refetchInterval: 60_000,
  });
}

export function useMarkStudentNotificationReadMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => studentService.markNotificationRead(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.student.notifications() }),
  });
}

export function useMarkAllStudentNotificationsReadMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => studentService.markAllNotificationsRead(),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.student.notifications() }),
  });
}
