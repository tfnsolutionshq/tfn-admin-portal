import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  ConfirmTransferPayload,
  CreatePromoCodePayload,
  FinanceKpisParams,
  PaymentExportParams,
  PaymentsListParams,
  PromoCodesListParams,
  TogglePromoCodePayload,
  UpdatePromoCodePayload,
} from '@/core/api/finance.types';
import { queryKeys } from '@/core/query/queryKeys';
import { financeService } from '@/services/finance.service';

export function useFinanceKpisQuery(params?: FinanceKpisParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.finance.kpis((params ?? {}) as Record<string, unknown>),
    queryFn: () => financeService.getKpis(params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useFundingSummaryQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.finance.fundingSummary(),
    queryFn: () => financeService.getFundingSummary(),
    enabled,
  });
}

export function usePaymentsListQuery(params?: PaymentsListParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.finance.payments.list((params ?? {}) as Record<string, unknown>),
    queryFn: () => financeService.listPayments(params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function usePaymentDetailQuery(id: string | null | undefined, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.finance.payments.detail(id || ''),
    queryFn: () => financeService.getPayment(id!),
    enabled: Boolean(id) && enabled,
  });
}

export function useConfirmTransferMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload?: ConfirmTransferPayload }) =>
      financeService.confirmTransfer(id, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.finance.payments.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.finance.payments.detail(vars.id) });
      qc.invalidateQueries({ queryKey: queryKeys.admin.finance.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.admissions.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.dashboard() });
    },
  });
}

export function useRequestPaymentExportMutation() {
  return useMutation({
    mutationFn: (params?: PaymentExportParams) => financeService.requestExport(params),
  });
}

export function usePaymentExportStatusQuery(exportId: string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.finance.payments.exportDetail(exportId || ''),
    queryFn: () => financeService.getExportStatus(exportId!),
    enabled: Boolean(exportId) && enabled,
    refetchInterval: (query) => {
      const status = String(query.state.data?.status || '').toLowerCase();
      if (['ready', 'completed', 'done', 'failed', 'error'].includes(status)) {
        return false;
      }
      return 2500;
    },
  });
}

/* ===== Discount / Promo Codes ===== */

export function usePromoCodesListQuery(params?: PromoCodesListParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.finance.promoCodes.list((params ?? {}) as Record<string, unknown>),
    queryFn: () => financeService.listPromoCodes(params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function usePromoCodeDetailQuery(id: string | null | undefined, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.finance.promoCodes.detail(id || ''),
    queryFn: () => financeService.getPromoCode(id!),
    enabled: Boolean(id) && enabled,
  });
}

export function useCreatePromoCodeMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreatePromoCodePayload) => financeService.createPromoCode(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.finance.promoCodes.all });
    },
  });
}

export function useUpdatePromoCodeMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdatePromoCodePayload }) =>
      financeService.updatePromoCode(id, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.finance.promoCodes.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.finance.promoCodes.detail(vars.id) });
    },
  });
}

export function useTogglePromoCodeMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: TogglePromoCodePayload }) =>
      financeService.togglePromoCode(id, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.finance.promoCodes.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.finance.promoCodes.detail(vars.id) });
    },
  });
}

export function useDeletePromoCodeMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => financeService.deletePromoCode(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.finance.promoCodes.all });
    },
  });
}
