import { ENDPOINTS, httpClient } from '@/core/api';
import type {
  AdminHubBooking,
  AdminHubBookingsListResponse,
  AdminHubSpace,
  AdminHubSpacesListResponse,
  CreateHubBookingPayload,
  CreateHubSpacePayload,
  DeclineHubBookingPayload,
  HubBookingsListParams,
  HubOpeningHours,
  HubOverviewResponse,
  HubSpacesListParams,
  MarkHubBookingPaidPayload,
  UpdateHubHoursPayload,
  UpdateHubSpacePayload,
  UpdateHubSpaceRatesPayload,
} from '@/core/api/hub.types';

function buildSpacesQuery(params: HubSpacesListParams = {}): string {
  const qs = new URLSearchParams();
  if (params.page !== undefined) qs.set('page', String(params.page));
  if (params.per_page !== undefined) qs.set('per_page', String(params.per_page));
  if (params.q && params.q.trim()) qs.set('q', params.q.trim());
  if (params.is_active !== undefined) qs.set('filter[is_active]', String(params.is_active));
  if (params.sort) qs.set('sort', params.sort);
  const str = qs.toString();
  return str ? `?${str}` : '';
}

function buildBookingsQuery(params: HubBookingsListParams = {}): string {
  const qs = new URLSearchParams();
  if (params.page !== undefined) qs.set('page', String(params.page));
  if (params.per_page !== undefined) qs.set('per_page', String(params.per_page));
  if (params.q && params.q.trim()) qs.set('q', params.q.trim());
  if (params.space_id) qs.set('filter[space_id]', params.space_id);
  if (params.status) qs.set('filter[status]', params.status);
  if (params.plan) qs.set('filter[plan]', params.plan);
  if (params.date_from) qs.set('filter[date_from]', params.date_from);
  if (params.date_to) qs.set('filter[date_to]', params.date_to);
  if (params.sort) qs.set('sort', params.sort);
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export const hubService = {
  getOverview(): Promise<HubOverviewResponse> {
    return httpClient.get<HubOverviewResponse>(ENDPOINTS.admin.hub.overview);
  },

  getHours(): Promise<HubOpeningHours> {
    return httpClient.get<HubOpeningHours>(ENDPOINTS.admin.hub.hours);
  },

  updateHours(payload: UpdateHubHoursPayload): Promise<HubOpeningHours> {
    return httpClient.put<HubOpeningHours>(ENDPOINTS.admin.hub.hours, payload);
  },

  listSpaces(params?: HubSpacesListParams): Promise<AdminHubSpacesListResponse> {
    return httpClient.getRaw<AdminHubSpacesListResponse>(
      `${ENDPOINTS.admin.hub.spaces.list}${buildSpacesQuery(params)}`,
    );
  },

  createSpace(payload: CreateHubSpacePayload): Promise<AdminHubSpace> {
    return httpClient.post<AdminHubSpace>(ENDPOINTS.admin.hub.spaces.create, payload);
  },

  updateSpace(id: string, payload: UpdateHubSpacePayload): Promise<AdminHubSpace> {
    return httpClient.patch<AdminHubSpace>(ENDPOINTS.admin.hub.spaces.update(id), payload);
  },

  updateSpaceRates(id: string, payload: UpdateHubSpaceRatesPayload): Promise<AdminHubSpace> {
    return httpClient.put<AdminHubSpace>(ENDPOINTS.admin.hub.spaces.updateRates(id), payload);
  },

  /* ===== Hub Bookings ===== */

  listBookings(params?: HubBookingsListParams): Promise<AdminHubBookingsListResponse> {
    return httpClient.getRaw<AdminHubBookingsListResponse>(
      `${ENDPOINTS.admin.hub.bookings.list}${buildBookingsQuery(params)}`,
    );
  },

  createBooking(payload: CreateHubBookingPayload): Promise<AdminHubBooking> {
    return httpClient.post<AdminHubBooking>(ENDPOINTS.admin.hub.bookings.create, payload);
  },

  getBooking(id: string): Promise<AdminHubBooking> {
    return httpClient.get<AdminHubBooking>(ENDPOINTS.admin.hub.bookings.detail(id));
  },

  confirmBooking(id: string): Promise<AdminHubBooking> {
    return httpClient.post<AdminHubBooking>(ENDPOINTS.admin.hub.bookings.confirm(id), {});
  },

  markBookingPaid(id: string, payload: MarkHubBookingPaidPayload): Promise<AdminHubBooking> {
    return httpClient.post<AdminHubBooking>(ENDPOINTS.admin.hub.bookings.markPaid(id), payload);
  },

  checkInBooking(id: string): Promise<AdminHubBooking> {
    return httpClient.post<AdminHubBooking>(ENDPOINTS.admin.hub.bookings.checkIn(id), {});
  },

  completeBooking(id: string): Promise<AdminHubBooking> {
    return httpClient.post<AdminHubBooking>(ENDPOINTS.admin.hub.bookings.complete(id), {});
  },

  declineBooking(id: string, payload: DeclineHubBookingPayload): Promise<AdminHubBooking> {
    return httpClient.post<AdminHubBooking>(ENDPOINTS.admin.hub.bookings.decline(id), payload);
  },
};
