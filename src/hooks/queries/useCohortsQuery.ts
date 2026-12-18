import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AssignFacilitatorPayload,
  ClassroomPostsParams,
  CohortListParams,
  CohortMembersParams,
  CohortSessionsParams,
  CreateClassroomPostInput,
  CreateCohortPayload,
  CreateSessionPayload,
  RecordAttendancePayload,
  UpdateCohortPayload,
  UpdateSessionPayload,
} from '@/core/api/cohorts.types';
import { queryKeys } from '@/core/query';
import { cohortsService } from '@/services/cohorts.service';

export function useCohortsListQuery(params?: CohortListParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.cohorts.list(params as Record<string, unknown> | undefined),
    queryFn: () => cohortsService.list(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useCohortDetailQuery(id: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.cohorts.detail(id),
    queryFn: () => cohortsService.get(id),
    enabled: enabled && Boolean(id),
  });
}

export function useCohortMembersQuery(
  cohortId: string,
  params?: CohortMembersParams,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.admin.cohorts.members(
      cohortId,
      params as Record<string, unknown> | undefined,
    ),
    queryFn: () => cohortsService.listMembers(cohortId, params),
    placeholderData: keepPreviousData,
    enabled: enabled && Boolean(cohortId),
  });
}

export function useCohortSessionsQuery(
  cohortId: string,
  params?: CohortSessionsParams,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.admin.cohorts.sessions(
      cohortId,
      params as Record<string, unknown> | undefined,
    ),
    queryFn: () => cohortsService.listSessions(cohortId, params),
    placeholderData: keepPreviousData,
    enabled: enabled && Boolean(cohortId),
  });
}

export function useCohortSessionDetailQuery(
  cohortId: string,
  sessionId: string,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.admin.cohorts.sessionDetail(cohortId, sessionId),
    queryFn: () => cohortsService.getSession(cohortId, sessionId),
    enabled: enabled && Boolean(cohortId) && Boolean(sessionId),
  });
}

export function useClassroomPostsQuery(
  cohortId: string,
  params?: ClassroomPostsParams,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.admin.cohorts.classroomPosts(
      cohortId,
      params as Record<string, unknown> | undefined,
    ),
    queryFn: () => cohortsService.listClassroomPosts(cohortId, params),
    placeholderData: keepPreviousData,
    enabled: enabled && Boolean(cohortId),
  });
}

export function useProgrammeOptionsQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.programmes.list({ per_page: 100, sort: 'name' }),
    queryFn: () => cohortsService.listProgrammes({ per_page: 100, sort: 'name' }),
    enabled,
  });
}

export function useFacilitatorOptionsQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.facilitators.list({ per_page: 100, is_active: true, sort: 'name' }),
    queryFn: () => cohortsService.listFacilitators({ per_page: 100, is_active: true, sort: 'name' }),
    enabled,
  });
}

function invalidateCohortCaches(qc: ReturnType<typeof useQueryClient>, id?: string) {
  if (id) {
    qc.invalidateQueries({ queryKey: queryKeys.admin.cohorts.detail(id) });
  }
  qc.invalidateQueries({ queryKey: queryKeys.admin.cohorts.all });
  qc.invalidateQueries({ queryKey: queryKeys.admin.admissions.all });
  qc.invalidateQueries({ queryKey: queryKeys.admin.dashboard() });
}

export function useCreateCohortMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateCohortPayload) => cohortsService.create(payload),
    onSuccess: () => invalidateCohortCaches(qc),
  });
}

export function useUpdateCohortMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateCohortPayload }) =>
      cohortsService.update(id, payload),
    onSuccess: (_data, vars) => invalidateCohortCaches(qc, vars.id),
  });
}

export function useOpenCohortMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cohortsService.open(id),
    onSuccess: (_data, id) => invalidateCohortCaches(qc, id),
  });
}

export function useCloseCohortMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cohortsService.close(id),
    onSuccess: (_data, id) => invalidateCohortCaches(qc, id),
  });
}

export function useStartCohortMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cohortsService.start(id),
    onSuccess: (_data, id) => invalidateCohortCaches(qc, id),
  });
}

