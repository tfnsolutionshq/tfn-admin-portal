import type { PaginatedResponse } from './types';

export type CertificateStatus = 'valid' | 'revoked' | 'issued';

export interface CertificatesListParams {
  page?: number;
  per_page?: number;
  q?: string;
  status?: CertificateStatus | string;
  programme_id?: string;
  level?: string;
  issued_from?: string;
  issued_to?: string;
  sort?: string;
}

export interface ReadyToCertifyParams {
  page?: number;
  per_page?: number;
  q?: string;
  programme_id?: string;
  cohort_id?: string;
  status?: string;
  sort?: string;
}

export interface CertificateRules {
  min_completion: number;
  min_attendance: number;
  min_grade: number;
  require_capstone: boolean;
  updated_at?: string | null;
  [key: string]: unknown;
}

export interface UpdateCertificateRulesPayload {
  min_completion: number;
  min_attendance: number;
  min_grade: number;
  require_capstone: boolean;
}

export interface CertificateAssessment {
  enrolment_id?: string;
  completion_percent?: number | null;
  attendance_percent?: number | null;
  average_grade?: number | null;
  capstone_approved?: boolean | null;
  facilitator_recommended?: boolean | null;
  eligible?: boolean | null;
  is_eligible?: boolean | null;
  meets_rules?: boolean | null;
  updated_at?: string | null;
  [key: string]: unknown;
}

export interface RecordAssessmentPayload {
  completion_percent: number;
  average_grade: number;
  capstone_approved: boolean;
  facilitator_recommended: boolean;
}

export interface AdminCertificate {
  id: string;
  number?: string | null;
  certificate_number?: string | null;
  holder_name?: string | null;
  student_name?: string | null;
  student?: { id?: string; name?: string; email?: string } | null;
  programme?: { id?: string; name?: string; title?: string } | null;
  programme_id?: string | null;
  programme_name?: string | null;
  cohort?: { id?: string; name?: string } | null;
  cohort_name?: string | null;
  enrolment_id?: string | null;
  level?: string | null;
  status?: CertificateStatus | string | null;
  issued_at?: string | null;
  issued_by?: { id?: string; name?: string; email?: string } | string | null;
  revoked_at?: string | null;
  revoked_by?: { id?: string; name?: string; email?: string } | string | null;
  revocation_reason?: string | null;
  revoke_reason?: string | null;
  reason?: string | null;
  reissued_from_id?: string | null;
  superseded_by_id?: string | null;
  reissue_reason?: string | null;
  assessment?: CertificateAssessment | null;
  created_at?: string | null;
  [key: string]: unknown;
}

export interface ReadyToCertifyItem {
  id?: string;
  enrolment_id?: string;
  status?: string | null;
  level?: string | null;
  student?: { id?: string; name?: string; email?: string } | null;
  student_name?: string | null;
  student_email?: string | null;
  programme?: { id?: string; name?: string; title?: string } | null;
  programme_name?: string | null;
  cohort?: { id?: string; name?: string } | null;
  cohort_name?: string | null;
  assessment?: CertificateAssessment | null;
  completion_percent?: number | null;
  attendance_percent?: number | null;
  average_grade?: number | null;
  capstone_approved?: boolean | null;
  facilitator_recommended?: boolean | null;
  eligible?: boolean | null;
  is_eligible?: boolean | null;
  meets_rules?: boolean | null;
  activated_at?: string | null;
  created_at?: string | null;
  [key: string]: unknown;
}

export type AdminCertificatesListResponse = PaginatedResponse<AdminCertificate>;
export type ReadyToCertifyListResponse = PaginatedResponse<ReadyToCertifyItem>;

export interface IssueCertificatePayload {
  enrolment_id: string;
  level: string;
}

export interface RevokeCertificatePayload {
  reason: string;
}

export interface ReissueCertificatePayload {
  reason: string;
  holder_name?: string;
  level?: string;
}
