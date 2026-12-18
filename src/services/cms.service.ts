import { ENDPOINTS, httpClient } from '@/core/api';
import type {
  AdminBlogCategoriesListResponse,
  AdminBlogCategory,
  AdminBlogPost,
  AdminBlogPostsListResponse,
  AdminCareer,
  AdminCareersListResponse,
  AdminFaq,
  AdminFaqsListResponse,
  AdminStoriesListResponse,
  AdminStory,
  AdminTalentListResponse,
  AdminTalentProfile,
  AdminVideo,
  AdminVideoCategoriesListResponse,
  AdminVideoCategory,
  AdminVideosListResponse,
  BlogCategoriesListParams,
  BlogPostsListParams,
  CareersListParams,
  CreateBlogCategoryPayload,
  CreateBlogPostPayload,
  CreateCareerPayload,
  CreateFaqPayload,
  CreateStoryPayload,
  CreateTalentPayload,
  CreateVideoCategoryPayload,
  CreateVideoPayload,
  FaqsListParams,
  PublishBlogPostPayload,
  RecordTalentConsentPayload,
  StoriesListParams,
  TalentListParams,
  UpdateBlogCategoryPayload,
  UpdateBlogPostPayload,
  UpdateCareerPayload,
  UpdateFaqPayload,
  UpdateStoryPayload,
  UpdateTalentPayload,
  UpdateVideoCategoryPayload,
  UpdateVideoPayload,
  VideoCategoriesListParams,
  VideosListParams,
} from '@/core/api/cms.types';

function buildBlogCategoriesQuery(params: BlogCategoriesListParams = {}): string {
  const qs = new URLSearchParams();
  if (params.page !== undefined) qs.set('page', String(params.page));
  if (params.per_page !== undefined) qs.set('per_page', String(params.per_page));
  if (params.q && params.q.trim()) qs.set('q', params.q.trim());
  if (params.sort) qs.set('sort', params.sort);
  const str = qs.toString();
  return str ? `?${str}` : '';
}

function buildBlogPostsQuery(params: BlogPostsListParams = {}): string {
  const qs = new URLSearchParams();
  if (params.page !== undefined) qs.set('page', String(params.page));
  if (params.per_page !== undefined) qs.set('per_page', String(params.per_page));
  if (params.q && params.q.trim()) qs.set('q', params.q.trim());
  if (params.status) qs.set('filter[status]', params.status);
  if (params.category_id) qs.set('filter[category_id]', params.category_id);
  if (params.sort) qs.set('sort', params.sort);
  const str = qs.toString();
  return str ? `?${str}` : '';
}

function buildStoriesQuery(params: StoriesListParams = {}): string {
  const qs = new URLSearchParams();
  if (params.page !== undefined) qs.set('page', String(params.page));
  if (params.per_page !== undefined) qs.set('per_page', String(params.per_page));
  if (params.q && params.q.trim()) qs.set('q', params.q.trim());
  if (params.status) qs.set('filter[status]', params.status);
  if (params.programme_id) qs.set('filter[programme_id]', params.programme_id);
  if (params.sort) qs.set('sort', params.sort);
  const str = qs.toString();
  return str ? `?${str}` : '';
}

function buildTalentQuery(params: TalentListParams = {}): string {
  const qs = new URLSearchParams();
  if (params.page !== undefined) qs.set('page', String(params.page));
  if (params.per_page !== undefined) qs.set('per_page', String(params.per_page));
  if (params.q && params.q.trim()) qs.set('q', params.q.trim());
  if (params.status) qs.set('filter[status]', params.status);
  if (params.programme_id) qs.set('filter[programme_id]', params.programme_id);
  if (params.availability) qs.set('filter[availability]', params.availability);
  if (params.consent !== undefined) qs.set('filter[consent]', String(params.consent));
  if (params.sort) qs.set('sort', params.sort);
  const str = qs.toString();
  return str ? `?${str}` : '';
}

function buildCareersQuery(params: CareersListParams = {}): string {
  const qs = new URLSearchParams();
  if (params.page !== undefined) qs.set('page', String(params.page));
  if (params.per_page !== undefined) qs.set('per_page', String(params.per_page));
  if (params.q && params.q.trim()) qs.set('q', params.q.trim());
  if (params.status) qs.set('filter[status]', params.status);
  if (params.department) qs.set('filter[department]', params.department);
  if (params.employment_type) qs.set('filter[employment_type]', params.employment_type);
  if (params.sort) qs.set('sort', params.sort);
  const str = qs.toString();
  return str ? `?${str}` : '';
}

