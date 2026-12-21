import type { NotificationItem } from './general.types';
import type { PaginatedResponse } from './types';

export interface StudentProfile {
  name: string;
  email: string;
  phone: string | null;
  whatsapp: string | null;
  state: string | null;
}

/** Email is read-only: the backend rejects changes to it. */
export type UpdateStudentProfilePayload = Partial<Omit<StudentProfile, 'email'>>;

export interface StudentApplication {
  id: string;
  [key: string]: unknown;
}

/**
 * The backend answers 409 NO_ACTIVE_COHORT for students without a cohort.
 * That is a normal state, so it is returned as data and not thrown.
 */
export type StudentDashboardResult =
  | { inCohort: false }
  | { inCohort: true; data: Record<string, unknown> };

export type StudentNotificationsResponse = PaginatedResponse<NotificationItem> & {
  unread_count?: number;
};
