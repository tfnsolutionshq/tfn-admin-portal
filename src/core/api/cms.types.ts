import type { PaginatedResponse } from './types';

/* ===== Blog Categories ===== */

export interface BlogCategoriesListParams {
  page?: number;
  per_page?: number;
  q?: string;
  sort?: string;
}

export interface AdminBlogCategory {
  id: string;
  name: string;
  slug?: string | null;
  sort_order?: number | null;
  posts_count?: number | null;
  created_at?: string | null;
  updated_at?: string | null;
  [key: string]: unknown;
}

export type AdminBlogCategoriesListResponse = PaginatedResponse<AdminBlogCategory>;

export interface CreateBlogCategoryPayload {
  name: string;
  sort_order?: number;
}

export interface UpdateBlogCategoryPayload {
  name?: string;
  sort_order?: number;
}

/* ===== Blog Posts ===== */

export type BlogPostStatus = 'draft' | 'scheduled' | 'published';

export interface BlogBodyBlock {
  type: 'heading' | 'paragraph' | 'list';
  text?: string;
  items?: string[];
}

export interface BlogPostsListParams {
  page?: number;
  per_page?: number;
  q?: string;
  status?: BlogPostStatus | string;
  category_id?: string;
  sort?: string;
}

export interface AdminBlogPost {
  id: string;
  slug?: string | null;
  title: string;
  excerpt?: string | null;
  category_id?: string | null;
  category?: { id?: string; slug?: string; name?: string } | null;
  category_name?: string | null;
  body?: BlogBodyBlock[] | null;
  cover_url?: string | null;
  cover_image_url?: string | null;
  cover_alt?: string | null;
  media?: {
    id?: string;
    download_url?: string | null;
    url?: string | null;
    alt_text?: string | null;
    original_name?: string | null;
  } | null;
  cover_icon?: string | null;
  author_name?: string | null;
  read_time?: number | null;
  read_time_minutes?: number | null;
  read_time_label?: string | null;
  status?: BlogPostStatus | string | null;
  published_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  [key: string]: unknown;
}

export type AdminBlogPostsListResponse = PaginatedResponse<AdminBlogPost>;

export interface CreateBlogPostPayload {
  title: string;
  slug?: string;
  excerpt: string;
  category_id: string;
  body: BlogBodyBlock[];
  cover_icon?: string;
  author_name?: string;
  read_time?: number;
}

export interface UpdateBlogPostPayload {
  title?: string;
  slug?: string;
  excerpt?: string;
  category_id?: string;
  body?: BlogBodyBlock[];
  cover_icon?: string;
  author_name?: string;
  read_time?: number;
}

export interface PublishBlogPostPayload {
  published_at?: string | null;
}

/* ===== Success Stories ===== */

export type StoryStatus = 'draft' | 'published';

export interface StoriesListParams {
  page?: number;
  per_page?: number;
  q?: string;
  status?: StoryStatus | string;
  programme_id?: string;
  sort?: string;
}

export interface AdminStory {
  id: string;
  student_name: string;
  quote: string;
  programme_id?: string | null;
  programme_label?: string | null;
  programme?: { id?: string; name?: string; title?: string } | null;
  sort_order?: number | null;
  status?: StoryStatus | string | null;
  photo_url?: string | null;
  image_url?: string | null;
  avatar_url?: string | null;
  media?: {
    id?: string;
    download_url?: string | null;
    url?: string | null;
    alt_text?: string | null;
    original_name?: string | null;
  } | null;
  published_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  [key: string]: unknown;
}

export type AdminStoriesListResponse = PaginatedResponse<AdminStory>;

export interface CreateStoryPayload {
  student_name: string;
  quote: string;
  programme_id?: string | null;
  programme_label?: string | null;
  sort_order?: number;
}

export interface UpdateStoryPayload {
  student_name?: string;
  quote?: string;
  programme_id?: string | null;
  programme_label?: string | null;
  sort_order?: number;
}

/* ===== Talent Profiles ===== */

export type TalentStatus = 'draft' | 'published';

export type TalentAvailability =
  | 'Open to full-time'
  | 'Open to contract'
  | 'Available for projects';

export interface TalentListParams {
  page?: number;
  per_page?: number;
  q?: string;
  status?: TalentStatus | string;
  programme_id?: string;
  availability?: TalentAvailability | string;
  consent?: boolean;
  sort?: string;
}

export interface AdminTalentProfile {
  id: string;
  name: string;
  programme_id?: string | null;
  programme?: { id?: string; name?: string; title?: string } | null;
  programme_name?: string | null;
  role_title?: string | null;
  skills?: string[] | null;
  availability?: TalentAvailability | string | null;
  bio?: string | null;
  signature_project?: string | null;
  sort_order?: number | null;
  user_id?: string | null;
  user?: { id?: string; name?: string; email?: string } | null;
  consent?: boolean | null;
  has_consent?: boolean | null;
  consent_given?: boolean | null;
  consent_note?: string | null;
  consent_recorded_at?: string | null;
  status?: TalentStatus | string | null;
  photo_url?: string | null;
  image_url?: string | null;
  avatar_url?: string | null;
  media?: {
    id?: string;
    download_url?: string | null;
    url?: string | null;
    alt_text?: string | null;
    original_name?: string | null;
  } | null;
  published_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  [key: string]: unknown;
}

