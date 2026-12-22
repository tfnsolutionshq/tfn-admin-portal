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

export interface StudentSession {
  id: string;
  title: string;
  mode: 'in_person' | 'online' | string;
  location: string | null;
  /** Hidden by the backend until `link_visible_from`. */
  link: string | null;
  link_visible_from: string | null;
  starts_at: string;
  ends_at: string;
  cohort?: { id: string; name: string } | null;
  /** Past classes only; null until attendance has been taken. */
  attendance?: unknown;
}

export interface StudentAnnouncement {
  id: string;
  author: string;
  body: string;
  created_at: string;
  pinned: boolean;
}

export interface StudentPost {
  id: string;
  type: 'announcement' | 'question' | 'discussion' | string | null;
  body: string;
  author: { name: string; is_staff: boolean } | null;
  created_at: string;
  is_mine: boolean;
  liked_by_me: boolean;
  likes_count: number;
  pinned: boolean;
  replies: StudentPost[];
  replies_count: number;
}

/** Students cannot post announcements. */
export type StudentPostType = 'question' | 'discussion';

export interface StudentCurriculumLevel {
  id: string;
  kind: string;
  expectations?: string | null;
  modules: { id: string; name: string; description?: string | null }[];
}

export interface StudentLeaderboardEntry {
  ref: string;
  rank: number | null;
  points: number;
  /** Missing for students who chose not to be shown. */
  name?: string | null;
}

export interface StudentLeaderboard {
  entries: StudentLeaderboardEntry[];
  me: { ref: string; rank: number | null; points: number; visible: boolean };
  top: number;
}

export interface StudentNotificationPreferences {
  email: boolean;
  in_app: boolean;
  whatsapp: boolean;
}

export interface StudentDashboard {
  programme: { id: string; name: string; slug: string };
  announcements: StudentAnnouncement[];
  upcoming_sessions: StudentSession[];
  facilitators: { name: string; role: string }[];
  assignments: { due: unknown[]; overdue: unknown[] };
  quizzes: { available: unknown[]; in_progress: unknown[] };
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
