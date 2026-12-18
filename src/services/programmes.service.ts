import { ENDPOINTS, httpClient, type PaginatedResponse } from '@/core/api';
import type {
  CertificationItem,
  CertificationPayload,
  CertificationsParams,
  ChangeProgrammeStatusPayload,
  CreateProgrammeCategoryPayload,
  CreateProgrammePayload,
  PreviewProgrammePayload,
  ProgrammeCategoriesParams,
  ProgrammeCategoryItem,
  ProgrammeItem,
  ProgrammesListParams,
  ProgrammeVersionItem,
  ProgrammeVersionsParams,
  ReorderModulesPayload,
  SetCertificationsPayload,
  SetTagsPayload,
  SetToolsPayload,
  SyncCurriculumPayload,
  UpdateProgrammePayload,
  UpdateWebsiteSettingsPayload,
  UploadedFileItem,
} from '@/core/api/programmes.types';

function toQueryString(entries: Record<string, string | number | undefined>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(entries)) {
    if (v !== undefined && v !== '') qs.set(k, String(v));
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export const programmesService = {
  /* ===== Categories & Certifications ===== */

  listCategories(
    params?: ProgrammeCategoriesParams,
  ): Promise<PaginatedResponse<ProgrammeCategoryItem>> {
    const query = toQueryString({
      page: params?.page ?? 1,
      per_page: params?.per_page ?? 15,
      q: params?.q,
      'filter[slug]': params?.slug,
      sort: params?.sort ?? 'sort_order',
    });
    return httpClient.getRaw<PaginatedResponse<ProgrammeCategoryItem>>(
      `${ENDPOINTS.admin.programmes.categories}${query}`,
    );
  },

  createCategory(payload: CreateProgrammeCategoryPayload): Promise<ProgrammeCategoryItem> {
    return httpClient.post<ProgrammeCategoryItem>(
      ENDPOINTS.admin.programmes.categories,
      payload,
    );
  },

  listCertifications(
    params?: CertificationsParams,
  ): Promise<PaginatedResponse<CertificationItem>> {
    const query = toQueryString({
      page: params?.page ?? 1,
      per_page: params?.per_page ?? 15,
      q: params?.q,
      'filter[name]': params?.name,
      sort: params?.sort ?? 'name',
    });
    return httpClient.getRaw<PaginatedResponse<CertificationItem>>(
      `${ENDPOINTS.admin.programmes.certifications}${query}`,
    );
  },

  getCertification(id: string): Promise<CertificationItem> {
    return httpClient.get<CertificationItem>(ENDPOINTS.admin.programmes.certificationDetail(id));
  },

  createCertification(payload: CertificationPayload): Promise<CertificationItem> {
    return httpClient.post<CertificationItem>(
      ENDPOINTS.admin.programmes.certifications,
      payload,
    );
  },

  renameCertification(id: string, payload: CertificationPayload): Promise<CertificationItem> {
    return httpClient.patch<CertificationItem>(
      ENDPOINTS.admin.programmes.certificationDetail(id),
      payload,
    );
  },

  deleteCertification(id: string): Promise<unknown> {
    return httpClient.delete(ENDPOINTS.admin.programmes.certificationDetail(id));
  },

  /* ===== Programmes (16 endpoints) ===== */

  listProgrammes(params?: ProgrammesListParams): Promise<PaginatedResponse<ProgrammeItem>> {
    const query = toQueryString({
      page: params?.page ?? 1,
      per_page: params?.per_page ?? 15,
      q: params?.q,
      'filter[status]': params?.status,
      'filter[category_id]': params?.category_id,
      'filter[is_featured]':
        params?.is_featured !== undefined ? String(params.is_featured) : undefined,
      'filter[is_kids]': params?.is_kids !== undefined ? String(params.is_kids) : undefined,
      sort: params?.sort ?? 'sort_order',
    });
    return httpClient.getRaw<PaginatedResponse<ProgrammeItem>>(
      `${ENDPOINTS.admin.programmes.list}${query}`,
    );
  },

  createProgramme(payload: CreateProgrammePayload): Promise<ProgrammeItem> {
    return httpClient.post<ProgrammeItem>(ENDPOINTS.admin.programmes.create, payload);
  },

  getProgramme(id: string): Promise<ProgrammeItem> {
    return httpClient.get<ProgrammeItem>(ENDPOINTS.admin.programmes.detail(id));
  },

  updateProgramme(id: string, payload: UpdateProgrammePayload): Promise<ProgrammeItem> {
    return httpClient.patch<ProgrammeItem>(ENDPOINTS.admin.programmes.update(id), payload);
  },

  syncCurriculum(id: string, payload: SyncCurriculumPayload): Promise<ProgrammeItem> {
    return httpClient.put<ProgrammeItem>(ENDPOINTS.admin.programmes.curriculum(id), payload);
  },

  reorderModules(
    id: string,
    levelId: string,
    payload: ReorderModulesPayload,
  ): Promise<unknown> {
    return httpClient.put(ENDPOINTS.admin.programmes.reorderModules(id, levelId), payload);
  },

  setCertifications(id: string, payload: SetCertificationsPayload): Promise<ProgrammeItem> {
    return httpClient.put<ProgrammeItem>(
      ENDPOINTS.admin.programmes.certificationsOf(id),
      payload,
    );
  },

  setTags(id: string, payload: SetTagsPayload): Promise<ProgrammeItem> {
    return httpClient.put<ProgrammeItem>(ENDPOINTS.admin.programmes.tags(id), payload);
  },

  setTools(id: string, payload: SetToolsPayload): Promise<ProgrammeItem> {
    return httpClient.put<ProgrammeItem>(ENDPOINTS.admin.programmes.tools(id), payload);
  },

  updateWebsiteSettings(
    id: string,
    payload: UpdateWebsiteSettingsPayload,
  ): Promise<ProgrammeItem> {
    return httpClient.put<ProgrammeItem>(ENDPOINTS.admin.programmes.website(id), payload);
  },

  previewProgramme(id: string, payload: PreviewProgrammePayload): Promise<Record<string, unknown>> {
    return httpClient.post<Record<string, unknown>>(
      ENDPOINTS.admin.programmes.preview(id),
      payload,
    );
  },

  changeStatus(id: string, payload: ChangeProgrammeStatusPayload): Promise<ProgrammeItem> {
    return httpClient.put<ProgrammeItem>(ENDPOINTS.admin.programmes.status(id), payload);
  },

  publishVersion(id: string): Promise<ProgrammeVersionItem> {
    return httpClient.post<ProgrammeVersionItem>(
      ENDPOINTS.admin.programmes.publishVersion(id),
      {},
    );
  },

  listVersions(
    id: string,
    params?: ProgrammeVersionsParams,
  ): Promise<PaginatedResponse<ProgrammeVersionItem>> {
    const query = toQueryString({
      page: params?.page ?? 1,
      per_page: params?.per_page ?? 15,
      sort: params?.sort ?? '-version',
    });
    return httpClient.getRaw<PaginatedResponse<ProgrammeVersionItem>>(
      `${ENDPOINTS.admin.programmes.versions(id)}${query}`,
    );
  },

  getVersion(id: string, versionNumber: number | string): Promise<ProgrammeVersionItem> {
    return httpClient.get<ProgrammeVersionItem>(
      ENDPOINTS.admin.programmes.versionDetail(id, versionNumber),
    );
  },

  deleteProgramme(id: string): Promise<unknown> {
    return httpClient.delete(ENDPOINTS.admin.programmes.delete(id));
  },

  uploadFile(file: File, collection = 'syllabus', altText?: string): Promise<UploadedFileItem> {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('collection', collection);
    if (altText) fd.append('alt_text', altText);
    return httpClient.postForm<UploadedFileItem>(ENDPOINTS.admin.files.upload, fd);
  },
};