function buildFaqsQuery(params: FaqsListParams = {}): string {
  const qs = new URLSearchParams();
  if (params.page !== undefined) qs.set('page', String(params.page));
  if (params.per_page !== undefined) qs.set('per_page', String(params.per_page));
  if (params.q && params.q.trim()) qs.set('q', params.q.trim());
  if (params.status) qs.set('filter[status]', params.status);
  if (params.sort) qs.set('sort', params.sort);
  const str = qs.toString();
  return str ? `?${str}` : '';
}

function buildVideosQuery(params: VideosListParams = {}): string {
  const qs = new URLSearchParams();
  if (params.page !== undefined) qs.set('page', String(params.page));
  if (params.per_page !== undefined) qs.set('per_page', String(params.per_page));
  if (params.q && params.q.trim()) qs.set('q', params.q.trim());
  if (params.status) qs.set('filter[status]', params.status);
  if (params.category) qs.set('filter[category]', params.category);
  if (params.sort) qs.set('sort', params.sort);
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export const cmsService = {
  /* ===== Blog Categories ===== */

  listBlogCategories(
    params?: BlogCategoriesListParams,
  ): Promise<AdminBlogCategoriesListResponse> {
    return httpClient.getRaw<AdminBlogCategoriesListResponse>(
      `${ENDPOINTS.admin.content.blogCategories.list}${buildBlogCategoriesQuery(params)}`,
    );
  },

  createBlogCategory(payload: CreateBlogCategoryPayload): Promise<AdminBlogCategory> {
    return httpClient.post<AdminBlogCategory>(
      ENDPOINTS.admin.content.blogCategories.create,
      payload,
    );
  },

  updateBlogCategory(
    id: string,
    payload: UpdateBlogCategoryPayload,
  ): Promise<AdminBlogCategory> {
    return httpClient.patch<AdminBlogCategory>(
      ENDPOINTS.admin.content.blogCategories.update(id),
      payload,
    );
  },

  deleteBlogCategory(id: string): Promise<void> {
    return httpClient.delete<void>(ENDPOINTS.admin.content.blogCategories.delete(id));
  },

  /* ===== Blog Posts ===== */

  listBlogPosts(params?: BlogPostsListParams): Promise<AdminBlogPostsListResponse> {
    return httpClient.getRaw<AdminBlogPostsListResponse>(
      `${ENDPOINTS.admin.content.blog.list}${buildBlogPostsQuery(params)}`,
    );
  },

  createBlogPost(payload: CreateBlogPostPayload): Promise<AdminBlogPost> {
    return httpClient.post<AdminBlogPost>(ENDPOINTS.admin.content.blog.create, payload);
  },

  getBlogPost(id: string): Promise<AdminBlogPost> {
    return httpClient.get<AdminBlogPost>(ENDPOINTS.admin.content.blog.detail(id));
  },

  updateBlogPost(id: string, payload: UpdateBlogPostPayload): Promise<AdminBlogPost> {
    return httpClient.patch<AdminBlogPost>(ENDPOINTS.admin.content.blog.update(id), payload);
  },

  uploadBlogMedia(id: string, file: File, altText?: string): Promise<AdminBlogPost> {
    const fd = new FormData();
    fd.append('file', file);
    if (altText && altText.trim()) fd.append('alt_text', altText.trim());
    return httpClient.postForm<AdminBlogPost>(ENDPOINTS.admin.content.blog.media(id), fd);
  },

  publishBlogPost(id: string, payload?: PublishBlogPostPayload): Promise<AdminBlogPost> {
    return httpClient.post<AdminBlogPost>(ENDPOINTS.admin.content.blog.publish(id), {
      published_at: payload?.published_at ?? null,
    });
  },

  unpublishBlogPost(id: string): Promise<AdminBlogPost> {
    return httpClient.post<AdminBlogPost>(ENDPOINTS.admin.content.blog.unpublish(id), {});
  },

  deleteBlogPost(id: string): Promise<void> {
    return httpClient.delete<void>(ENDPOINTS.admin.content.blog.delete(id));
  },

  /* ===== Success Stories ===== */

  listStories(params?: StoriesListParams): Promise<AdminStoriesListResponse> {
    return httpClient.getRaw<AdminStoriesListResponse>(
      `${ENDPOINTS.admin.content.stories.list}${buildStoriesQuery(params)}`,
    );
  },

  createStory(payload: CreateStoryPayload): Promise<AdminStory> {
    return httpClient.post<AdminStory>(ENDPOINTS.admin.content.stories.create, payload);
  },

  getStory(id: string): Promise<AdminStory> {
    return httpClient.get<AdminStory>(ENDPOINTS.admin.content.stories.detail(id));
  },

  updateStory(id: string, payload: UpdateStoryPayload): Promise<AdminStory> {
    return httpClient.patch<AdminStory>(ENDPOINTS.admin.content.stories.update(id), payload);
  },

  uploadStoryMedia(id: string, file: File, altText?: string): Promise<AdminStory> {
    const fd = new FormData();
    fd.append('file', file);
    if (altText && altText.trim()) fd.append('alt_text', altText.trim());
    return httpClient.postForm<AdminStory>(ENDPOINTS.admin.content.stories.media(id), fd);
  },

  publishStory(id: string): Promise<AdminStory> {
    return httpClient.post<AdminStory>(ENDPOINTS.admin.content.stories.publish(id), {});
  },

  unpublishStory(id: string): Promise<AdminStory> {
    return httpClient.post<AdminStory>(ENDPOINTS.admin.content.stories.unpublish(id), {});
  },

  deleteStory(id: string): Promise<void> {
    return httpClient.delete<void>(ENDPOINTS.admin.content.stories.delete(id));
  },

  /* ===== Talent Profiles ===== */

  listTalent(params?: TalentListParams): Promise<AdminTalentListResponse> {
    return httpClient.getRaw<AdminTalentListResponse>(
      `${ENDPOINTS.admin.content.talent.list}${buildTalentQuery(params)}`,
    );
  },

  createTalent(payload: CreateTalentPayload): Promise<AdminTalentProfile> {
    return httpClient.post<AdminTalentProfile>(ENDPOINTS.admin.content.talent.create, payload);
  },

  getTalent(id: string): Promise<AdminTalentProfile> {
    return httpClient.get<AdminTalentProfile>(ENDPOINTS.admin.content.talent.detail(id));
  },

  updateTalent(id: string, payload: UpdateTalentPayload): Promise<AdminTalentProfile> {
    return httpClient.patch<AdminTalentProfile>(ENDPOINTS.admin.content.talent.update(id), payload);
  },

  uploadTalentMedia(id: string, file: File, altText?: string): Promise<AdminTalentProfile> {
    const fd = new FormData();
    fd.append('file', file);
    if (altText && altText.trim()) fd.append('alt_text', altText.trim());
    return httpClient.postForm<AdminTalentProfile>(ENDPOINTS.admin.content.talent.media(id), fd);
  },

  recordTalentConsent(
    id: string,
    payload: RecordTalentConsentPayload,
  ): Promise<AdminTalentProfile> {
    return httpClient.put<AdminTalentProfile>(ENDPOINTS.admin.content.talent.consent(id), payload);
  },

  publishTalent(id: string): Promise<AdminTalentProfile> {
    return httpClient.post<AdminTalentProfile>(ENDPOINTS.admin.content.talent.publish(id), {});
  },

  unpublishTalent(id: string): Promise<AdminTalentProfile> {
    return httpClient.post<AdminTalentProfile>(ENDPOINTS.admin.content.talent.unpublish(id), {});
  },

  deleteTalent(id: string): Promise<void> {
    return httpClient.delete<void>(ENDPOINTS.admin.content.talent.delete(id));
  },

  /* ===== Careers ===== */

  listCareers(params?: CareersListParams): Promise<AdminCareersListResponse> {
    return httpClient.getRaw<AdminCareersListResponse>(
      `${ENDPOINTS.admin.content.careers.list}${buildCareersQuery(params)}`,
    );
  },

  createCareer(payload: CreateCareerPayload): Promise<AdminCareer> {
    return httpClient.post<AdminCareer>(ENDPOINTS.admin.content.careers.create, payload);
  },

  getCareer(id: string): Promise<AdminCareer> {
    return httpClient.get<AdminCareer>(ENDPOINTS.admin.content.careers.detail(id));
  },

  updateCareer(id: string, payload: UpdateCareerPayload): Promise<AdminCareer> {
    return httpClient.patch<AdminCareer>(ENDPOINTS.admin.content.careers.update(id), payload);
  },

  publishCareer(id: string): Promise<AdminCareer> {
    return httpClient.post<AdminCareer>(ENDPOINTS.admin.content.careers.publish(id), {});
  },

  unpublishCareer(id: string): Promise<AdminCareer> {
    return httpClient.post<AdminCareer>(ENDPOINTS.admin.content.careers.unpublish(id), {});
  },

  deleteCareer(id: string): Promise<void> {
    return httpClient.delete<void>(ENDPOINTS.admin.content.careers.delete(id));
  },

  /* ===== FAQs ===== */

  listFaqs(params?: FaqsListParams): Promise<AdminFaqsListResponse> {
    return httpClient.getRaw<AdminFaqsListResponse>(
      `${ENDPOINTS.admin.content.faqs.list}${buildFaqsQuery(params)}`,
    );
  },

  createFaq(payload: CreateFaqPayload): Promise<AdminFaq> {
    return httpClient.post<AdminFaq>(ENDPOINTS.admin.content.faqs.create, payload);
  },

  getFaq(id: string): Promise<AdminFaq> {
    return httpClient.get<AdminFaq>(ENDPOINTS.admin.content.faqs.detail(id));
  },

  updateFaq(id: string, payload: UpdateFaqPayload): Promise<AdminFaq> {
    return httpClient.patch<AdminFaq>(ENDPOINTS.admin.content.faqs.update(id), payload);
  },

  publishFaq(id: string): Promise<AdminFaq> {
    return httpClient.post<AdminFaq>(ENDPOINTS.admin.content.faqs.publish(id), {});
  },

  unpublishFaq(id: string): Promise<AdminFaq> {
    return httpClient.post<AdminFaq>(ENDPOINTS.admin.content.faqs.unpublish(id), {});
  },

  deleteFaq(id: string): Promise<void> {
    return httpClient.delete<void>(ENDPOINTS.admin.content.faqs.delete(id));
  },

  /* ===== Video Categories ===== */

  listVideoCategories(
    params?: VideoCategoriesListParams,
  ): Promise<AdminVideoCategoriesListResponse> {
    return httpClient.getRaw<AdminVideoCategoriesListResponse>(
      `${ENDPOINTS.admin.content.videoCategories.list}${buildBlogCategoriesQuery(params)}`,
    );
  },

  createVideoCategory(payload: CreateVideoCategoryPayload): Promise<AdminVideoCategory> {
    return httpClient.post<AdminVideoCategory>(
      ENDPOINTS.admin.content.videoCategories.create,
      payload,
    );
  },

  updateVideoCategory(
    id: string,
    payload: UpdateVideoCategoryPayload,
  ): Promise<AdminVideoCategory> {
    return httpClient.patch<AdminVideoCategory>(
      ENDPOINTS.admin.content.videoCategories.update(id),
      payload,
    );
  },

  deleteVideoCategory(id: string): Promise<void> {
    return httpClient.delete<void>(ENDPOINTS.admin.content.videoCategories.delete(id));
  },

  /* ===== Videos ===== */

  listVideos(params?: VideosListParams): Promise<AdminVideosListResponse> {
    return httpClient.getRaw<AdminVideosListResponse>(
      `${ENDPOINTS.admin.content.videos.list}${buildVideosQuery(params)}`,
    );
  },

  createVideo(payload: CreateVideoPayload): Promise<AdminVideo> {
    return httpClient.post<AdminVideo>(ENDPOINTS.admin.content.videos.create, payload);
  },

  getVideo(id: string): Promise<AdminVideo> {
    return httpClient.get<AdminVideo>(ENDPOINTS.admin.content.videos.detail(id));
  },

  updateVideo(id: string, payload: UpdateVideoPayload): Promise<AdminVideo> {
    return httpClient.patch<AdminVideo>(ENDPOINTS.admin.content.videos.update(id), payload);
  },

  uploadVideoMedia(id: string, file: File, altText?: string): Promise<AdminVideo> {
    const fd = new FormData();
    fd.append('file', file);
    if (altText && altText.trim()) fd.append('alt_text', altText.trim());
    return httpClient.postForm<AdminVideo>(ENDPOINTS.admin.content.videos.media(id), fd);
  },

  publishVideo(id: string): Promise<AdminVideo> {
    return httpClient.post<AdminVideo>(ENDPOINTS.admin.content.videos.publish(id), {});
  },

  unpublishVideo(id: string): Promise<AdminVideo> {
    return httpClient.post<AdminVideo>(ENDPOINTS.admin.content.videos.unpublish(id), {});
  },

  deleteVideo(id: string): Promise<void> {
    return httpClient.delete<void>(ENDPOINTS.admin.content.videos.delete(id));
  },
};
