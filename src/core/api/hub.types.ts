import type { PaginatedResponse } from './types';

export type HubOverviewResponse = Record<string, unknown>;

export interface HubOpeningHours {
  opening_time: string;
  closing_time: string;
  updated_at?: string | null;
  [key: string]: unknown;
}

export interface UpdateHubHoursPayload {
  opening_time: string;
  closing_time: string;
}

export interface HubSpacesListParams {
  page?: number;
  per_page?: number;
  q?: string;
  is_active?: boolean;
  sort?: string;
}

export interface HubSpaceRates {
  hourly?: number | string | null;
  daily?: number | string | null;
  monthly?: number | string | null;
  annual?: number | string | null;
  hourly_kobo?: number | null;
  daily_kobo?: number | null;
  monthly_kobo?: number | null;
  annual_kobo?: number | null;
  [key: string]: unknown;
}

export interface AdminHubSpace {
  id: string;
  slug?: string | null;
  name: string;
  description?: string | null;
  capacity?: number | null;
  max_guests?: number | null;
  features?: string[] | null;
  is_active?: boolean | null;
  status?: string | null;
  sort_order?: number | null;
  rates?: HubSpaceRates | null;
  hourly_rate?: number | string | null;
  daily_rate?: number | string | null;
  monthly_rate?: number | string | null;
  annual_rate?: number | string | null;
  hourly_rate_kobo?: number | null;
  daily_rate_kobo?: number | null;
  monthly_rate_kobo?: number | null;
  annual_rate_kobo?: number | null;
  supports_hourly?: boolean | null;
  [key: string]: unknown;
}

export type AdminHubSpacesListResponse = PaginatedResponse<AdminHubSpace>;

export interface UpdateHubSpacePayload {
  capacity?: number;
  features?: string[];
}

export interface UpdateHubSpaceRatesPayload {
  hourly?: string;
  daily?: string;
  monthly?: string;
  annual?: string;
}

// The backend has no create endpoint yet (checked 18 Dec 2026), so confirm these names with it.
export interface CreateHubSpacePayload {
  name: string;
  description: string;
  capacity: number;
  features: string[];
  icon: string;
  price_per_seat: boolean;
  is_exclusive: boolean;
  rates: UpdateHubSpaceRatesPayload;
}

/* ===== Hub Bookings ===== */

export type HubBookingStatus =
  | 'requested'
  | 'confirmed'
  | 'paid'
  | 'checked_in'
  | 'cancelled'
  | 'completed';

export type HubBookingPlan = 'hourly' | 'daily' | 'monthly' | 'annual';

export interface HubBookingsListParams {
  page?: number;
  per_page?: number;
  q?: string;
  space_id?: string;
  status?: HubBookingStatus | string;
  plan?: HubBookingPlan | string;
  date_from?: string;
  date_to?: string;
  sort?: string;
}

export interface AdminHubBooking {
  id: string;
  reference?: string | null;
  space?: { id?: string; slug?: string; name?: string } | string | null;
  space_id?: string | null;
  space_name?: string | null;
  space_slug?: string | null;
  plan?: HubBookingPlan | string | null;
  units?: number | null;
  guests?: number | null;
  start_date?: string | null;
  end_date?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  starts_at?: string | null;
  ends_at?: string | null;
  name?: string | null;
  client_name?: string | null;
  email?: string | null;
  client_email?: string | null;
  phone?: string | null;
  client_phone?: string | null;
  notes?: string | null;
  status?: HubBookingStatus | string | null;
  total?: number | string | null;
  total_kobo?: number | null;
  amount?: number | string | null;
  amount_kobo?: number | null;
  payment_method?: string | null;
  paid_at?: string | null;
  checked_in_at?: string | null;
  completed_at?: string | null;
  cancelled_at?: string | null;
  decline_reason?: string | null;
  cancel_reason?: string | null;
  reason?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  [key: string]: unknown;
}

export type AdminHubBookingsListResponse = PaginatedResponse<AdminHubBooking>;

export interface CreateHubBookingPayload {
  space: string;
  plan: HubBookingPlan;
  units: number;
  guests: number;
  start_date: string;
  start_time?: string;
  name: string;
  email: string;
  phone: string;
  notes?: string;
  status: 'requested' | 'confirmed';
}

export interface MarkHubBookingPaidPayload {
  method: 'cash' | 'transfer';
}

export interface DeclineHubBookingPayload {
  reason: string;
}
