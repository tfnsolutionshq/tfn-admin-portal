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

export interface StudentStep {
  key: string;
  label: string;
  state: 'done' | 'current' | string;
}

/** Applications and payments are identified by reference: the backend sends no id for them. */
export interface StudentApplication {
  reference: string;
  status: string;
  programme?: { name: string; slug: string } | null;
  step?: { current: string; steps: StudentStep[] } | null;
}

export interface StudentPayment {
  reference: string;
  application_reference: string | null;
  status: string;
  status_label: string | null;
  method: string;
  amount: string;
  amount_kobo: number;
  receipt_available: boolean;
  created_at: string;
  paid_at: string | null;
}

export interface StudentBadge {
  key: string;
  name: string;
  description: string;
  earned: boolean;
  earned_at: string | null;
}

export interface StudentStreak {
  current: number;
  longest: number;
  active_today: boolean;
  last_activity_date: string | null;
}

export interface StudentDashboard {
  programme: { id: string; name: string };
  cohort: {
    id: string;
    name: string;
    status: string;
    start_date: string | null;
    end_date: string | null;
    whatsapp_link: string | null;
  };
  completion_percent: number | null;
  progress: { completed: number; total: number };
  points: { total: number };
  streak: StudentStreak;
  badges: StudentBadge[];
}

export interface CertificateCriterion {
  key: string;
  label: string;
  met: boolean;
  required: number | boolean;
  value: number | boolean | null;
}

export interface StudentProgress {
  programme: { id: string; name: string };
  cohort: { id: string; name: string };
  completion_percent: number | null;
  progress: { completed: number; total: number };
  attendance: { percent: number | null; sessions_attended: number; sessions_recorded: number };
  average_grade: number | null;
  points: { total: number };
  streak: StudentStreak;
  badges: StudentBadge[];
  certificate: { criteria: CertificateCriterion[]; ready: boolean; rules_met: boolean };
}

/**
 * The backend answers 409 NO_ACTIVE_COHORT for students without a cohort.
 * That is a normal state, so it is returned as data and not thrown.
 */
export type StudentDashboardResult =
  | { inCohort: false }
  | { inCohort: true; data: StudentDashboard };

export type StudentNotificationsResponse = PaginatedResponse<NotificationItem> & {
  unread_count?: number;
};
