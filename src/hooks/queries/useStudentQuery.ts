import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  StudentNotificationPreferences,
  StudentPostType,
  UpdateStudentProfilePayload,
} from '@/core/api/student.types';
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

export function useStudentScheduleQuery(page = 1) {
  return useQuery({
    queryKey: queryKeys.student.schedule(page),
    queryFn: () => studentService.listSchedule(page),
    placeholderData: keepPreviousData,
    staleTime: STATUS_STALE_MS,
  });
}

export function useStudentPastScheduleQuery() {
  return useQuery({
    queryKey: queryKeys.student.pastSchedule(),
    queryFn: () => studentService.listPastSchedule(),
    staleTime: STATUS_STALE_MS,
  });
}

export function useStudentLeaderboardQuery() {
  return useQuery({
    queryKey: queryKeys.student.leaderboard(),
    queryFn: () => studentService.getLeaderboard(),
    staleTime: STATUS_STALE_MS,
  });
}

export function useLeaderboardVisibilityMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (visible: boolean) => studentService.setLeaderboardVisible(visible),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.student.leaderboard() }),
  });
}

export function useNotificationPreferencesQuery() {
  return useQuery({
    queryKey: queryKeys.student.notificationPreferences(),
    queryFn: () => studentService.getNotificationPreferences(),
  });
}

export function useUpdateNotificationPreferencesMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: StudentNotificationPreferences) =>
      studentService.updateNotificationPreferences(payload),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: queryKeys.student.notificationPreferences() }),
  });
}

export function useStudentCurriculumQuery(slug: string) {
  return useQuery({
    queryKey: queryKeys.student.curriculum(slug),
    queryFn: () => studentService.getCurriculum(slug),
  });
}

export function useStudentPostsQuery(page = 1) {
  return useQuery({
    queryKey: queryKeys.student.posts.list(page),
    queryFn: () => studentService.listPosts(page),
    placeholderData: keepPreviousData,
    staleTime: STATUS_STALE_MS,
  });
}

export function useStudentRepliesQuery(postId: string, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.student.posts.replies(postId),
    queryFn: () => studentService.listReplies(postId),
    enabled,
    staleTime: STATUS_STALE_MS,
  });
}

/** Runs a classroom action, then refreshes posts and replies. */
function usePostMutation<TInput>(action: (input: TInput) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: action,
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.student.posts.all }),
  });
}

export function useCreateStudentPostMutation() {
  return usePostMutation((input: { type: StudentPostType; body: string }) =>
    studentService.createPost(input),
  );
}

export function useDeleteStudentPostMutation() {
  return usePostMutation((id: string) => studentService.deletePost(id));
}

export function useCreateStudentReplyMutation() {
  return usePostMutation((input: { postId: string; body: string }) =>
    studentService.createReply(input.postId, input.body),
  );
}

export function useLikeStudentPostMutation() {
  return usePostMutation((input: { postId: string; liked: boolean }) =>
    studentService.setPostLiked(input.postId, input.liked),
  );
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
