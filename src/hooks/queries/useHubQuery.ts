import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreateHubBookingPayload,
  CreateHubSpacePayload,
  DeclineHubBookingPayload,
  HubBookingsListParams,
  HubSpacesListParams,
  MarkHubBookingPaidPayload,
  UpdateHubHoursPayload,
  UpdateHubSpacePayload,
  UpdateHubSpaceRatesPayload,
} from '@/core/api/hub.types';
import { queryKeys } from '@/core/query/queryKeys';
import { hubService } from '@/services/hub.service';

export function useHubOverviewQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.hub.overview(),
    queryFn: () => hubService.getOverview(),
    enabled,
  });
}

export function useHubHoursQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.hub.hours(),
    queryFn: () => hubService.getHours(),
    enabled,
  });
}

export function useUpdateHubHoursMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateHubHoursPayload) => hubService.updateHours(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.hub.hours() });
      qc.invalidateQueries({ queryKey: queryKeys.admin.hub.overview() });
    },
  });
}

export function useHubSpacesListQuery(params?: HubSpacesListParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.hub.spaces.list((params ?? {}) as Record<string, unknown>),
    queryFn: () => hubService.listSpaces(params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useCreateHubSpaceMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateHubSpacePayload) => hubService.createSpace(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.hub.spaces.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.hub.overview() });
    },
  });
}

export function useUpdateHubSpaceMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateHubSpacePayload }) =>
      hubService.updateSpace(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.hub.spaces.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.hub.overview() });
    },
  });
}

export function useUpdateHubSpaceRatesMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateHubSpaceRatesPayload }) =>
      hubService.updateSpaceRates(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.hub.spaces.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.hub.overview() });
    },
  });
}

/* ===== Hub Bookings ===== */

export function useHubBookingsListQuery(params?: HubBookingsListParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.hub.bookings.list((params ?? {}) as Record<string, unknown>),
    queryFn: () => hubService.listBookings(params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useHubBookingDetailQuery(id: string | null | undefined, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.hub.bookings.detail(id || ''),
    queryFn: () => hubService.getBooking(id!),
    enabled: Boolean(id) && enabled,
  });
}

export function useCreateHubBookingMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateHubBookingPayload) => hubService.createBooking(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.hub.bookings.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.hub.overview() });
    },
  });
}

export function useConfirmHubBookingMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => hubService.confirmBooking(id),
    onSuccess: (_data, id) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.hub.bookings.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.hub.bookings.detail(id) });
      qc.invalidateQueries({ queryKey: queryKeys.admin.hub.overview() });
    },
  });
}

export function useMarkHubBookingPaidMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: MarkHubBookingPaidPayload }) =>
      hubService.markBookingPaid(id, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.hub.bookings.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.hub.bookings.detail(vars.id) });
      qc.invalidateQueries({ queryKey: queryKeys.admin.hub.overview() });
    },
  });
}

export function useCheckInHubBookingMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => hubService.checkInBooking(id),
    onSuccess: (_data, id) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.hub.bookings.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.hub.bookings.detail(id) });
      qc.invalidateQueries({ queryKey: queryKeys.admin.hub.overview() });
    },
  });
}

export function useCompleteHubBookingMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => hubService.completeBooking(id),
    onSuccess: (_data, id) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.hub.bookings.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.hub.bookings.detail(id) });
      qc.invalidateQueries({ queryKey: queryKeys.admin.hub.overview() });
    },
  });
}

export function useDeclineHubBookingMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: DeclineHubBookingPayload }) =>
      hubService.declineBooking(id, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.hub.bookings.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.hub.bookings.detail(vars.id) });
      qc.invalidateQueries({ queryKey: queryKeys.admin.hub.overview() });
    },
  });
}
