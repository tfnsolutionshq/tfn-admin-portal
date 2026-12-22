import { ApiError, ENDPOINTS, httpClient, type PaginatedResponse } from '@/core/api';
import type { AdminCertificate } from '@/core/api/certificates.types';
import type {
  StudentApplication,
  StudentDashboard,
  StudentDashboardResult,
  StudentNotificationsResponse,
  StudentPayment,
  StudentProfile,
  StudentProgress,
  UpdateStudentProfilePayload,
} from '@/core/api/student.types';
import { financeService } from './finance.service';

function isNoCohortError(err: unknown): boolean {
  if (!(err instanceof ApiError) || err.status !== 409) return false;
  return (err.payload as { code?: string } | undefined)?.code === 'NO_ACTIVE_COHORT';
}

export const studentService = {
  async getDashboard(): Promise<StudentDashboardResult> {
    try {
      const data = await httpClient.get<StudentDashboard>(ENDPOINTS.student.dashboard);
      return { inCohort: true, data };
    } catch (err) {
      if (isNoCohortError(err)) return { inCohort: false };
      throw err;
    }
  },

  getProgress(): Promise<StudentProgress> {
    return httpClient.get<StudentProgress>(ENDPOINTS.student.progress);
  },

  getProfile(): Promise<StudentProfile> {
    return httpClient.get<StudentProfile>(ENDPOINTS.student.profile);
  },

  updateProfile(payload: UpdateStudentProfilePayload): Promise<StudentProfile> {
    return httpClient.patch<StudentProfile>(ENDPOINTS.student.profile, payload);
  },

  listApplications(): Promise<PaginatedResponse<StudentApplication>> {
    return httpClient.getRaw(ENDPOINTS.student.applications);
  },

  listPayments(page: number): Promise<PaginatedResponse<StudentPayment>> {
    return httpClient.getRaw(`${ENDPOINTS.student.payments}?page=${page}`);
  },

  fetchReceipt(reference: string) {
    return financeService.fetchReceipt(
      reference,
      reference,
      ENDPOINTS.student.paymentReceipt(reference),
    );
  },

  listCertificates(page: number): Promise<PaginatedResponse<AdminCertificate>> {
    return httpClient.getRaw(`${ENDPOINTS.student.certificates}?page=${page}`);
  },

  /** Same response handling as receipts: a PDF file or a signed link. */
  fetchCertificatePdf(id: string, fallbackName?: string) {
    return financeService.fetchReceipt(id, fallbackName, ENDPOINTS.student.certificatePdf(id));
  },

  listNotifications(): Promise<StudentNotificationsResponse> {
    return httpClient.getRaw(ENDPOINTS.student.notifications.list);
  },

  markNotificationRead(id: string): Promise<unknown> {
    return httpClient.post(ENDPOINTS.student.notifications.markRead(id));
  },

  markAllNotificationsRead(): Promise<unknown> {
    return httpClient.post(ENDPOINTS.student.notifications.markAllRead);
  },
};