export function useCompleteCohortMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cohortsService.complete(id),
    onSuccess: (_data, id) => invalidateCohortCaches(qc, id),
  });
}

export function useDeleteCohortMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cohortsService.remove(id),
    onSuccess: (_data, id) => {
      qc.removeQueries({ queryKey: queryKeys.admin.cohorts.detail(id) });
      invalidateCohortCaches(qc);
    },
  });
}

export function useAssignFacilitatorMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      cohortId,
      payload,
    }: {
      cohortId: string;
      payload: AssignFacilitatorPayload;
    }) => cohortsService.assignFacilitator(cohortId, payload),
    onSuccess: (_data, vars) => invalidateCohortCaches(qc, vars.cohortId),
  });
}

export function useUnassignFacilitatorMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ cohortId, userId }: { cohortId: string; userId: string }) =>
      cohortsService.unassignFacilitator(cohortId, userId),
    onSuccess: (_data, vars) => invalidateCohortCaches(qc, vars.cohortId),
  });
}

export function useMoveCohortMemberMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      cohortId,
      enrolmentId,
      targetCohortId,
    }: {
      cohortId: string;
      enrolmentId: string;
      targetCohortId: string;
    }) => cohortsService.moveMember(cohortId, enrolmentId, targetCohortId),
    onSuccess: (_data, vars) => {
      invalidateCohortCaches(qc, vars.cohortId);
      invalidateCohortCaches(qc, vars.targetCohortId);
    },
  });
}

export function useCreateSessionMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ cohortId, payload }: { cohortId: string; payload: CreateSessionPayload }) =>
      cohortsService.createSession(cohortId, payload),
    onSuccess: (_data, vars) => invalidateCohortCaches(qc, vars.cohortId),
  });
}

export function useUpdateSessionMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      cohortId,
      sessionId,
      payload,
    }: {
      cohortId: string;
      sessionId: string;
      payload: UpdateSessionPayload;
    }) => cohortsService.updateSession(cohortId, sessionId, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: queryKeys.admin.cohorts.sessionDetail(vars.cohortId, vars.sessionId),
      });
      invalidateCohortCaches(qc, vars.cohortId);
    },
  });
}

export function useRecordAttendanceMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      cohortId,
      sessionId,
      payload,
    }: {
      cohortId: string;
      sessionId: string;
      payload: RecordAttendancePayload;
    }) => cohortsService.recordAttendance(cohortId, sessionId, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: queryKeys.admin.cohorts.sessionDetail(vars.cohortId, vars.sessionId),
      });
      invalidateCohortCaches(qc, vars.cohortId);
    },
  });
}

export function useDeleteSessionMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ cohortId, sessionId }: { cohortId: string; sessionId: string }) =>
      cohortsService.deleteSession(cohortId, sessionId),
    onSuccess: (_data, vars) => {
      qc.removeQueries({
        queryKey: queryKeys.admin.cohorts.sessionDetail(vars.cohortId, vars.sessionId),
      });
      invalidateCohortCaches(qc, vars.cohortId);
    },
  });
}

export function useCreateClassroomPostMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ cohortId, input }: { cohortId: string; input: CreateClassroomPostInput }) =>
      cohortsService.createClassroomPost(cohortId, input),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.cohorts.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.cohorts.detail(vars.cohortId) });
    },
  });
}

export function usePinClassroomPostMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ cohortId, postId }: { cohortId: string; postId: string }) =>
      cohortsService.pinClassroomPost(cohortId, postId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.cohorts.all });
    },
  });
}

export function useUnpinClassroomPostMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ cohortId, postId }: { cohortId: string; postId: string }) =>
      cohortsService.unpinClassroomPost(cohortId, postId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.cohorts.all });
    },
  });
}

export function useLikeClassroomPostMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ cohortId, postId }: { cohortId: string; postId: string }) =>
      cohortsService.likeClassroomPost(cohortId, postId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.cohorts.all });
    },
  });
}

export function useRemoveClassroomPostMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      cohortId,
      postId,
      reason,
    }: {
      cohortId: string;
      postId: string;
      reason?: string;
    }) => cohortsService.removeClassroomPost(cohortId, postId, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.cohorts.all });
    },
  });
}
