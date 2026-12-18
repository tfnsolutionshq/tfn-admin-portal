export interface AdmissionsListParams {
  page?: number;
  per_page?: number;
  q?: string;
  status?: string;
  programme_id?: string;
  cohort_id?: string;
  sort?: string;
}

export interface AdmissionApplication {
  id: string;
  reference?: string;
  name?: string;
  full_name?: string;
  email?: string;
  phone?: string | null;
  student?: {
    id?: string;
    name?: string;
    email?: string;
    phone?: string;
  } | null;
  applicant?: {
    id?: string;
    name?: string;
    email?: string;
    phone?: string;
  } | null;
  programme_id?: string;
  programme?:
    | {
        id?: string;
        name?: string;
        title?: string;
        fee?: number | string;
        price?: number | string;
      }
    | string
    | null;
  programme_name?: string;
  cohort_id?: string | null;
  preferred_cohort_id?: string | null;
  cohort?: { id?: string; name?: string } | string | null;
  preferred_cohort?: { id?: string; name?: string } | string | null;
  preferred_cohort_name?: string | null;
  status?: string;
  amount_due?: number | string | null;
  fee?: number | string | null;
  course_fee?: number | string | null;
  open_cohorts_count?: number;
  seat_hold_expires_at?: string | null;
  hold_expires_at?: string | null;
  seat_held_until?: string | null;
  hold_until?: string | null;
  held_until?: string | null;
  payment_window_expires_at?: string | null;
  payment_expires_at?: string | null;
  expires_at?: string | null;
  seat_hold_minutes_left?: number | null;
  hold_minutes_left?: number | null;
  minutes_left?: number | null;
  seat_hold?: {
    expires_at?: string | null;
    minutes_left?: number | null;
    expired?: boolean;
  } | null;
  paid_at?: string | null;
  submitted_at?: string | null;
  created_at?: string;
}

export interface WaitlistListParams {
  page?: number;
  per_page?: number;
  q?: string;
}

export interface WaitlistEntry {
  id: string;
  programme: { id: string; name: string; slug: string } | null;
  starting_point: string | null;
  name: string;
  gender: string | null;
  dob: string | null;
  guardian_name: string | null;
  guardian_phone: string | null;
  email: string;
  phone: string | null;
  whatsapp: string | null;
  state: string | null;
  heard_about: string | null;
  environment: string | null;
  joined_at: string | null;
}

export interface CollectCashPayload {
  amount: string;
  note?: string;
  collected_by?: string;
}

export interface CohortOptionItem {
  id: string;
  name: string;
  programme_id?: string;
  programme?: { id?: string; name?: string } | string | null;
  mode?: string;
  status?: string;
  start_date?: string | null;
  seats_total?: number;
  seats_taken?: number;
  seats_left?: number;
  capacity?: number;
  enrolled_count?: number;
}

export interface StaffOptionItem {
  id: string;
  name: string;
  email?: string;
  roles?: string[];
  role?: string;
}

export interface ScholarshipListParams {
  page?: number;
  per_page?: number;
  q?: string;
  status?: string;
  scholarship_id?: string;
  programme_id?: string;
  sort?: string;
}

export interface ScholarshipApplication {
  id: string;
  reference?: string;
  name?: string;
  full_name?: string;
  applicant_name?: string;
  email?: string;
  phone?: string | null;
  applicant?: {
    id?: string;
    name?: string;
    email?: string;
    phone?: string;
  } | null;
  student?: {
    id?: string;
    name?: string;
    email?: string;
    phone?: string;
  } | null;
  scholarship_id?: string;
  scholarship?:
    | {
        id?: string;
        code?: string;
        name?: string;
        title?: string;
        coverage_pct?: number;
        discount_pct?: number;
        percentage?: number;
        coverage?: string;
      }
    | string
    | null;
  scholarship_name?: string;
  scheme?: string;
  coverage?: string;
  coverage_pct?: number | null;
  discount_pct?: number | null;
  programme_id?: string;
  programme?: { id?: string; name?: string; title?: string } | string | null;
  programme_name?: string;
  score?: number | null;
  test_score?: number | null;
  status?: string;
  code?: string | null;
  promo_code?: string | null;
  discount_code?: string | null;
  motivation?: string | null;
  note?: string | null;
  details?: Record<string, unknown> | null;
  submitted_at?: string | null;
  created_at?: string;
}

export interface ScholarshipTestSettings {
  test_pass_mark?: number;
  test_minutes?: number;
  pass_mark?: number;
  minutes?: number;
  questions_count?: number;
  questions?: { id?: string | number; question?: string; q?: string }[];
}

export interface UpdateScholarshipTestPayload {
  test_pass_mark: number;
  test_minutes: number;
}