export type AdminTalentListResponse = PaginatedResponse<AdminTalentProfile>;

export interface CreateTalentPayload {
  name: string;
  programme_id?: string | null;
  role_title: string;
  skills: string[];
  availability: TalentAvailability | string;
  bio: string;
  signature_project?: string | null;
  sort_order?: number;
  user_id?: string | null;
}

export interface UpdateTalentPayload {
  name?: string;
  programme_id?: string | null;
  role_title?: string;
  skills?: string[];
  availability?: TalentAvailability | string;
  bio?: string;
  signature_project?: string | null;
  sort_order?: number;
  user_id?: string | null;
}

export interface RecordTalentConsentPayload {
  consent: boolean;
  note?: string;
}

/* ===== Careers ===== */

export type CareerStatus = 'draft' | 'published';

export interface CareersListParams {
  page?: number;
  per_page?: number;
  q?: string;
  status?: CareerStatus | string;
  department?: string;
  employment_type?: string;
  sort?: string;
}

export interface AdminCareer {
  id: string;
  code: string;
  title: string;
  department?: string | null;
  employment_type?: string | null;
  location?: string | null;
  summary?: string | null;
  responsibilities?: string[] | null;
  requirements?: string[] | null;
  sort_order?: number | null;
  status?: CareerStatus | string | null;
  published_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  [key: string]: unknown;
}

export type AdminCareersListResponse = PaginatedResponse<AdminCareer>;

export interface CreateCareerPayload {
  code: string;
  title: string;
  department: string;
  employment_type: string;
  location: string;
  summary: string;
  responsibilities: string[];
  requirements: string[];
  sort_order?: number;
}

export interface UpdateCareerPayload {
  title?: string;
  department?: string;
  employment_type?: string;
  location?: string;
  summary?: string;
  responsibilities?: string[];
  requirements?: string[];
  sort_order?: number;
}

/* ===== FAQs ===== */

export type FaqStatus = 'draft' | 'published';

export interface FaqsListParams {
  page?: number;
  per_page?: number;
  q?: string;
  status?: FaqStatus | string;
  sort?: string;
}

export interface AdminFaq {
  id: string;
  question: string;
  answer: string;
  sort_order?: number | null;
  status?: FaqStatus | string | null;
  published_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  [key: string]: unknown;
}

export type AdminFaqsListResponse = PaginatedResponse<AdminFaq>;

export interface CreateFaqPayload {
  question: string;
  answer: string;
  sort_order?: number;
}

export interface UpdateFaqPayload {
  question?: string;
  answer?: string;
  sort_order?: number;
}

/* ===== Video Categories ===== */

export interface VideoCategoriesListParams {
  page?: number;
  per_page?: number;
  q?: string;
  sort?: string;
}

export interface AdminVideoCategory {
  id: string;
  name: string;
  slug?: string | null;
  sort_order?: number | null;
  videos_count?: number | null;
  created_at?: string | null;
  updated_at?: string | null;
  [key: string]: unknown;
}

export type AdminVideoCategoriesListResponse = PaginatedResponse<AdminVideoCategory>;

export interface CreateVideoCategoryPayload {
  name: string;
  sort_order?: number;
}

export interface UpdateVideoCategoryPayload {
  name?: string;
  sort_order?: number;
}

/* ===== Videos ===== */

export type VideoStatus = 'draft' | 'published';

export interface VideosListParams {
  page?: number;
  per_page?: number;
  q?: string;
  status?: VideoStatus | string;
  category?: string;
  sort?: string;
}

export interface AdminVideo {
  id: string;
  title: string;
  category?: string | { id?: string; name?: string; slug?: string } | null;
  description?: string | null;
  icon?: string | null;
  sort_order?: number | null;
  status?: VideoStatus | string | null;
  video_url?: string | null;
  url?: string | null;
  media?: {
    id?: string;
    download_url?: string | null;
    url?: string | null;
    original_name?: string | null;
    mime_type?: string | null;
    size_bytes?: number | null;
    alt_text?: string | null;
  } | null;
  published_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  [key: string]: unknown;
}

export type AdminVideosListResponse = PaginatedResponse<AdminVideo>;

export interface CreateVideoPayload {
  title: string;
  category: string;
  description?: string | null;
  icon?: string | null;
  sort_order?: number;
}

export interface UpdateVideoPayload {
  title?: string;
  category?: string;
  description?: string | null;
  icon?: string | null;
  sort_order?: number;
}
