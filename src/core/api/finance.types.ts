import type { PaginatedResponse } from './types';

export type PaymentStatus =
  | 'pending'
  | 'awaiting_verification'
  | 'paid'
  | 'failed'
  | 'expired'
  | 'refunded';

export type PaymentMethod = 'online' | 'transfer' | 'cash' | 'scholarship_full';

export interface FinanceKpisParams {
  from?: string;
  to?: string;
}

export type FinanceKpisResponse = Record<string, unknown>;

export type FundingSummaryResponse = Record<string, unknown>;

export interface PaymentsListParams {
  page?: number;
  per_page?: number;
  q?: string;
  status?: PaymentStatus | string;
  method?: PaymentMethod | string;
  promo_code_id?: string;
  application_id?: string;
  programme_id?: string;
  cohort_id?: string;
  from?: string;
  to?: string;
  paid_from?: string;
  paid_to?: string;
  sort?: string;
}

export interface PaymentExportParams {
  q?: string;
  status?: PaymentStatus | string;
  method?: PaymentMethod | string;
  promo_code_id?: string;
  application_id?: string;
  programme_id?: string;
  cohort_id?: string;
  from?: string;
  to?: string;
  paid_from?: string;
  paid_to?: string;
}

export interface PaymentHistoryEntry {
  id?: string;
  event?: string;
  action?: string;
  type?: string;
  from_status?: string | null;
  to_status?: string | null;
  status?: string | null;
  description?: string | null;
  note?: string | null;
  message?: string | null;
  actor?: { id?: string; name?: string; email?: string } | string | null;
  actor_name?: string | null;
  created_at?: string | null;
  occurred_at?: string | null;
  [key: string]: unknown;
}

export interface PaymentFundingLine {
  id?: string;
  type?: string;
  kind?: string;
  label?: string;
  description?: string;
  code?: string | null;
  amount?: number | string | null;
  amount_ngn?: number | string | null;
  amount_kobo?: number | null;
  [key: string]: unknown;
}

export interface AdminPayment {
  id: string;
  reference?: string | null;
  narration?: string | null;
  status?: PaymentStatus | string | null;
  method?: PaymentMethod | string | null;
  provider?: string | null;
  gateway?: string | null;
  gateway_reference?: string | null;
  channel?: string | null;
  currency?: string | null;
  amount_due?: number | string | null;
  amount_due_kobo?: number | null;
  amount?: number | string | null;
  amount_ngn?: number | string | null;
  amount_kobo?: number | null;
  fee?: number | string | null;
  fee_kobo?: number | null;
  base_fee?: number | string | null;
  base_fee_kobo?: number | null;
  gross_amount?: number | string | null;
  subtotal?: number | string | null;
  original_amount?: number | string | null;
  discount_amount?: number | string | null;
  discount?: number | string | null;
  discount_kobo?: number | null;
  discount_lines?: PaymentFundingLine[] | null;
  promo_code?: string | { id?: string; code?: string } | null;
  code?: string | null;
  student?: { id?: string; name?: string; email?: string; phone?: string | null } | null;
  applicant?: { id?: string; name?: string; email?: string; phone?: string | null } | null;
  user?: { id?: string; name?: string; email?: string; phone?: string | null } | null;
  student_name?: string | null;
  student_email?: string | null;
  programme?: { id?: string; name?: string; title?: string; short_name?: string } | null;
  programme_name?: string | null;
  cohort?: { id?: string; name?: string; code?: string } | null;
  cohort_name?: string | null;
  application?: {
    id?: string;
    reference?: string;
    name?: string;
    email?: string;
    programme?: { id?: string; name?: string; title?: string } | null;
    cohort?: { id?: string; name?: string } | null;
  } | null;
  application_id?: string | null;
  receipt_number?: string | null;
  created_at?: string | null;
  paid_at?: string | null;
  confirmed_at?: string | null;
  expires_at?: string | null;
  updated_at?: string | null;
  [key: string]: unknown;
}

export interface AdminPaymentDetail extends AdminPayment {
  history?: PaymentHistoryEntry[] | null;
  events?: PaymentHistoryEntry[] | null;
  transitions?: PaymentHistoryEntry[] | null;
  logs?: PaymentHistoryEntry[] | null;
  funding_lines?: PaymentFundingLine[] | null;
  lines?: PaymentFundingLine[] | null;
  confirmed_by?: { id?: string; name?: string; email?: string } | string | null;
  failure_reason?: string | null;
}

export type AdminPaymentsListResponse = PaginatedResponse<AdminPayment>;

export interface ConfirmTransferPayload {
  amount?: string;
  narration?: string;
}

export interface PaymentExportRecord {
  id: string;
  status?: 'pending' | 'queued' | 'processing' | 'ready' | 'completed' | 'failed' | string;
  download_url?: string | null;
  file_url?: string | null;
  url?: string | null;
  file_name?: string | null;
  filename?: string | null;
  rows_count?: number | null;
  row_count?: number | null;
  error?: string | null;
  error_message?: string | null;
  message?: string | null;
  created_at?: string | null;
  completed_at?: string | null;
  expires_at?: string | null;
  [key: string]: unknown;
}

/* ===== Discount / Promo Codes ===== */

export type PromoCodeKind = 'campaign' | 'scholarship';
export type PromoCodeType = 'percent' | 'flat';

export interface PromoCodesListParams {
  page?: number;
  per_page?: number;
  q?: string;
  kind?: PromoCodeKind | string;
  type?: PromoCodeType | string;
  is_active?: boolean;
  sort?: string;
}

export interface PromoCodeRedemption {
  id?: string;
  payment_id?: string;
  payment_reference?: string | null;
  student_name?: string | null;
  student_email?: string | null;
  discount?: number | string | null;
  discount_kobo?: number | null;
  redeemed_at?: string | null;
  created_at?: string | null;
  [key: string]: unknown;
}

export interface AdminPromoCode {
  id: string;
  code: string;
  kind?: PromoCodeKind | string | null;
  type?: PromoCodeType | string | null;
  value?: number | string | null;
  value_kobo?: number | null;
  percent?: number | null;
  amount?: number | string | null;
  amount_kobo?: number | null;
  label?: string | null;
  description?: string | null;
  usage_limit?: number | null;
  redemptions_count?: number | null;
  uses?: number | null;
  starts_at?: string | null;
  expires_at?: string | null;
  is_active?: boolean | null;
  status?: string | null;
  is_expired?: boolean | null;
  scholarship?: { id?: string; name?: string; percent?: number } | string | null;
  scholarship_name?: string | null;
  owner_email?: string | null;
  applicant_email?: string | null;
  owner?: { id?: string; name?: string; email?: string } | string | null;
  created_at?: string | null;
  updated_at?: string | null;
  redemptions?: PromoCodeRedemption[] | null;
  [key: string]: unknown;
}

export type AdminPromoCodesListResponse = PaginatedResponse<AdminPromoCode>;

export interface CreatePromoCodePayload {
  code: string;
  type: PromoCodeType;
  value: number | string;
  label?: string | null;
  usage_limit?: number | null;
  starts_at?: string | null;
  expires_at?: string | null;
  is_active?: boolean;
}

export interface UpdatePromoCodePayload {
  label?: string | null;
  value?: number | string;
  usage_limit?: number | null;
  starts_at?: string | null;
  expires_at?: string | null;
  is_active?: boolean;
}

export interface TogglePromoCodePayload {
  is_active: boolean;
}
