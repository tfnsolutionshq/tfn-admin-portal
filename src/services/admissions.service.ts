import { ENDPOINTS, httpClient, type PaginatedResponse } from '@/core/api';
import type {
  AdmissionApplication,
  AdmissionsListParams,
  CohortOptionItem,
  CollectCashPayload,
  ScholarshipApplication,
  ScholarshipListParams,
  ScholarshipTestSettings,
  StaffOptionItem,
  UpdateScholarshipTestPayload,
  WaitlistEntry,
  WaitlistListParams,
} from '@/core/api/admissions.types';

function toQueryString(entries: Record<string, string | number | undefined>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(entries)) {
    if (v !== undefined && v !== '') qs.set(k, String(v));
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export const admissionsService = {
  listAwaitingPayment(
    params?: AdmissionsListParams,
  ): Promise<PaginatedResponse<AdmissionApplication>> {
    const query = toQueryString({
      page: params?.page ?? 1,
      per_page: params?.per_page ?? 15,
      q: params?.q,
      'filter[status]': params?.status,
      'filter[programme_id]': params?.programme_id,
      'filter[cohort_id]': params?.cohort_id,
      sort: params?.sort ?? '-created_at',
    });
    return httpClient.getRaw<PaginatedResponse<AdmissionApplication>>(
      `${ENDPOINTS.admin.admissions.awaitingPayment}${query}`,
    );
  },

  listAllocationQueue(
    params?: AdmissionsListParams,
  ): Promise<PaginatedResponse<AdmissionApplication>> {
    const query = toQueryString({
      page: params?.page ?? 1,
      per_page: params?.per_page ?? 15,
      q: params?.q,
      'filter[status]': params?.status,
      'filter[programme_id]': params?.programme_id,
      'filter[cohort_id]': params?.cohort_id,
      sort: params?.sort ?? '-created_at',
    });
    return httpClient.getRaw<PaginatedResponse<AdmissionApplication>>(
      `${ENDPOINTS.admin.admissions.allocationQueue}${query}`,
    );
  },

  listWaitlist(params?: WaitlistListParams): Promise<PaginatedResponse<WaitlistEntry>> {
    const query = toQueryString({
      page: params?.page ?? 1,
      per_page: params?.per_page ?? 10,
      q: params?.q,
    });
    return httpClient.getRaw<PaginatedResponse<WaitlistEntry>>(
      `${ENDPOINTS.admin.waitlist.list}${query}`,
    );
  },

  /** Every waitlist entry matching the search, fetched page by page. */
  async listAllWaitlist(q?: string): Promise<WaitlistEntry[]> {
    const byId = new Map<string, WaitlistEntry>();
    let page = 1;
    let lastPage = 1;
    do {
      const res = await admissionsService.listWaitlist({ page, per_page: 100, q });
      for (const entry of res.data) byId.set(entry.id, entry);
      lastPage = res.meta?.last_page ?? 1;
      page += 1;
    } while (page <= lastPage);
    return [...byId.values()];
  },

  allocate(applicationId: string, cohortId: string): Promise<unknown> {
    return httpClient.post(ENDPOINTS.admin.admissions.allocate(applicationId), {
      cohort_id: cohortId,
    });
  },

  reassignCohort(applicationId: string, cohortId: string): Promise<unknown> {
    return httpClient.post(ENDPOINTS.admin.admissions.reassignCohort(applicationId), {
      cohort_id: cohortId,
    });
  },

  sendReminder(applicationId: string): Promise<unknown> {
    return httpClient.post(ENDPOINTS.admin.admissions.remind(applicationId));
  },

  renewHold(applicationId: string): Promise<unknown> {
    return httpClient.post(ENDPOINTS.admin.admissions.renewHold(applicationId));
  },

  collectCash(applicationId: string, payload: CollectCashPayload): Promise<unknown> {
    return httpClient.post(ENDPOINTS.admin.admissions.collectCash(applicationId), payload);
  },

  markTransferPaid(applicationId: string): Promise<unknown> {
    return httpClient.post(ENDPOINTS.admin.admissions.markTransferPaid(applicationId));
  },

  listCohorts(params?: {
    programme_id?: string;
    status?: string;
    per_page?: number;
  }): Promise<PaginatedResponse<CohortOptionItem>> {
    const query = toQueryString({
      page: 1,
      per_page: params?.per_page ?? 100,
      'filter[programme_id]': params?.programme_id,
      'filter[status]': params?.status,
      sort: 'name',
    });
    return httpClient.getRaw<PaginatedResponse<CohortOptionItem>>(
      `${ENDPOINTS.admin.cohorts.list}${query}`,
    );
  },

  listStaff(): Promise<PaginatedResponse<StaffOptionItem>> {
    return httpClient.getRaw<PaginatedResponse<StaffOptionItem>>(
      `${ENDPOINTS.admin.staff.list}?page=1&per_page=100`,
    );
  },

  listScholarshipApplications(
    params?: ScholarshipListParams,
  ): Promise<PaginatedResponse<ScholarshipApplication>> {
    const query = toQueryString({
      page: params?.page ?? 1,
      per_page: params?.per_page ?? 15,
      q: params?.q,
      'filter[status]': params?.status,
      'filter[scholarship_id]': params?.scholarship_id,
      'filter[programme_id]': params?.programme_id,
      sort: params?.sort ?? '-created_at',
    });
    return httpClient.getRaw<PaginatedResponse<ScholarshipApplication>>(
      `${ENDPOINTS.admin.scholarships.list}${query}`,
    );
  },

  getScholarshipApplication(id: string): Promise<ScholarshipApplication> {
    return httpClient.get<ScholarshipApplication>(ENDPOINTS.admin.scholarships.detail(id));
  },

  sendScholarshipTest(id: string): Promise<unknown> {
    return httpClient.post(ENDPOINTS.admin.scholarships.sendTest(id));
  },

  recordScholarshipScore(id: string, score: number): Promise<unknown> {
    return httpClient.post(ENDPOINTS.admin.scholarships.recordScore(id), { score });
  },

  awardScholarship(id: string, note?: string): Promise<unknown> {
    return httpClient.post(
      ENDPOINTS.admin.scholarships.award(id),
      note ? { note } : {},
    );
  },

  declineScholarship(id: string, note?: string): Promise<unknown> {
    return httpClient.post(
      ENDPOINTS.admin.scholarships.decline(id),
      note ? { note } : {},
    );
  },

  getScholarshipTestSettings(): Promise<ScholarshipTestSettings> {
    return httpClient.get<ScholarshipTestSettings>(ENDPOINTS.admin.scholarships.testSettings);
  },

  updateScholarshipTestSettings(
    payload: UpdateScholarshipTestPayload,
  ): Promise<ScholarshipTestSettings> {
    return httpClient.put<ScholarshipTestSettings>(
      ENDPOINTS.admin.scholarships.testSettings,
      payload,
    );
  },
};
