import { ENDPOINTS, httpClient, type PaginatedResponse } from '@/core/api';
import type {
  AssignFacilitatorCohortPayload,
  AssignStudentEnrolmentPayload,
  CreateStaffPayload,
  CreateStudentPayload,
  FacilitatorItem,
  FacilitatorsListParams,
  InviteFacilitatorPayload,
  RoleOptionItem,
  SetStaffRolesPayload,
  StaffListParams,
  StaffMemberItem,
  StudentItem,
  StudentsListParams,
  UpdateStaffPayload,
} from '@/core/api/people.types';

function toQueryString(entries: Record<string, string | number | undefined>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(entries)) {
    if (v !== undefined && v !== '') qs.set(k, String(v));
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export const peopleService = {
  listStudents(params?: StudentsListParams): Promise<PaginatedResponse<StudentItem>> {
    const query = toQueryString({
      page: params?.page ?? 1,
      per_page: params?.per_page ?? 15,
      q: params?.q,
      'filter[status]': params?.status,
      'filter[programme_id]': params?.programme_id,
      'filter[cohort_id]': params?.cohort_id,
      sort: params?.sort ?? '-created_at',
    });
    return httpClient.getRaw<PaginatedResponse<StudentItem>>(
      `${ENDPOINTS.admin.students.list}${query}`,
    );
  },

  getStudent(id: string): Promise<StudentItem> {
    return httpClient.get<StudentItem>(ENDPOINTS.admin.students.detail(id));
  },

  createStudent(payload: CreateStudentPayload): Promise<StudentItem> {
    return httpClient.post<StudentItem>(ENDPOINTS.admin.students.create, payload);
  },

  assignStudentEnrolment(
    studentId: string,
    payload: AssignStudentEnrolmentPayload,
  ): Promise<unknown> {
    return httpClient.post(ENDPOINTS.admin.students.enrolments(studentId), payload);
  },

  resetStudentPassword(studentId: string): Promise<unknown> {
    return httpClient.post(ENDPOINTS.admin.students.resetPassword(studentId), {});
  },

  deactivateStudent(studentId: string): Promise<StudentItem> {
    return httpClient.post<StudentItem>(ENDPOINTS.admin.students.deactivate(studentId), {});
  },

  activateStudent(studentId: string): Promise<StudentItem> {
    return httpClient.post<StudentItem>(ENDPOINTS.admin.students.activate(studentId), {});
  },

  /* ===== Facilitators ===== */

  listFacilitators(
    params?: FacilitatorsListParams,
  ): Promise<PaginatedResponse<FacilitatorItem>> {
    const query = toQueryString({
      page: params?.page ?? 1,
      per_page: params?.per_page ?? 15,
      q: params?.q,
      'filter[cohort_id]': params?.cohort_id,
      'filter[is_active]':
        params?.is_active !== undefined ? String(params.is_active) : undefined,
      sort: params?.sort ?? 'name',
    });
    return httpClient.getRaw<PaginatedResponse<FacilitatorItem>>(
      `${ENDPOINTS.admin.facilitators.list}${query}`,
    );
  },

  getFacilitator(id: string): Promise<FacilitatorItem> {
    return httpClient.get<FacilitatorItem>(ENDPOINTS.admin.facilitators.detail(id));
  },

  inviteFacilitator(payload: InviteFacilitatorPayload): Promise<FacilitatorItem> {
    return httpClient.post<FacilitatorItem>(ENDPOINTS.admin.facilitators.invite, payload);
  },

  assignFacilitatorToCohort(
    facilitatorId: string,
    payload: AssignFacilitatorCohortPayload,
  ): Promise<unknown> {
    return httpClient.post(ENDPOINTS.admin.facilitators.assignments(facilitatorId), payload);
  },

  resendFacilitatorInvite(facilitatorId: string): Promise<unknown> {
    return httpClient.post(ENDPOINTS.admin.facilitators.resendInvite(facilitatorId), {});
  },

  deactivateFacilitator(facilitatorId: string): Promise<FacilitatorItem> {
    return httpClient.post<FacilitatorItem>(
      ENDPOINTS.admin.facilitators.deactivate(facilitatorId),
      {},
    );
  },

  activateFacilitator(facilitatorId: string): Promise<FacilitatorItem> {
    return httpClient.post<FacilitatorItem>(
      ENDPOINTS.admin.facilitators.activate(facilitatorId),
      {},
    );
  },

  /* ===== Staff ===== */

  listRoles(): Promise<PaginatedResponse<RoleOptionItem>> {
    return httpClient.getRaw<PaginatedResponse<RoleOptionItem>>(
      `${ENDPOINTS.admin.roles.list}?page=1&per_page=100&sort=name`,
    );
  },

  listStaff(params?: StaffListParams): Promise<PaginatedResponse<StaffMemberItem>> {
    const query = toQueryString({
      page: params?.page ?? 1,
      per_page: params?.per_page ?? 15,
      q: params?.q,
      'filter[role]': params?.role,
      'filter[is_active]':
        params?.is_active !== undefined ? String(params.is_active) : undefined,
      sort: params?.sort ?? 'name',
    });
    return httpClient.getRaw<PaginatedResponse<StaffMemberItem>>(
      `${ENDPOINTS.admin.staff.list}${query}`,
    );
  },

  getStaffMember(id: string): Promise<StaffMemberItem> {
    return httpClient.get<StaffMemberItem>(ENDPOINTS.admin.staff.detail(id));
  },

  createStaff(payload: CreateStaffPayload): Promise<StaffMemberItem> {
    return httpClient.post<StaffMemberItem>(ENDPOINTS.admin.staff.create, payload);
  },

  updateStaff(id: string, payload: UpdateStaffPayload): Promise<StaffMemberItem> {
    return httpClient.patch<StaffMemberItem>(ENDPOINTS.admin.staff.update(id), payload);
  },

  setStaffRoles(id: string, payload: SetStaffRolesPayload): Promise<StaffMemberItem> {
    return httpClient.put<StaffMemberItem>(ENDPOINTS.admin.staff.setRoles(id), payload);
  },

  resendStaffInvite(id: string): Promise<unknown> {
    return httpClient.post(ENDPOINTS.admin.staff.resendInvite(id), {});
  },

  deactivateStaff(id: string): Promise<StaffMemberItem> {
    return httpClient.post<StaffMemberItem>(ENDPOINTS.admin.staff.deactivate(id), {});
  },

  activateStaff(id: string): Promise<StaffMemberItem> {
    return httpClient.post<StaffMemberItem>(ENDPOINTS.admin.staff.activate(id), {});
  },

  deleteStaff(id: string): Promise<unknown> {
    return httpClient.delete(ENDPOINTS.admin.staff.delete(id));
  },
};
