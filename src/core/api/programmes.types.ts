export type ProgrammeStatus = 'draft' | 'in_review' | 'published' | 'archived';

export type ProgrammeLevelKind = 'Beginner' | 'Advanced' | 'Single course';

export interface ProgrammeCategoriesParams {
  page?: number;
  per_page?: number;
  q?: string;
  slug?: string;
  sort?: string;
}

export interface ProgrammeCategoryItem {
  id: string;
  name: string;
  slug?: string;
  description?: string | null;
  icon?: string | null;
  sort_order?: number | null;
  programmes_count?: number | null;
  created_at?: string;
  updated_at?: string;
}

export interface CreateProgrammeCategoryPayload {
  name: string;
  slug?: string;
  description?: string;
  sort_order?: number;
}

export interface CertificationsParams {
  page?: number;
  per_page?: number;
  q?: string;
  name?: string;
  sort?: string;
}

export interface CertificationItem {
  id: string;
  name: string;
  slug?: string;
  description?: string | null;
  programmes_count?: number | null;
  programmes?: { id: string; name?: string; title?: string; status?: string }[];
  created_at?: string;
  updated_at?: string;
}

export interface CertificationPayload {
  name: string;
}

export interface ProgrammesListParams {
  page?: number;
  per_page?: number;
  q?: string;
  status?: string;
  category_id?: string;
  is_featured?: boolean;
  is_kids?: boolean;
  sort?: string;
}

export interface ProgrammeModuleItem {
  id?: string;
  name: string;
  description?: string | null;
  is_capstone?: boolean;
  is_certification_prep?: boolean;
  sort_order?: number;
}

export interface ProgrammeProjectItem {
  id?: string;
  label: string;
  description?: string | null;
  is_capstone?: boolean;
  sort_order?: number;
}

export interface ProgrammeLevelItem {
  id?: string;
  kind: ProgrammeLevelKind | string;
  prerequisites?: string | null;
  expectations?: string | null;
  modules?: ProgrammeModuleItem[];
  projects?: ProgrammeProjectItem[];
}

export interface UploadedFileItem {
  id: string;
  original_name?: string;
  name?: string;
  mime_type?: string;
  size_bytes?: number;
  download_url?: string;
  url?: string;
  collection?: string;
}

export interface ProgrammeItem {
  id: string;
  name: string;
  short_name?: string | null;
  slug?: string;
  category_id?: string | null;
  category?: { id?: string; name?: string; slug?: string } | string | null;
  category_name?: string | null;
  tagline?: string | null;
  icon?: string | null;
  need_to_know?: string | null;
  able_to_do?: string | null;
  real_world_problem?: string | null;
  proof_project?: string | null;
  career_translation?: string | null;
  is_kids?: boolean;
  is_featured?: boolean;
  show_price?: boolean;
  price_override?: number | string | null;
  sort_order?: number | null;
  status?: ProgrammeStatus | string;
  version?: number;
  current_version?: number;
  tags?: string[];
  tools_text?: string | null;
  certifications?: (string | { id?: string; name?: string })[];
  certifications_count?: number | null;
  levels?: ProgrammeLevelItem[];
  modules_count?: number | null;
  levels_count?: number | null;
  syllabus_file_id?: string | null;
  syllabus_file?: UploadedFileItem | null;
  cohorts_count?: number | null;
  created_at?: string;
  updated_at?: string;
}

export interface CreateProgrammePayload {
  name: string;
  category_id: string;
  tagline?: string | null;
  short_name?: string | null;
  icon?: string | null;
  need_to_know?: string | null;
  able_to_do?: string | null;
  real_world_problem?: string | null;
  proof_project?: string | null;
  career_translation?: string | null;
  is_kids?: boolean;
  sort_order?: number | null;
  tags?: string[];
  tools_text?: string | null;
}

export type UpdateProgrammePayload = Partial<CreateProgrammePayload>;

export interface SyncCurriculumPayload {
  levels: {
    id?: string;
    kind: ProgrammeLevelKind | string;
    prerequisites?: string | null;
    expectations?: string | null;
    modules: {
      id?: string;
      name: string;
      description?: string | null;
      is_capstone?: boolean;
      is_certification_prep?: boolean;
    }[];
    projects: {
      id?: string;
      label: string;
      description?: string | null;
      is_capstone?: boolean;
    }[];
  }[];
}

export interface ReorderModulesPayload {
  module_ids: string[];
}

export interface SetCertificationsPayload {
  certifications: string[];
}

export interface SetTagsPayload {
  tags: string[];
}

export interface SetToolsPayload {
  tools_text: string;
}

export interface UpdateWebsiteSettingsPayload {
  show_price: boolean;
  price_override: string | null;
  is_featured: boolean;
  syllabus_file_id: string | null;
}

export interface PreviewProgrammePayload {
  name?: string;
  tagline?: string | null;
  show_price?: boolean;
  price_override?: string | null;
  is_featured?: boolean;
  tools_text?: string | null;
  tags?: string[];
  certifications?: string[];
  levels?: SyncCurriculumPayload['levels'];
}

export interface ChangeProgrammeStatusPayload {
  status: ProgrammeStatus;
}

export interface ProgrammeVersionsParams {
  page?: number;
  per_page?: number;
  sort?: string;
}

export interface ProgrammeVersionItem {
  id?: string;
  version?: number;
  version_number?: number;
  status?: string;
  published_at?: string | null;
  created_at?: string | null;
  published_by?: { id?: string; name?: string } | string | null;
  snapshot?: Record<string, unknown> | null;
  data?: Record<string, unknown> | null;
  levels?: ProgrammeLevelItem[];
  name?: string;
  tagline?: string;
  cohorts_count?: number;
}
