export type StudentStatusFilter =
  | 'active'
  | 'awaiting_allocation'
  | 'awaiting_payment'
  | 'completed'
  | 'deactivated'
  | 'none';

export interface StudentsListParams {
  page?: number;
  per_page?: number;
  q?: string;
  status?: string;
  programme_id?: string;
  cohort_id?: string;
  sort?: string;
}

export interface StudentEnrolmentItem {
  id: string;
  enrolment_id?: string;
  programme_id?: string;
  programme?: { id?: string; name?: string; title?: string } | string | null;
  programme_name?: string;
  cohort_id?: string | null;
  cohort?: { id?: string; name?: string } | string | null;
  cohort_name?: string | null;
  status?: string;
  progress?: number | null;
  progress_pct?: number | null;
  created_at?: string | null;
}

export interface StudentPaymentItem {
  id: string;
  reference?: string;
  amount?: number | string;
  method?: string;
  status?: string;
  paid_at?: string | null;
  created_at?: string | null;
}

export interface StudentCertificateItem {
  id?: string;
  certificate_number?: string;
  number?: string;
  programme?: { id?: string; name?: string } | string | null;
  programme_name?: string;
  status?: string;
  issued_at?: string | null;
  created_at?: string | null;
}

export interface StudentItem {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  is_active?: boolean;
  status?: string;
  enrolments?: StudentEnrolmentItem[];
  enrollments?: StudentEnrolmentItem[];
  payments?: StudentPaymentItem[];
  certificates?: StudentCertificateItem[];
  programmes?: ({ id?: string; name?: string } | string)[];
  cohorts?: ({ id?: string; name?: string } | string)[];
  last_login_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface CreateStudentPayload {
  name: string;
  email: string;
  phone?: string | null;
}

export interface AssignStudentEnrolmentPayload {
  programme_id: string;
  cohort_id?: string | null;
  starting_point?: string | null;
  gender?: string | null;
  dob?: string | null;
  guardian_name?: string | null;
  guardian_phone?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  state?: string | null;
  address?: string | null;
  education_level?: string | null;
  current_status?: string | null;
  heard_about?: string | null;
  environment?: string | null;
  consent?: boolean;
}

export type FacilitatorAssignRole = 'lead' | 'co_facilitator' | 'assistant' | 'mentor';

export interface FacilitatorsListParams {
  page?: number;
  per_page?: number;
  q?: string;
  cohort_id?: string;
  is_active?: boolean;
  sort?: string;
}

export interface FacilitatorCohortAssignment {
  id: string;
  cohort_id?: string;
  name?: string;
  cohort?: {
    id?: string;
    name?: string;
    mode?: string;
    status?: string;
    seats_taken?: number;
    enrolled_count?: number;
    members_count?: number;
  } | null;
  role?: string;
  pivot?: { role?: string };
  mode?: string;
  status?: string;
  seats_taken?: number;
  enrolled_count?: number;
  members_count?: number;
  upcoming_sessions_count?: number;
}

export interface FacilitatorItem {
  id: string;
  user_id?: string;
  name: string;
  email: string;
  phone?: string | null;
  is_active?: boolean;
  status?: string;
  skills?: string[];
  expertise?: string[] | string | null;
  cohorts?: FacilitatorCohortAssignment[];
  assignments?: FacilitatorCohortAssignment[];
  cohorts_count?: number | null;
  students_count?: number | null;
  last_login_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface InviteFacilitatorPayload {
  name: string;
  email: string;
  phone?: string | null;
}

export interface AssignFacilitatorCohortPayload {
  cohort_id: string;
  role: FacilitatorAssignRole;
}

/* ===== Staff ===== */

export interface StaffListParams {
  page?: number;
  per_page?: number;
  q?: string;
  role?: string;
  is_active?: boolean;
  sort?: string;
}

export interface RoleOptionItem {
  id: string;
  name: string;
  label?: string;
  users_count?: number;
}

export interface StaffMemberItem {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  is_active?: boolean;
  status?: string;
  role?: string;
  roles?: (string | { id?: string; name?: string })[];
  permissions?: string[];
  last_login_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface CreateStaffPayload {
  name: string;
  email: string;
  phone?: string | null;
  roles: string[];
}

export interface UpdateStaffPayload {
  name?: string;
  phone?: string | null;
}

export interface SetStaffRolesPayload {
  roles: string[];
}
