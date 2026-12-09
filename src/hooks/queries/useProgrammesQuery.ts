import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CertificationPayload,
  CertificationsParams,
  ChangeProgrammeStatusPayload,
  CreateProgrammeCategoryPayload,
  CreateProgrammePayload,
  PreviewProgrammePayload,
  ProgrammeCategoriesParams,
  ProgrammesListParams,
  ProgrammeVersionsParams,
  ReorderModulesPayload,
  SetCertificationsPayload,
  SetTagsPayload,
  SetToolsPayload,
  SyncCurriculumPayload,
  UpdateProgrammePayload,
  UpdateWebsiteSettingsPayload,
} from '@/core/api/programmes.types';
import { queryKeys } from '@/core/query';
import { programmesService } from '@/services/programmes.service';

/* ===== Categories & Certifications ===== */

export function useProgrammeCategoriesQuery(
  params?: ProgrammeCategoriesParams,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.admin.programmes.categories(
      params as Record<string, unknown> | undefined,
    ),
    queryFn: () => programmesService.listCategories(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useCertificationsListQuery(params?: CertificationsParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.programmes.certifications.list(
      params as Record<string, unknown> | undefined,
    ),
    queryFn: () => programmesService.listCertifications(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useCertificationDetailQuery(id: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.programmes.certifications.detail(id),
    queryFn: () => programmesService.getCertification(id),
    enabled: enabled && Boolean(id),
  });
}

export function useCreateProgrammeCategoryMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateProgrammeCategoryPayload) =>
      programmesService.createCategory(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.programmes.all });
    },
  });
}

export function useCreateCertificationMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CertificationPayload) =>
      programmesService.createCertification(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.programmes.certifications.all });
    },
  });
}

export function useRenameCertificationMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: CertificationPayload }) =>
      programmesService.renameCertification(id, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: queryKeys.admin.programmes.certifications.detail(vars.id),
      });
      qc.invalidateQueries({ queryKey: queryKeys.admin.programmes.certifications.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.programmes.all });
    },
  });
}

export function useDeleteCertificationMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => programmesService.deleteCertification(id),
    onSuccess: (_data, id) => {
      qc.removeQueries({
        queryKey: queryKeys.admin.programmes.certifications.detail(id),
      });
      qc.invalidateQueries({ queryKey: queryKeys.admin.programmes.certifications.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.programmes.all });
    },
  });
}

/* ===== Programmes ===== */

function invalidateProgrammeCaches(qc: ReturnType<typeof useQueryClient>, id?: string) {
  if (id) {
    qc.invalidateQueries({ queryKey: queryKeys.admin.programmes.detail(id) });
  }
  qc.invalidateQueries({ queryKey: queryKeys.admin.programmes.all });
  qc.invalidateQueries({ queryKey: queryKeys.admin.cohorts.all });
  qc.invalidateQueries({ queryKey: queryKeys.admin.dashboard() });
}

export function useProgrammesListQuery(params?: ProgrammesListParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.programmes.list(params as Record<string, unknown> | undefined),
    queryFn: () => programmesService.listProgrammes(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useProgrammeDetailQuery(id: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.programmes.detail(id),
    queryFn: () => programmesService.getProgramme(id),
    enabled: enabled && Boolean(id),
  });
}

export function useProgrammeVersionsQuery(
  id: string,
  params?: ProgrammeVersionsParams,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.admin.programmes.versions(
      id,
      params as Record<string, unknown> | undefined,
    ),
    queryFn: () => programmesService.listVersions(id, params),
    placeholderData: keepPreviousData,
    enabled: enabled && Boolean(id),
  });
}

export function useProgrammeVersionDetailQuery(
  id: string,
  versionNumber: number | string,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.admin.programmes.versionDetail(id, versionNumber),
    queryFn: () => programmesService.getVersion(id, versionNumber),
    enabled: enabled && Boolean(id) && versionNumber !== '' && versionNumber !== undefined,
  });
}

export function useCreateProgrammeMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateProgrammePayload) => programmesService.createProgramme(payload),
    onSuccess: () => invalidateProgrammeCaches(qc),
  });
}

export function useUpdateProgrammeMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateProgrammePayload }) =>
      programmesService.updateProgramme(id, payload),
    onSuccess: (_data, vars) => invalidateProgrammeCaches(qc, vars.id),
  });
}

export function useSyncCurriculumMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: SyncCurriculumPayload }) =>
      programmesService.syncCurriculum(id, payload),
    onSuccess: (_data, vars) => invalidateProgrammeCaches(qc, vars.id),
  });
}

export function useReorderModulesMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      levelId,
      payload,
    }: {
      id: string;
      levelId: string;
      payload: ReorderModulesPayload;
    }) => programmesService.reorderModules(id, levelId, payload),
    onSuccess: (_data, vars) => invalidateProgrammeCaches(qc, vars.id),
  });
}

export function useSetProgrammeCertificationsMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: SetCertificationsPayload }) =>
      programmesService.setCertifications(id, payload),
    onSuccess: (_data, vars) => {
      invalidateProgrammeCaches(qc, vars.id);
      qc.invalidateQueries({ queryKey: queryKeys.admin.programmes.certifications.all });
    },
  });
}

export function useSetProgrammeTagsMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: SetTagsPayload }) =>
      programmesService.setTags(id, payload),
    onSuccess: (_data, vars) => invalidateProgrammeCaches(qc, vars.id),
  });
}

export function useSetProgrammeToolsMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: SetToolsPayload }) =>
      programmesService.setTools(id, payload),
    onSuccess: (_data, vars) => invalidateProgrammeCaches(qc, vars.id),
  });
}

export function useUpdateProgrammeWebsiteMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateWebsiteSettingsPayload }) =>
      programmesService.updateWebsiteSettings(id, payload),
    onSuccess: (_data, vars) => invalidateProgrammeCaches(qc, vars.id),
  });
}

export function usePreviewProgrammeMutation() {
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: PreviewProgrammePayload }) =>
      programmesService.previewProgramme(id, payload),
  });
}

export function useChangeProgrammeStatusMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ChangeProgrammeStatusPayload }) =>
      programmesService.changeStatus(id, payload),
    onSuccess: (_data, vars) => invalidateProgrammeCaches(qc, vars.id),
  });
}

export function usePublishProgrammeVersionMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => programmesService.publishVersion(id),
    onSuccess: (_data, id) => {
      invalidateProgrammeCaches(qc, id);
      qc.invalidateQueries({ queryKey: queryKeys.admin.programmes.versions(id) });
    },
  });
}

export function useDeleteProgrammeMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => programmesService.deleteProgramme(id),
    onSuccess: (_data, id) => {
      qc.removeQueries({ queryKey: queryKeys.admin.programmes.detail(id) });
      invalidateProgrammeCaches(qc);
    },
  });
}

export function useUploadProgrammeFileMutation() {
  return useMutation({
    mutationFn: ({
      file,
      collection = 'syllabus',
      altText,
    }: {
      file: File;
      collection?: string;
      altText?: string;
    }) => programmesService.uploadFile(file, collection, altText),
  });
}
