import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AdmissionsListParams,
  CollectCashPayload,
  ScholarshipListParams,
  UpdateScholarshipTestPayload,
  WaitlistListParams,
} from '@/core/api/admissions.types';
import { queryKeys } from '@/core/query';
import { admissionsService } from '@/services/admissions.service';

export function useAllocationQueueQuery(params?: AdmissionsListParams) {
  return useQuery({
    queryKey: queryKeys.admin.admissions.allocationQueue(
      params as Record<string, unknown> | undefined,
    ),
    queryFn: () => admissionsService.listAllocationQueue(params),
    placeholderData: keepPreviousData,
  });
}

export function useAwaitingPaymentQuery(params?: AdmissionsListParams) {
  return useQuery({
    queryKey: queryKeys.admin.admissions.awaitingPayment(
      params as Record<string, unknown> | undefined,
    ),
    queryFn: () => admissionsService.listAwaitingPayment(params),
    placeholderData: keepPreviousData,
  });
}

export function useWaitlistQuery(params?: WaitlistListParams) {
  return useQuery({
    queryKey: queryKeys.admin.waitlist.list(params as Record<string, unknown> | undefined),
    queryFn: () => admissionsService.listWaitlist(params),
    placeholderData: keepPreviousData,
  });
}

export function useCohortOptionsQuery(
  params?: { programme_id?: string; status?: string },
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.admin.cohorts.list(params as Record<string, unknown> | undefined),
    queryFn: () => admissionsService.listCohorts(params),
    enabled,
  });
}

export function useStaffOptionsQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.staff.list({ per_page: 100 }),
    queryFn: () => admissionsService.listStaff(),
    enabled,
  });
}

function useInvalidateAdmissions() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: queryKeys.admin.admissions.all });
    qc.invalidateQueries({ queryKey: queryKeys.admin.cohorts.all });
    qc.invalidateQueries({ queryKey: queryKeys.admin.dashboard() });
  };
}

export function useAllocateMutation() {
  const invalidate = useInvalidateAdmissions();
  return useMutation({
    mutationFn: ({ applicationId, cohortId }: { applicationId: string; cohortId: string }) =>
      admissionsService.allocate(applicationId, cohortId),
    onSuccess: invalidate,
  });
}

export function useReassignCohortMutation() {
  const invalidate = useInvalidateAdmissions();
  return useMutation({
    mutationFn: ({ applicationId, cohortId }: { applicationId: string; cohortId: string }) =>
      admissionsService.reassignCohort(applicationId, cohortId),
    onSuccess: invalidate,
  });
}

export function useSendPaymentReminderMutation() {
  return useMutation({
    mutationFn: (applicationId: string) => admissionsService.sendReminder(applicationId),
  });
}

export function useRenewSeatHoldMutation() {
  const invalidate = useInvalidateAdmissions();
  return useMutation({
    mutationFn: (applicationId: string) => admissionsService.renewHold(applicationId),
    onSuccess: invalidate,
  });
}

export function useCollectCashMutation() {
  const invalidate = useInvalidateAdmissions();
  return useMutation({
    mutationFn: ({
      applicationId,
      payload,
    }: {
      applicationId: string;
      payload: CollectCashPayload;
    }) => admissionsService.collectCash(applicationId, payload),
    onSuccess: invalidate,
  });
}

export function useMarkTransferPaidMutation() {
  const invalidate = useInvalidateAdmissions();
  return useMutation({
    mutationFn: (applicationId: string) => admissionsService.markTransferPaid(applicationId),
    onSuccess: invalidate,
  });
}

export function useScholarshipApplicationsQuery(params?: ScholarshipListParams) {
  return useQuery({
    queryKey: queryKeys.admin.scholarships.list(
      params as Record<string, unknown> | undefined,
    ),
    queryFn: () => admissionsService.listScholarshipApplications(params),
    placeholderData: keepPreviousData,
  });
}

export function useScholarshipDetailQuery(id: string) {
  return useQuery({
    queryKey: queryKeys.admin.scholarships.detail(id),
    queryFn: () => admissionsService.getScholarshipApplication(id),
    enabled: Boolean(id),
  });
}

export function useScholarshipTestSettingsQuery() {
  return useQuery({
    queryKey: queryKeys.admin.scholarships.testSettings(),
    queryFn: () => admissionsService.getScholarshipTestSettings(),
  });
}

function useInvalidateScholarships() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: queryKeys.admin.scholarships.all });
    qc.invalidateQueries({ queryKey: queryKeys.admin.admissions.all });
    qc.invalidateQueries({ queryKey: queryKeys.admin.dashboard() });
  };
}

export function useSendScholarshipTestMutation() {
  const invalidate = useInvalidateScholarships();
  return useMutation({
    mutationFn: (id: string) => admissionsService.sendScholarshipTest(id),
    onSuccess: invalidate,
  });
}

export function useRecordScholarshipScoreMutation() {
  const invalidate = useInvalidateScholarships();
  return useMutation({
    mutationFn: ({ id, score }: { id: string; score: number }) =>
      admissionsService.recordScholarshipScore(id, score),
    onSuccess: invalidate,
  });
}

export function useAwardScholarshipMutation() {
  const invalidate = useInvalidateScholarships();
  return useMutation({
    mutationFn: ({ id, note }: { id: string; note?: string }) =>
      admissionsService.awardScholarship(id, note),
    onSuccess: invalidate,
  });
}

export function useDeclineScholarshipMutation() {
  const invalidate = useInvalidateScholarships();
  return useMutation({
    mutationFn: ({ id, note }: { id: string; note?: string }) =>
      admissionsService.declineScholarship(id, note),
    onSuccess: invalidate,
  });
}

export function useUpdateScholarshipTestMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateScholarshipTestPayload) =>
      admissionsService.updateScholarshipTestSettings(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.scholarships.testSettings() });
    },
  });
}
