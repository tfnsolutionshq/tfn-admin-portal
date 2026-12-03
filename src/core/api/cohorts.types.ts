export type CohortStatus = 'draft' | 'open' | 'running' | 'completed';

export type CohortMode = 'in_person' | 'hybrid' | 'online_live';

export type WeekdayCode = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface CohortListParams {
  page?: number;
  per_page?: number;
  q?: string;
  programme_id?: string;
  status?: string;
  mode?: string;
  starts_from?: string;
  starts_to?: string;
  sort?: string;
}

export interface ProgrammeOptionItem {
  id: string;
  name: string;
  title?: string;
  slug?: string;
  status?: string;
  fee?: number | string | null;
}

export interface FacilitatorOptionItem {
  id: string;
  user_id?: string;
  name: string;
  email?: string;
  is_active?: boolean;
}

export type FacilitatorRole = 'lead' | 'co_facilitator' | 'assistant' | 'mentor';

export interface AssignFacilitatorPayload {
  user_id: string;
  role: FacilitatorRole;
}

export interface CohortMembersParams {
  page?: number;
  per_page?: number;
  q?: string;
  status?: string;
  sort?: string;
}

export interface CohortMemberItem {
  id: string;
  enrolment_id?: string;
  student_id?: string;
  user_id?: string;
  name?: string;
  email?: string;
  phone?: string | null;
  student?: {
    id?: string;
    name?: string;
    email?: string;
    phone?: string | null;
  } | null;
  user?: {
    id?: string;
    name?: string;
    email?: string;
    phone?: string | null;
  } | null;
  status?: string;
  progress?: number | null;
  progress_pct?: number | null;
  attendance_pct?: number | null;
  attendance?: number | null;
  last_active_at?: string | null;
  activated_at?: string | null;
  created_at?: string | null;
}

export interface CohortFacilitatorBrief {
  id: string;
  user_id?: string;
  name?: string;
  email?: string;
  role?: string;
  pivot?: { role?: string };
}

export interface CohortItem {
  id: string;
  name: string;
  programme_id?: string;
  programme?:
    | {
        id?: string;
        name?: string;
        title?: string;
      }
    | string
    | null;
  programme_name?: string;
  mode?: CohortMode | string | null;
  delivery_mode?: CohortMode | string | null;
  status?: CohortStatus | string;
  capacity?: number | null;
  seats_total?: number | null;
  seats_taken?: number | null;
  seats_left?: number | null;
  enrolled_count?: number | null;
  members_count?: number | null;
  start_date?: string | null;
  end_date?: string | null;
  fee?: number | string | null;
  venue?: string | null;
  whatsapp_link?: string | null;
  weekly_days?: string[] | null;
  start_time?: string | null;
  session_minutes?: number | null;
  average_progress?: number | null;
  facilitators?: CohortFacilitatorBrief[];
  facilitators_count?: number | null;
  sessions_count?: number | null;
  created_at?: string;
  updated_at?: string;
}

export interface CreateCohortPayload {
  programme_id: string;
  name: string;
  mode: CohortMode;
  capacity: number;
  start_date: string;
  end_date: string;
  fee: string;
  venue?: string | null;
  whatsapp_link?: string | null;
  weekly_days?: WeekdayCode[];
  start_time?: string | null;
  session_minutes?: number | null;
  lead_facilitator_id?: string | null;
}

export type UpdateCohortPayload = Partial<CreateCohortPayload>;

export type SessionMode = 'in_person' | 'online';

export interface CohortSessionsParams {
  page?: number;
  per_page?: number;
  q?: string;
  mode?: string;
  from?: string;
  to?: string;
  sort?: string;
}

export interface SessionAttendanceRecord {
  enrolment_id: string;
  present: boolean;
  student_name?: string;
  student?: { id?: string; name?: string; email?: string } | null;
}

export interface CohortSessionItem {
  id: string;
  cohort_id?: string;
  title: string;
  starts_at: string;
  ends_at: string;
  mode?: SessionMode | string | null;
  location?: string | null;
  link?: string | null;
  attendance_count?: number | null;
  present_count?: number | null;
  attendance?: SessionAttendanceRecord[];
  attendances?: SessionAttendanceRecord[];
  created_at?: string;
  updated_at?: string;
}

export interface CreateSessionPayload {
  title: string;
  starts_at: string;
  ends_at: string;
  mode: SessionMode;
  location: string | null;
  link: string | null;
}

export type UpdateSessionPayload = Partial<CreateSessionPayload>;

export interface RecordAttendancePayload {
  attendance: { enrolment_id: string; present: boolean }[];
}

export type ClassroomPostType = 'announcement' | 'discussion' | 'question';

export interface ClassroomPostsParams {
  page?: number;
  per_page?: number;
  q?: string;
  type?: string;
  parent_id?: string;
  replies?: boolean;
  pinned?: boolean;
  removed?: boolean;
  sort?: string;
}

export interface ClassroomAuthor {
  id?: string;
  name?: string;
  email?: string;
  role?: string;
  roles?: string[];
}

export interface ClassroomAttachment {
  id?: string;
  name?: string;
  filename?: string;
  original_name?: string;
  url?: string;
  download_url?: string;
  mime_type?: string;
  kind?: string;
  size_bytes?: number;
  width?: number | null;
  height?: number | null;
  alt_text?: string | null;
}

export interface ClassroomPostItem {
  id: string;
  cohort_id?: string;
  parent_id?: string | null;
  type?: ClassroomPostType | string | null;
  body?: string;
  text?: string;
  author?: ClassroomAuthor | string | null;
  user?: ClassroomAuthor | null;
  author_name?: string;
  author_role?: string;
  pinned?: boolean;
  is_pinned?: boolean;
  pinned_at?: string | null;
  removed?: boolean;
  removed_at?: string | null;
  removal_reason?: string | null;
  attachment?: ClassroomAttachment | string | null;
  attachment_url?: string | null;
  attachment_name?: string | null;
  replies?: ClassroomPostItem[];
  replies_count?: number;
  likes_count?: number;
  likes?: number;
  liked_by_me?: boolean;
  is_liked?: boolean;
  liked?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CreateClassroomPostInput {
  type?: ClassroomPostType;
  parent_id?: string;
  body: string;
  attachment?: File | null;
}
