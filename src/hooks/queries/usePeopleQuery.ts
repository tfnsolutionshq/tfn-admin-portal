import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AssignFacilitatorCohortPayload,
  AssignStudentEnrolmentPayload,
  CreateStaffPayload,
  CreateStudentPayload,
  FacilitatorsListParams,
  InviteFacilitatorPayload,
  SetStaffRolesPayload,
  StaffListParams,
  StudentsListParams,
  UpdateStaffPayload,
} from '@/core/api/people.types';
import { queryKeys } from '@/core/query';
import { peopleService } from '@/services/people.service';

function invalidateStudentCaches(qc: ReturnType<typeof useQueryClient>, id?: string) {
  if (id) {
    qc.invalidateQueries({ queryKey: queryKeys.admin.students.detail(id) });
  }
  qc.invalidateQueries({ queryKey: queryKeys.admin.students.all });
  qc.invalidateQueries({ queryKey: queryKeys.admin.cohorts.all });
  qc.invalidateQueries({ queryKey: queryKeys.admin.admissions.all });
  qc.invalidateQueries({ queryKey: queryKeys.admin.dashboard() });
}

export function useStudentsListQuery(params?: StudentsListParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.students.list(params as Record<string, unknown> | undefined),
    queryFn: () => peopleService.listStudents(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useStudentDetailQuery(id: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.students.detail(id),
    queryFn: () => peopleService.getStudent(id),
    enabled: enabled && Boolean(id),
  });
}

export function useCreateStudentMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateStudentPayload) => peopleService.createStudent(payload),
    onSuccess: () => invalidateStudentCaches(qc),
  });
}

export function useAssignStudentEnrolmentMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      studentId,
      payload,
    }: {
      studentId: string;
      payload: AssignStudentEnrolmentPayload;
    }) => peopleService.assignStudentEnrolment(studentId, payload),
    onSuccess: (_data, vars) => invalidateStudentCaches(qc, vars.studentId),
  });
}

export function useResetStudentPasswordMutation() {
  return useMutation({
    mutationFn: (studentId: string) => peopleService.resetStudentPassword(studentId),
  });
}

export function useDeactivateStudentMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (studentId: string) => peopleService.deactivateStudent(studentId),
    onSuccess: (_data, studentId) => invalidateStudentCaches(qc, studentId),
  });
}

export function useActivateStudentMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (studentId: string) => peopleService.activateStudent(studentId),
    onSuccess: (_data, studentId) => invalidateStudentCaches(qc, studentId),
  });
}

/* ===== Facilitators ===== */

function invalidateFacilitatorCaches(qc: ReturnType<typeof useQueryClient>, id?: string) {
  if (id) {
    qc.invalidateQueries({ queryKey: queryKeys.admin.facilitators.detail(id) });
  }
  qc.invalidateQueries({ queryKey: queryKeys.admin.facilitators.all });
  qc.invalidateQueries({ queryKey: queryKeys.admin.cohorts.all });
  qc.invalidateQueries({ queryKey: queryKeys.admin.dashboard() });
}

export function useFacilitatorsListQuery(params?: FacilitatorsListParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.facilitators.list(params as Record<string, unknown> | undefined),
    queryFn: () => peopleService.listFacilitators(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useFacilitatorDetailQuery(id: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.facilitators.detail(id),
    queryFn: () => peopleService.getFacilitator(id),
    enabled: enabled && Boolean(id),
  });
}

export function useInviteFacilitatorMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: InviteFacilitatorPayload) =>
      peopleService.inviteFacilitator(payload),
    onSuccess: () => invalidateFacilitatorCaches(qc),
  });
}

export function useAssignFacilitatorToCohortMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      facilitatorId,
      payload,
    }: {
      facilitatorId: string;
      payload: AssignFacilitatorCohortPayload;
    }) => peopleService.assignFacilitatorToCohort(facilitatorId, payload),
    onSuccess: (_data, vars) => {
      invalidateFacilitatorCaches(qc, vars.facilitatorId);
      qc.invalidateQueries({ queryKey: queryKeys.admin.cohorts.detail(vars.payload.cohort_id) });
    },
  });
}

export function useResendFacilitatorInviteMutation() {
  return useMutation({
    mutationFn: (facilitatorId: string) =>
      peopleService.resendFacilitatorInvite(facilitatorId),
  });
}

export function useDeactivateFacilitatorMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (facilitatorId: string) => peopleService.deactivateFacilitator(facilitatorId),
    onSuccess: (_data, id) => invalidateFacilitatorCaches(qc, id),
  });
}

export function useActivateFacilitatorMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (facilitatorId: string) => peopleService.activateFacilitator(facilitatorId),
    onSuccess: (_data, id) => invalidateFacilitatorCaches(qc, id),
  });
}

/* ===== Staff ===== */

function invalidateStaffCaches(qc: ReturnType<typeof useQueryClient>, id?: string) {
  if (id) {
    qc.invalidateQueries({ queryKey: queryKeys.admin.staff.detail(id) });
  }
  qc.invalidateQueries({ queryKey: queryKeys.admin.staff.all });
}

export function useRoleOptionsQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.roles.list({ per_page: 100, sort: 'name' }),
    queryFn: () => peopleService.listRoles(),
    enabled,
  });
}

export function useStaffListQuery(params?: StaffListParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.staff.list(params as Record<string, unknown> | undefined),
    queryFn: () => peopleService.listStaff(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useStaffDetailQuery(id: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.staff.detail(id),
    queryFn: () => peopleService.getStaffMember(id),
    enabled: enabled && Boolean(id),
  });
}

export function useCreateStaffMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateStaffPayload) => peopleService.createStaff(payload),
    onSuccess: () => invalidateStaffCaches(qc),
  });
}

export function useUpdateStaffMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateStaffPayload }) =>
      peopleService.updateStaff(id, payload),
    onSuccess: (_data, vars) => invalidateStaffCaches(qc, vars.id),
  });
}

export function useSetStaffRolesMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: SetStaffRolesPayload }) =>
      peopleService.setStaffRoles(id, payload),
    onSuccess: (_data, vars) => invalidateStaffCaches(qc, vars.id),
  });
}

export function useResendStaffInviteMutation() {
  return useMutation({
    mutationFn: (id: string) => peopleService.resendStaffInvite(id),
  });
}

export function useDeactivateStaffMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => peopleService.deactivateStaff(id),
    onSuccess: (_data, id) => invalidateStaffCaches(qc, id),
  });
}

export function useActivateStaffMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => peopleService.activateStaff(id),
    onSuccess: (_data, id) => invalidateStaffCaches(qc, id),
  });
}

export function useDeleteStaffMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => peopleService.deleteStaff(id),
    onSuccess: (_data, id) => {
      qc.removeQueries({ queryKey: queryKeys.admin.staff.detail(id) });
      invalidateStaffCaches(qc);
    },
  });
}
