import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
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
import { queryKeys } from '@/core/query/queryKeys';
import { cmsService } from '@/services/cms.service';

/* ===== Blog Categories ===== */

export function useBlogCategoriesQuery(params?: BlogCategoriesListParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.content.blogCategories.list((params ?? {}) as Record<string, unknown>),
    queryFn: () => cmsService.listBlogCategories(params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useCreateBlogCategoryMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateBlogCategoryPayload) => cmsService.createBlogCategory(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.blogCategories.all });
    },
  });
}

export function useUpdateBlogCategoryMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateBlogCategoryPayload }) =>
      cmsService.updateBlogCategory(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.blogCategories.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.blog.all });
    },
  });
}

export function useDeleteBlogCategoryMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cmsService.deleteBlogCategory(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.blogCategories.all });
    },
  });
}

/* ===== Blog Posts ===== */

export function useBlogPostsListQuery(params?: BlogPostsListParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.content.blog.list((params ?? {}) as Record<string, unknown>),
    queryFn: () => cmsService.listBlogPosts(params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useBlogPostDetailQuery(id: string | null | undefined, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.content.blog.detail(id || ''),
    queryFn: () => cmsService.getBlogPost(id!),
    enabled: Boolean(id) && enabled,
  });
}

export function useCreateBlogPostMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateBlogPostPayload) => cmsService.createBlogPost(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.blog.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.blogCategories.all });
    },
  });
}

export function useUpdateBlogPostMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateBlogPostPayload }) =>
      cmsService.updateBlogPost(id, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.blog.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.blog.detail(vars.id) });
    },
  });
}

export function useUploadBlogMediaMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, file, altText }: { id: string; file: File; altText?: string }) =>
      cmsService.uploadBlogMedia(id, file, altText),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.blog.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.blog.detail(vars.id) });
    },
  });
}

export function usePublishBlogPostMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload?: PublishBlogPostPayload }) =>
      cmsService.publishBlogPost(id, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.blog.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.blog.detail(vars.id) });
    },
  });
}

export function useUnpublishBlogPostMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cmsService.unpublishBlogPost(id),
    onSuccess: (_data, id) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.blog.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.blog.detail(id) });
    },
  });
}

export function useDeleteBlogPostMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cmsService.deleteBlogPost(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.blog.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.blogCategories.all });
    },
  });
}

/* ===== Success Stories ===== */

export function useStoriesListQuery(params?: StoriesListParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.content.stories.list((params ?? {}) as Record<string, unknown>),
    queryFn: () => cmsService.listStories(params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useStoryDetailQuery(id: string | null | undefined, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.content.stories.detail(id || ''),
    queryFn: () => cmsService.getStory(id!),
    enabled: Boolean(id) && enabled,
  });
}

export function useCreateStoryMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateStoryPayload) => cmsService.createStory(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.stories.all });
    },
  });
}

export function useUpdateStoryMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateStoryPayload }) =>
      cmsService.updateStory(id, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.stories.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.stories.detail(vars.id) });
    },
  });
}

export function useUploadStoryMediaMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, file, altText }: { id: string; file: File; altText?: string }) =>
      cmsService.uploadStoryMedia(id, file, altText),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.stories.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.stories.detail(vars.id) });
    },
  });
}

export function usePublishStoryMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cmsService.publishStory(id),
    onSuccess: (_data, id) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.stories.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.stories.detail(id) });
    },
  });
}

export function useUnpublishStoryMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cmsService.unpublishStory(id),
    onSuccess: (_data, id) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.stories.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.stories.detail(id) });
    },
  });
}

export function useDeleteStoryMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cmsService.deleteStory(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.stories.all });
    },
  });
}

/* ===== Talent Profiles ===== */

export function useTalentListQuery(params?: TalentListParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.content.talent.list((params ?? {}) as Record<string, unknown>),
    queryFn: () => cmsService.listTalent(params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useTalentDetailQuery(id: string | null | undefined, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.content.talent.detail(id || ''),
    queryFn: () => cmsService.getTalent(id!),
    enabled: Boolean(id) && enabled,
  });
}

export function useCreateTalentMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateTalentPayload) => cmsService.createTalent(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.talent.all });
    },
  });
}

export function useUpdateTalentMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateTalentPayload }) =>
      cmsService.updateTalent(id, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.talent.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.talent.detail(vars.id) });
    },
  });
}

export function useUploadTalentMediaMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, file, altText }: { id: string; file: File; altText?: string }) =>
      cmsService.uploadTalentMedia(id, file, altText),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.talent.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.talent.detail(vars.id) });
    },
  });
}

export function useRecordTalentConsentMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: RecordTalentConsentPayload }) =>
      cmsService.recordTalentConsent(id, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.talent.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.talent.detail(vars.id) });
    },
  });
}

