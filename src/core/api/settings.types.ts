import type { PaginatedResponse } from './types';

export interface PlatformProfileSettings {
  name?: string | null;
  domain?: string | null;
  currency?: string | null;
  timezone?: string | null;
  [key: string]: unknown;
}

export interface PlatformBrandingSettings {
  primary_color?: string | null;
  secondary_color?: string | null;
  logo_media_id?: string | null;
  logo_url?: string | null;
  logo?: {
    id?: string;
    download_url?: string | null;
    url?: string | null;
    original_name?: string | null;
  } | null;
  logo_media?: {
    id?: string;
    download_url?: string | null;
    url?: string | null;
    original_name?: string | null;
  } | null;
  [key: string]: unknown;
}

export interface PlatformFeatureFlags {
  hub?: boolean;
  corporate?: boolean;
  kids?: boolean;
  talent?: boolean;
  careers?: boolean;
  [key: string]: boolean | undefined;
}

export interface PlatformIntegrationFlags {
  paystack?: boolean;
  flutterwave?: boolean;
  zoom?: boolean;
  whatsapp?: boolean;
  smtp?: boolean;
  [key: string]: boolean | undefined;
}

export interface PlatformPricingSettings {
  standard_fee?: string | number | null;
  standard_fee_kobo?: number | null;
  [key: string]: unknown;
}

export interface StandardFeeResponse {
  fee?: string | number | null;
  fee_kobo?: number | null;
  amount?: string | number | null;
  standard_fee?: string | number | null;
  [key: string]: unknown;
}

export interface UpdateStandardFeePayload {
  fee: string;
}

export interface PlatformSettingsResponse {
  profile?: PlatformProfileSettings;
  pricing?: PlatformPricingSettings;
  branding?: PlatformBrandingSettings;
  features?: PlatformFeatureFlags;
  integrations?: PlatformIntegrationFlags;
  standard_fee?: string | number | null;
  [key: string]: unknown;
}

export interface UpdatePlatformSettingsPayload {
  profile?: Partial<PlatformProfileSettings>;
  pricing?: {
    standard_fee?: string;
  };
  branding?: {
    primary_color?: string;
    secondary_color?: string;
    logo_media_id?: string | null;
  };
  features?: Partial<PlatformFeatureFlags>;
  integrations?: Partial<PlatformIntegrationFlags>;
}

export interface AdminIntegrationItem {
  key?: string;
  id?: string;
  name?: string;
  label?: string;
  category?: string | null;
  description?: string | null;
  public_key?: string | null;
  api_key?: string | null;
  webhook_url?: string | null;
  enabled?: boolean;
  connected?: boolean;
  configured?: boolean;
  is_enabled?: boolean;
  is_connected?: boolean;
  is_custom?: boolean;
  status?: string | null;
  [key: string]: unknown;
}

export type IntegrationsStatusResponse =
  | AdminIntegrationItem[]
  | Record<string, unknown>;

export interface CreateIntegrationPayload {
  name: string;
  key?: string;
  category?: string;
  description?: string;
  public_key?: string;
  secret_key?: string;
  webhook_url?: string;
  enabled?: boolean;
}

export interface UpdateIntegrationPayload {
  name?: string;
  category?: string;
  description?: string | null;
  public_key?: string | null;
  secret_key?: string;
  webhook_url?: string | null;
  enabled?: boolean;
}

/* ===== Notification Templates, Channels & Delivery Log ===== */

export interface NotificationTemplatesListParams {
  page?: number;
  per_page?: number;
  q?: string;
  key?: string;
  sort?: string;
}

export interface AdminNotificationTemplate {
  id: string;
  key: string;
  name?: string | null;
  label?: string | null;
  description?: string | null;
  subject?: string | null;
  body?: string | null;
  placeholders?: string[] | null;
  available_placeholders?: string[] | null;
  automatic_enabled?: boolean | null;
  is_scheduled?: boolean | null;
  updated_at?: string | null;
  created_at?: string | null;
  [key: string]: unknown;
}

export type AdminNotificationTemplatesListResponse = PaginatedResponse<AdminNotificationTemplate>;

export interface UpdateNotificationTemplatePayload {
  subject?: string;
  body?: string;
  automatic_enabled?: boolean;
}

export interface CreateNotificationTemplatePayload {
  key: string;
  label?: string;
  name?: string;
  description?: string;
  subject: string;
  body: string;
  automatic_enabled?: boolean;
}

export interface PreviewNotificationTemplatePayload {
  subject: string;
  body: string;
}

export interface NotificationTemplatePreviewResponse {
  subject?: string | null;
  body?: string | null;
  rendered_subject?: string | null;
  rendered_body?: string | null;
  [key: string]: unknown;
}

export interface ChannelFlags {
  email: boolean;
  whatsapp: boolean;
  in_app: boolean;
}

export type NotificationChannelsResponse = Record<string, unknown>;

export interface UpdateNotificationChannelsPayload {
  templates: Record<string, ChannelFlags>;
}

export interface NotificationDeliveriesListParams {
  page?: number;
  per_page?: number;
  q?: string;
  template?: string;
  channel?: string;
  status?: string;
  from?: string;
  to?: string;
  sort?: string;
}

export interface AdminNotificationDelivery {
  id: string;
  template?: string | null;
  template_key?: string | null;
  template_name?: string | null;
  channel?: string | null;
  status?: string | null;
  recipient?: string | { name?: string; email?: string; phone?: string } | null;
  recipient_name?: string | null;
  recipient_email?: string | null;
  to?: string | null;
  subject?: string | null;
  error?: string | null;
  error_message?: string | null;
  sent_at?: string | null;
  created_at?: string | null;
  [key: string]: unknown;
}

export type AdminNotificationDeliveriesListResponse = PaginatedResponse<AdminNotificationDelivery>;

/* ===== Roles & Permission Matrix ===== */

export type PermissionLevel = 'none' | 'read' | 'write' | 'delete';

export type PermissionLevelEntry =
  | PermissionLevel
  | string
  | {
      level?: PermissionLevel | string | null;
      custom?: boolean;
    };

export interface RoleMatrixRecord {
  id: string;
  name: string;
  label?: string | null;
  is_system?: boolean;
  editable?: boolean;
  users_count?: number | null;
  levels?: Record<string, PermissionLevelEntry> | null;
  matrix?: Record<string, PermissionLevelEntry> | null;
  permissions?: string[] | null;
  [key: string]: unknown;
}

export type PermissionMatrixResponse = Record<string, unknown>;

export interface CreateRolePayload {
  name: string;
  copy_from?: string | null;
}

export interface UpdateRoleMatrixPayload {
  levels: Record<string, PermissionLevel>;
}
