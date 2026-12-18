import { ENDPOINTS, httpClient } from '@/core/api';
import type {
  AdminIntegrationItem,
  AdminNotificationDeliveriesListResponse,
  AdminNotificationTemplate,
  AdminNotificationTemplatesListResponse,
  CreateIntegrationPayload,
  CreateNotificationTemplatePayload,
  CreateRolePayload,
  IntegrationsStatusResponse,
  NotificationChannelsResponse,
  NotificationDeliveriesListParams,
  NotificationTemplatePreviewResponse,
  NotificationTemplatesListParams,
  PermissionMatrixResponse,
  PlatformSettingsResponse,
  PreviewNotificationTemplatePayload,
  RoleMatrixRecord,
  StandardFeeResponse,
  UpdateIntegrationPayload,
  UpdateNotificationChannelsPayload,
  UpdateNotificationTemplatePayload,
  UpdatePlatformSettingsPayload,
  UpdateRoleMatrixPayload,
  UpdateStandardFeePayload,
} from '@/core/api/settings.types';

export interface UploadedLogoFile {
  id: string;
  download_url?: string | null;
  url?: string | null;
  [key: string]: unknown;
}

export const settingsService = {
  getPlatformSettings(): Promise<PlatformSettingsResponse> {
    return httpClient.get<PlatformSettingsResponse>(ENDPOINTS.admin.settings.platform);
  },

  updatePlatformSettings(
    payload: UpdatePlatformSettingsPayload,
  ): Promise<PlatformSettingsResponse> {
    return httpClient.put<PlatformSettingsResponse>(ENDPOINTS.admin.settings.platform, payload);
  },

  getStandardFee(): Promise<StandardFeeResponse> {
    return httpClient.get<StandardFeeResponse>(ENDPOINTS.admin.settings.standardFee);
  },

  updateStandardFee(payload: UpdateStandardFeePayload): Promise<StandardFeeResponse> {
    return httpClient.put<StandardFeeResponse>(ENDPOINTS.admin.settings.standardFee, payload);
  },

  getIntegrationsStatus(): Promise<IntegrationsStatusResponse> {
    return httpClient.get<IntegrationsStatusResponse>(ENDPOINTS.admin.settings.integrations);
  },

  createIntegration(payload: CreateIntegrationPayload): Promise<AdminIntegrationItem> {
    return httpClient.post<AdminIntegrationItem>(ENDPOINTS.admin.settings.integrations, payload);
  },

  updateIntegration(key: string, payload: UpdateIntegrationPayload): Promise<AdminIntegrationItem> {
    return httpClient.patch<AdminIntegrationItem>(
      ENDPOINTS.admin.settings.integrationDetail(key),
      payload,
    );
  },

  deleteIntegration(key: string): Promise<void> {
    return httpClient.delete<void>(ENDPOINTS.admin.settings.integrationDetail(key));
  },

  uploadBrandingLogo(file: File): Promise<UploadedLogoFile> {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('collection', 'branding');
    return httpClient.postForm<UploadedLogoFile>(ENDPOINTS.admin.files.upload, fd);
  },

  getMediaFile(id: string): Promise<UploadedLogoFile> {
    return httpClient.get<UploadedLogoFile>(ENDPOINTS.admin.files.detail(id));
  },

  /* ===== Notification Templates, Channels & Deliveries ===== */

  listNotificationTemplates(
    params?: NotificationTemplatesListParams,
  ): Promise<AdminNotificationTemplatesListResponse> {
    const qs = new URLSearchParams();
    if (params?.page !== undefined) qs.set('page', String(params.page));
    if (params?.per_page !== undefined) qs.set('per_page', String(params.per_page));
    if (params?.q && params.q.trim()) qs.set('q', params.q.trim());
    if (params?.key) qs.set('filter[key]', params.key);
    if (params?.sort) qs.set('sort', params.sort);
    const str = qs.toString();
    return httpClient.getRaw<AdminNotificationTemplatesListResponse>(
      `${ENDPOINTS.admin.settings.notificationTemplates.list}${str ? `?${str}` : ''}`,
    );
  },

  getNotificationTemplate(id: string): Promise<AdminNotificationTemplate> {
    return httpClient.get<AdminNotificationTemplate>(
      ENDPOINTS.admin.settings.notificationTemplates.detail(id),
    );
  },

  createNotificationTemplate(
    payload: CreateNotificationTemplatePayload,
  ): Promise<AdminNotificationTemplate> {
    return httpClient.post<AdminNotificationTemplate>(
      ENDPOINTS.admin.settings.notificationTemplates.list,
      payload,
    );
  },

  updateNotificationTemplate(
    id: string,
    payload: UpdateNotificationTemplatePayload,
  ): Promise<AdminNotificationTemplate> {
    return httpClient.patch<AdminNotificationTemplate>(
      ENDPOINTS.admin.settings.notificationTemplates.update(id),
      payload,
    );
  },

  deleteNotificationTemplate(id: string): Promise<void> {
    return httpClient.delete<void>(ENDPOINTS.admin.settings.notificationTemplates.delete(id));
  },

  previewNotificationTemplate(
    id: string,
    payload: PreviewNotificationTemplatePayload,
  ): Promise<NotificationTemplatePreviewResponse> {
    return httpClient.post<NotificationTemplatePreviewResponse>(
      ENDPOINTS.admin.settings.notificationTemplates.preview(id),
      payload,
    );
  },

  getNotificationChannels(): Promise<NotificationChannelsResponse> {
    return httpClient.get<NotificationChannelsResponse>(
      ENDPOINTS.admin.settings.notificationChannels,
    );
  },

  updateNotificationChannels(
    payload: UpdateNotificationChannelsPayload,
  ): Promise<NotificationChannelsResponse> {
    return httpClient.put<NotificationChannelsResponse>(
      ENDPOINTS.admin.settings.notificationChannels,
      payload,
    );
  },

  listNotificationDeliveries(
    params?: NotificationDeliveriesListParams,
  ): Promise<AdminNotificationDeliveriesListResponse> {
    const qs = new URLSearchParams();
    if (params?.page !== undefined) qs.set('page', String(params.page));
    if (params?.per_page !== undefined) qs.set('per_page', String(params.per_page));
    if (params?.q && params.q.trim()) qs.set('q', params.q.trim());
    if (params?.template) qs.set('filter[template]', params.template);
    if (params?.channel) qs.set('filter[channel]', params.channel);
    if (params?.status) qs.set('filter[status]', params.status);
    if (params?.from) qs.set('filter[from]', params.from);
    if (params?.to) qs.set('filter[to]', params.to);
    if (params?.sort) qs.set('sort', params.sort);
    const str = qs.toString();
    return httpClient.getRaw<AdminNotificationDeliveriesListResponse>(
      `${ENDPOINTS.admin.settings.notificationDeliveries}${str ? `?${str}` : ''}`,
    );
  },

  /* ===== Roles & Permission Matrix ===== */

  getPermissionMatrix(): Promise<PermissionMatrixResponse> {
    return httpClient.get<PermissionMatrixResponse>(ENDPOINTS.admin.roles.permissionMatrix);
  },

  getRoleDetail(id: string): Promise<RoleMatrixRecord> {
    return httpClient.get<RoleMatrixRecord>(ENDPOINTS.admin.roles.detail(id));
  },

  createRole(payload: CreateRolePayload): Promise<RoleMatrixRecord> {
    return httpClient.post<RoleMatrixRecord>(ENDPOINTS.admin.roles.create, payload);
  },

  updateRoleMatrix(id: string, payload: UpdateRoleMatrixPayload): Promise<RoleMatrixRecord> {
    return httpClient.put<RoleMatrixRecord>(ENDPOINTS.admin.roles.matrix(id), payload);
  },
};