export function usePublishTalentMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cmsService.publishTalent(id),
    onSuccess: (_data, id) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.talent.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.talent.detail(id) });
    },
  });
}

export function useUnpublishTalentMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cmsService.unpublishTalent(id),
    onSuccess: (_data, id) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.talent.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.talent.detail(id) });
    },
  });
}

export function useDeleteTalentMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cmsService.deleteTalent(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.talent.all });
    },
  });
}

/* ===== Careers ===== */

export function useCareersListQuery(params?: CareersListParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.content.careers.list((params ?? {}) as Record<string, unknown>),
    queryFn: () => cmsService.listCareers(params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useCareerDetailQuery(id: string | null | undefined, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.content.careers.detail(id || ''),
    queryFn: () => cmsService.getCareer(id!),
    enabled: Boolean(id) && enabled,
  });
}

export function useCreateCareerMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateCareerPayload) => cmsService.createCareer(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.careers.all });
    },
  });
}

export function useUpdateCareerMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateCareerPayload }) =>
      cmsService.updateCareer(id, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.careers.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.careers.detail(vars.id) });
    },
  });
}

export function usePublishCareerMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cmsService.publishCareer(id),
    onSuccess: (_data, id) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.careers.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.careers.detail(id) });
    },
  });
}

export function useUnpublishCareerMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cmsService.unpublishCareer(id),
    onSuccess: (_data, id) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.careers.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.careers.detail(id) });
    },
  });
}

export function useDeleteCareerMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cmsService.deleteCareer(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.careers.all });
    },
  });
}

/* ===== FAQs ===== */

export function useFaqsListQuery(params?: FaqsListParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.content.faqs.list((params ?? {}) as Record<string, unknown>),
    queryFn: () => cmsService.listFaqs(params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useFaqDetailQuery(id: string | null | undefined, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.content.faqs.detail(id || ''),
    queryFn: () => cmsService.getFaq(id!),
    enabled: Boolean(id) && enabled,
  });
}

export function useCreateFaqMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateFaqPayload) => cmsService.createFaq(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.faqs.all });
    },
  });
}

export function useUpdateFaqMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateFaqPayload }) =>
      cmsService.updateFaq(id, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.faqs.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.faqs.detail(vars.id) });
    },
  });
}

export function usePublishFaqMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cmsService.publishFaq(id),
    onSuccess: (_data, id) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.faqs.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.faqs.detail(id) });
    },
  });
}

export function useUnpublishFaqMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cmsService.unpublishFaq(id),
    onSuccess: (_data, id) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.faqs.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.faqs.detail(id) });
    },
  });
}

export function useDeleteFaqMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cmsService.deleteFaq(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.faqs.all });
    },
  });
}

/* ===== Video Categories ===== */

export function useVideoCategoriesQuery(params?: VideoCategoriesListParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.content.videoCategories.list(
      (params ?? {}) as Record<string, unknown>,
    ),
    queryFn: () => cmsService.listVideoCategories(params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useCreateVideoCategoryMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateVideoCategoryPayload) => cmsService.createVideoCategory(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.videoCategories.all });
    },
  });
}

export function useUpdateVideoCategoryMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateVideoCategoryPayload }) =>
      cmsService.updateVideoCategory(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.videoCategories.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.videos.all });
    },
  });
}

export function useDeleteVideoCategoryMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cmsService.deleteVideoCategory(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.videoCategories.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.videos.all });
    },
  });
}

/* ===== Videos ===== */

export function useVideosListQuery(params?: VideosListParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.content.videos.list((params ?? {}) as Record<string, unknown>),
    queryFn: () => cmsService.listVideos(params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useVideoDetailQuery(id: string | null | undefined, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.content.videos.detail(id || ''),
    queryFn: () => cmsService.getVideo(id!),
    enabled: Boolean(id) && enabled,
  });
}

export function useCreateVideoMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateVideoPayload) => cmsService.createVideo(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.videos.all });
    },
  });
}

export function useUpdateVideoMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateVideoPayload }) =>
      cmsService.updateVideo(id, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.videos.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.videos.detail(vars.id) });
    },
  });
}

export function useUploadVideoMediaMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, file, altText }: { id: string; file: File; altText?: string }) =>
      cmsService.uploadVideoMedia(id, file, altText),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.videos.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.videos.detail(vars.id) });
    },
  });
}

export function usePublishVideoMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cmsService.publishVideo(id),
    onSuccess: (_data, id) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.videos.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.videos.detail(id) });
    },
  });
}

export function useUnpublishVideoMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cmsService.unpublishVideo(id),
    onSuccess: (_data, id) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.videos.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.videos.detail(id) });
    },
  });
}

export function useDeleteVideoMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cmsService.deleteVideo(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.content.videos.all });
    },
  });
}
