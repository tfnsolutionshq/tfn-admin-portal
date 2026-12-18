import { ENDPOINTS, httpClient, type PaginatedResponse } from '@/core/api';
import type {
  AssignFacilitatorPayload,
  ClassroomPostItem,
  ClassroomPostsParams,
  CohortItem,
  CohortListParams,
  CohortMemberItem,
  CohortMembersParams,
  CohortSessionItem,
  CohortSessionsParams,
  CreateClassroomPostInput,
  CreateCohortPayload,
  CreateSessionPayload,
  FacilitatorOptionItem,
  ProgrammeOptionItem,
  RecordAttendancePayload,
  UpdateCohortPayload,
  UpdateSessionPayload,
} from '@/core/api/cohorts.types';

function toQueryString(entries: Record<string, string | number | undefined>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(entries)) {
    if (v !== undefined && v !== '') qs.set(k, String(v));
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export const cohortsService = {
  list(params?: CohortListParams): Promise<PaginatedResponse<CohortItem>> {
    const query = toQueryString({
      page: params?.page ?? 1,
      per_page: params?.per_page ?? 15,
      q: params?.q,
      'filter[programme_id]': params?.programme_id,
      'filter[status]': params?.status,
      'filter[mode]': params?.mode,
      'filter[starts_from]': params?.starts_from,
      'filter[starts_to]': params?.starts_to,
      sort: params?.sort,
    });
    return httpClient.getRaw<PaginatedResponse<CohortItem>>(
      `${ENDPOINTS.admin.cohorts.list}${query}`,
    );
  },

  get(id: string): Promise<CohortItem> {
    return httpClient.get<CohortItem>(ENDPOINTS.admin.cohorts.detail(id));
  },

  create(payload: CreateCohortPayload): Promise<CohortItem> {
    return httpClient.post<CohortItem>(ENDPOINTS.admin.cohorts.create, payload);
  },

  update(id: string, payload: UpdateCohortPayload): Promise<CohortItem> {
    return httpClient.patch<CohortItem>(ENDPOINTS.admin.cohorts.update(id), payload);
  },

  open(id: string): Promise<CohortItem> {
    return httpClient.post<CohortItem>(ENDPOINTS.admin.cohorts.open(id), {});
  },

  close(id: string): Promise<CohortItem> {
    return httpClient.post<CohortItem>(ENDPOINTS.admin.cohorts.close(id), {});
  },

  start(id: string): Promise<CohortItem> {
    return httpClient.post<CohortItem>(ENDPOINTS.admin.cohorts.start(id), {});
  },

  complete(id: string): Promise<CohortItem> {
    return httpClient.post<CohortItem>(ENDPOINTS.admin.cohorts.complete(id), {});
  },

  remove(id: string): Promise<unknown> {
    return httpClient.delete(ENDPOINTS.admin.cohorts.delete(id));
  },

  listProgrammes(params?: {
    per_page?: number;
    status?: string;
    sort?: string;
  }): Promise<PaginatedResponse<ProgrammeOptionItem>> {
    const query = toQueryString({
      page: 1,
      per_page: params?.per_page ?? 100,
      'filter[status]': params?.status,
      sort: params?.sort ?? 'name',
    });
    return httpClient.getRaw<PaginatedResponse<ProgrammeOptionItem>>(
      `${ENDPOINTS.admin.programmes.list}${query}`,
    );
  },

  listFacilitators(params?: {
    per_page?: number;
    is_active?: boolean;
    sort?: string;
  }): Promise<PaginatedResponse<FacilitatorOptionItem>> {
    const query = toQueryString({
      page: 1,
      per_page: params?.per_page ?? 100,
      'filter[is_active]':
        params?.is_active !== undefined ? String(params.is_active) : 'true',
      sort: params?.sort ?? 'name',
    });
    return httpClient.getRaw<PaginatedResponse<FacilitatorOptionItem>>(
      `${ENDPOINTS.admin.facilitators.list}${query}`,
    );
  },

  assignFacilitator(cohortId: string, payload: AssignFacilitatorPayload): Promise<unknown> {
    return httpClient.post(ENDPOINTS.admin.cohorts.assignFacilitator(cohortId), payload);
  },

  unassignFacilitator(cohortId: string, userId: string): Promise<unknown> {
    return httpClient.delete(ENDPOINTS.admin.cohorts.unassignFacilitator(cohortId, userId));
  },

  listMembers(
    cohortId: string,
    params?: CohortMembersParams,
  ): Promise<PaginatedResponse<CohortMemberItem>> {
    const query = toQueryString({
      page: params?.page ?? 1,
      per_page: params?.per_page ?? 15,
      q: params?.q,
      'filter[status]': params?.status,
      sort: params?.sort,
    });
    return httpClient.getRaw<PaginatedResponse<CohortMemberItem>>(
      `${ENDPOINTS.admin.cohorts.members(cohortId)}${query}`,
    );
  },

  moveMember(cohortId: string, enrolmentId: string, targetCohortId: string): Promise<unknown> {
    return httpClient.post(ENDPOINTS.admin.cohorts.moveMember(cohortId, enrolmentId), {
      target_cohort_id: targetCohortId,
    });
  },

  listSessions(
    cohortId: string,
    params?: CohortSessionsParams,
  ): Promise<PaginatedResponse<CohortSessionItem>> {
    const query = toQueryString({
      page: params?.page ?? 1,
      per_page: params?.per_page ?? 15,
      q: params?.q,
      'filter[mode]': params?.mode,
      'filter[from]': params?.from,
      'filter[to]': params?.to,
      sort: params?.sort ?? 'starts_at',
    });
    return httpClient.getRaw<PaginatedResponse<CohortSessionItem>>(
      `${ENDPOINTS.admin.cohorts.sessions(cohortId)}${query}`,
    );
  },

  getSession(cohortId: string, sessionId: string): Promise<CohortSessionItem> {
    return httpClient.get<CohortSessionItem>(
      ENDPOINTS.admin.cohorts.sessionDetail(cohortId, sessionId),
    );
  },

  createSession(cohortId: string, payload: CreateSessionPayload): Promise<CohortSessionItem> {
    return httpClient.post<CohortSessionItem>(ENDPOINTS.admin.cohorts.sessions(cohortId), payload);
  },

  updateSession(
    cohortId: string,
    sessionId: string,
    payload: UpdateSessionPayload,
  ): Promise<CohortSessionItem> {
    return httpClient.patch<CohortSessionItem>(
      ENDPOINTS.admin.cohorts.sessionDetail(cohortId, sessionId),
      payload,
    );
  },

  recordAttendance(
    cohortId: string,
    sessionId: string,
    payload: RecordAttendancePayload,
  ): Promise<unknown> {
    return httpClient.put(
      ENDPOINTS.admin.cohorts.sessionAttendance(cohortId, sessionId),
      payload,
    );
  },

  deleteSession(cohortId: string, sessionId: string): Promise<unknown> {
    return httpClient.delete(ENDPOINTS.admin.cohorts.sessionDetail(cohortId, sessionId));
  },

  listClassroomPosts(
    cohortId: string,
    params?: ClassroomPostsParams,
  ): Promise<PaginatedResponse<ClassroomPostItem>> {
    const query = toQueryString({
      page: params?.page ?? 1,
      per_page: params?.per_page ?? 15,
      q: params?.q,
      'filter[type]': params?.type,
      'filter[parent_id]': params?.parent_id,
      'filter[replies]': params?.replies !== undefined ? String(params.replies) : undefined,
      'filter[pinned]': params?.pinned !== undefined ? String(params.pinned) : undefined,
      'filter[removed]': params?.removed !== undefined ? String(params.removed) : undefined,
      sort: params?.sort ?? '-created_at',
    });
    return httpClient.getRaw<PaginatedResponse<ClassroomPostItem>>(
      `${ENDPOINTS.admin.cohorts.classroomPosts(cohortId)}${query}`,
    );
  },

  createClassroomPost(
    cohortId: string,
    input: CreateClassroomPostInput,
  ): Promise<ClassroomPostItem> {
    const url = ENDPOINTS.admin.cohorts.classroomPosts(cohortId);
    if (input.attachment) {
      const fd = new FormData();
      if (input.parent_id) {
        fd.append('parent_id', input.parent_id);
      } else if (input.type) {
        fd.append('type', input.type);
      }
      fd.append('body', input.body);
      fd.append('attachment', input.attachment);
      return httpClient.postForm<ClassroomPostItem>(url, fd);
    }
    const payload: Record<string, string> = { body: input.body };
    if (input.parent_id) {
      payload.parent_id = input.parent_id;
    } else if (input.type) {
      payload.type = input.type;
    }
    return httpClient.post<ClassroomPostItem>(url, payload);
  },

  pinClassroomPost(cohortId: string, postId: string): Promise<ClassroomPostItem> {
    return httpClient.post<ClassroomPostItem>(
      ENDPOINTS.admin.cohorts.classroomPostPin(cohortId, postId),
      {},
    );
  },

  unpinClassroomPost(cohortId: string, postId: string): Promise<ClassroomPostItem> {
    return httpClient.post<ClassroomPostItem>(
      ENDPOINTS.admin.cohorts.classroomPostUnpin(cohortId, postId),
      {},
    );
  },

  likeClassroomPost(cohortId: string, postId: string): Promise<unknown> {
    return httpClient.post(
      ENDPOINTS.admin.cohorts.classroomPostLike(cohortId, postId),
      {},
    );
  },

  removeClassroomPost(cohortId: string, postId: string, reason?: string): Promise<unknown> {
    return httpClient.delete(
      ENDPOINTS.admin.cohorts.classroomPostDetail(cohortId, postId),
      reason ? { reason } : undefined,
    );
  },
};
