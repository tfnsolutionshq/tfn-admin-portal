import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreateIntegrationPayload,
  CreateNotificationTemplatePayload,
  CreateRolePayload,
  NotificationDeliveriesListParams,
  NotificationTemplatesListParams,
  PreviewNotificationTemplatePayload,
  UpdateIntegrationPayload,
  UpdateNotificationChannelsPayload,
  UpdateNotificationTemplatePayload,
  UpdatePlatformSettingsPayload,
  UpdateRoleMatrixPayload,
  UpdateStandardFeePayload,
} from '@/core/api/settings.types';
import { queryKeys } from '@/core/query/queryKeys';
import { settingsService } from '@/services/settings.service';

export function usePlatformSettingsQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.settings.platform(),
    queryFn: () => settingsService.getPlatformSettings(),
    enabled,
  });
}

export function useUpdatePlatformSettingsMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdatePlatformSettingsPayload) =>
      settingsService.updatePlatformSettings(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.settings.platform() });
      qc.invalidateQueries({ queryKey: queryKeys.admin.settings.integrations() });
    },
  });
}

export function useStandardFeeQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.settings.standardFee(),
    queryFn: () => settingsService.getStandardFee(),
    enabled,
  });
}

export function useUpdateStandardFeeMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateStandardFeePayload) => settingsService.updateStandardFee(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.settings.standardFee() });
      qc.invalidateQueries({ queryKey: queryKeys.admin.settings.platform() });
    },
  });
}

export function useIntegrationsStatusQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.settings.integrations(),
    queryFn: () => settingsService.getIntegrationsStatus(),
    enabled,
  });
}

export function useCreateIntegrationMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateIntegrationPayload) => settingsService.createIntegration(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.settings.integrations() });
      qc.invalidateQueries({ queryKey: queryKeys.admin.settings.platform() });
    },
  });
}

export function useUpdateIntegrationMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ key, payload }: { key: string; payload: UpdateIntegrationPayload }) =>
      settingsService.updateIntegration(key, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.settings.integrations() });
      qc.invalidateQueries({ queryKey: queryKeys.admin.settings.platform() });
    },
  });
}

export function useDeleteIntegrationMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (key: string) => settingsService.deleteIntegration(key),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.settings.integrations() });
      qc.invalidateQueries({ queryKey: queryKeys.admin.settings.platform() });
    },
  });
}

export function useUploadBrandingLogoMutation() {
  return useMutation({
    mutationFn: (file: File) => settingsService.uploadBrandingLogo(file),
  });
}

export function useMediaFileQuery(id: string | null | undefined, enabled = true) {
  return useQuery({
    queryKey: ['admin', 'files', 'detail', id || ''] as const,
    queryFn: () => settingsService.getMediaFile(id!),
    enabled: Boolean(id) && enabled,
    staleTime: 5 * 60 * 1000,
  });
}

/* ===== Notification Templates, Channels & Deliveries ===== */

export function useNotificationTemplatesListQuery(
  params?: NotificationTemplatesListParams,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.admin.settings.notificationTemplates.list(
      (params ?? {}) as Record<string, unknown>,
    ),
    queryFn: () => settingsService.listNotificationTemplates(params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useNotificationTemplateDetailQuery(
  id: string | null | undefined,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.admin.settings.notificationTemplates.detail(id || ''),
    queryFn: () => settingsService.getNotificationTemplate(id!),
    enabled: Boolean(id) && enabled,
  });
}

export function useCreateNotificationTemplateMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateNotificationTemplatePayload) =>
      settingsService.createNotificationTemplate(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.settings.notificationTemplates.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.settings.notificationChannels() });
    },
  });
}

export function useUpdateNotificationTemplateMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateNotificationTemplatePayload;
    }) => settingsService.updateNotificationTemplate(id, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.settings.notificationTemplates.all });
      qc.invalidateQueries({
        queryKey: queryKeys.admin.settings.notificationTemplates.detail(vars.id),
      });
    },
  });
}

export function useDeleteNotificationTemplateMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => settingsService.deleteNotificationTemplate(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.settings.notificationTemplates.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.settings.notificationChannels() });
    },
  });
}

export function usePreviewNotificationTemplateMutation() {
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: PreviewNotificationTemplatePayload;
    }) => settingsService.previewNotificationTemplate(id, payload),
  });
}

export function useNotificationChannelsQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.settings.notificationChannels(),
    queryFn: () => settingsService.getNotificationChannels(),
    enabled,
  });
}

export function useUpdateNotificationChannelsMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateNotificationChannelsPayload) =>
      settingsService.updateNotificationChannels(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.settings.notificationChannels() });
    },
  });
}

export function useNotificationDeliveriesQuery(
  params?: NotificationDeliveriesListParams,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.admin.settings.notificationDeliveries(
      (params ?? {}) as Record<string, unknown>,
    ),
    queryFn: () => settingsService.listNotificationDeliveries(params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

/* ===== Roles & Permission Matrix ===== */

export function usePermissionMatrixQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.roles.permissionMatrix(),
    queryFn: () => settingsService.getPermissionMatrix(),
    enabled,
  });
}

export function useRoleDetailQuery(id: string | null | undefined, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.roles.detail(id || ''),
    queryFn: () => settingsService.getRoleDetail(id!),
    enabled: Boolean(id) && enabled,
  });
}

export function useCreateRoleMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateRolePayload) => settingsService.createRole(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.roles.all });
    },
  });
}

export function useUpdateRoleMatrixMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateRoleMatrixPayload }) =>
      settingsService.updateRoleMatrix(id, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.roles.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.roles.detail(vars.id) });
      qc.invalidateQueries({ queryKey: queryKeys.auth.me() });
    },
  });
}
