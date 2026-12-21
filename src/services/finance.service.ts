import { ENDPOINTS, httpClient, TOKEN_STORAGE_KEY } from '@/core/api';
import { ApiError } from '@/core/api/types';
import type {
  AdminPaymentDetail,
  AdminPaymentsListResponse,
  AdminPromoCode,
  AdminPromoCodesListResponse,
  ConfirmTransferPayload,
  CreatePromoCodePayload,
  FinanceKpisParams,
  FinanceKpisResponse,
  FundingSummaryResponse,
  PaymentExportParams,
  PaymentExportRecord,
  PaymentsListParams,
  PromoCodesListParams,
  TogglePromoCodePayload,
  UpdatePromoCodePayload,
} from '@/core/api/finance.types';

function appendPaymentFilterParams(qs: URLSearchParams, params: PaymentExportParams) {
  if (params.q && params.q.trim()) qs.set('q', params.q.trim());
  if (params.status) qs.set('filter[status]', params.status);
  if (params.method) qs.set('filter[method]', params.method);
  if (params.promo_code_id) qs.set('filter[promo_code_id]', params.promo_code_id);
  if (params.application_id) qs.set('filter[application_id]', params.application_id);
  if (params.programme_id) qs.set('filter[programme_id]', params.programme_id);
  if (params.cohort_id) qs.set('filter[cohort_id]', params.cohort_id);
  if (params.from) qs.set('filter[from]', params.from);
  if (params.to) qs.set('filter[to]', params.to);
  if (params.paid_from) qs.set('filter[paid_from]', params.paid_from);
  if (params.paid_to) qs.set('filter[paid_to]', params.paid_to);
}

function buildPaymentsQuery(params: PaymentsListParams = {}): string {
  const qs = new URLSearchParams();
  if (params.page !== undefined) qs.set('page', String(params.page));
  if (params.per_page !== undefined) qs.set('per_page', String(params.per_page));
  appendPaymentFilterParams(qs, params);
  if (params.sort) qs.set('sort', params.sort);
  const str = qs.toString();
  return str ? `?${str}` : '';
}

function buildExportQuery(params: PaymentExportParams = {}): string {
  const qs = new URLSearchParams();
  appendPaymentFilterParams(qs, params);
  const str = qs.toString();
  return str ? `?${str}` : '';
}

function buildKpisQuery(params: FinanceKpisParams = {}): string {
  const qs = new URLSearchParams();
  if (params.from) qs.set('from', params.from);
  if (params.to) qs.set('to', params.to);
  const str = qs.toString();
  return str ? `?${str}` : '';
}

function buildPromoCodesQuery(params: PromoCodesListParams = {}): string {
  const qs = new URLSearchParams();
  if (params.page !== undefined) qs.set('page', String(params.page));
  if (params.per_page !== undefined) qs.set('per_page', String(params.per_page));
  if (params.q && params.q.trim()) qs.set('q', params.q.trim());
  if (params.kind) qs.set('filter[kind]', params.kind);
  if (params.type) qs.set('filter[type]', params.type);
  if (params.is_active !== undefined) qs.set('filter[is_active]', String(params.is_active));
  if (params.sort) qs.set('sort', params.sort);
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export interface ReceiptDownloadResult {
  blob?: Blob;
  url?: string;
  filename: string;
}

export const financeService = {
  getKpis(params?: FinanceKpisParams): Promise<FinanceKpisResponse> {
    return httpClient.get<FinanceKpisResponse>(
      `${ENDPOINTS.admin.finance.kpis}${buildKpisQuery(params)}`,
    );
  },

  getFundingSummary(): Promise<FundingSummaryResponse> {
    return httpClient.get<FundingSummaryResponse>(ENDPOINTS.admin.finance.fundingSummary);
  },

  listPayments(params?: PaymentsListParams): Promise<AdminPaymentsListResponse> {
    return httpClient.getRaw<AdminPaymentsListResponse>(
      `${ENDPOINTS.admin.finance.payments.list}${buildPaymentsQuery(params)}`,
    );
  },

  getPayment(id: string): Promise<AdminPaymentDetail> {
    return httpClient.get<AdminPaymentDetail>(ENDPOINTS.admin.finance.payments.detail(id));
  },

  confirmTransfer(id: string, payload?: ConfirmTransferPayload): Promise<AdminPaymentDetail> {
    const body: Record<string, string> = {};
    if (payload?.amount && payload.amount.trim()) body.amount = payload.amount.trim();
    if (payload?.narration && payload.narration.trim()) body.narration = payload.narration.trim();
    return httpClient.post<AdminPaymentDetail>(
      ENDPOINTS.admin.finance.payments.confirmTransfer(id),
      body,
    );
  },

  async fetchReceipt(
    id: string,
    fallbackName?: string,
    path: string = ENDPOINTS.admin.finance.payments.receipt(id),
  ): Promise<ReceiptDownloadResult> {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    const url = `${httpClient.getBaseUrl()}${path}`;
    const defaultFilename = `${fallbackName || `receipt-${id}`}.pdf`;

    let res: Response;
    try {
      res = await fetch(url, {
        method: 'GET',
        headers: {
          Accept: 'application/pdf, application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
    } catch {
      throw new ApiError(
        'We couldn’t reach the server. Please check your connection and try again.',
        0,
      );
    }

    const contentType = res.headers.get('content-type') || '';

    if (!res.ok) {
      let message = `Unable to download receipt (${res.status}).`;
      if (contentType.includes('application/json')) {
        try {
          const errJson = (await res.json()) as { message?: string };
          if (errJson?.message) message = errJson.message;
        } catch {
          // ignore
        }
      }
      throw new ApiError(message, res.status);
    }

    if (contentType.includes('application/json')) {
      const json = (await res.json()) as Record<string, unknown>;
      const data = (json.data && typeof json.data === 'object' ? json.data : json) as Record<
        string,
        unknown
      >;
      const signedUrl =
        (typeof data.download_url === 'string' && data.download_url) ||
        (typeof data.url === 'string' && data.url) ||
        (typeof data.receipt_url === 'string' && data.receipt_url) ||
        '';
      if (!signedUrl) {
        throw new ApiError('Receipt link was not returned by the server.', 500);
      }
      return { url: signedUrl, filename: defaultFilename };
    }

    const disposition = res.headers.get('content-disposition') || '';
    const match = disposition.match(/filename\*?=(?:UTF-8'')?["']?([^;"'\n]+)["']?/i);
    const filename = match?.[1] ? decodeURIComponent(match[1]) : defaultFilename;
    const blob = await res.blob();
    return { blob, filename };
  },

  requestExport(params?: PaymentExportParams): Promise<PaymentExportRecord> {
    return httpClient.post<PaymentExportRecord>(
      `${ENDPOINTS.admin.finance.payments.exports}${buildExportQuery(params)}`,
      {},
    );
  },

  getExportStatus(exportId: string): Promise<PaymentExportRecord> {
    return httpClient.get<PaymentExportRecord>(
      ENDPOINTS.admin.finance.payments.exportDetail(exportId),
    );
  },

  /* ===== Discount / Promo Codes ===== */

  listPromoCodes(params?: PromoCodesListParams): Promise<AdminPromoCodesListResponse> {
    return httpClient.getRaw<AdminPromoCodesListResponse>(
      `${ENDPOINTS.admin.finance.promoCodes.list}${buildPromoCodesQuery(params)}`,
    );
  },

  createPromoCode(payload: CreatePromoCodePayload): Promise<AdminPromoCode> {
    return httpClient.post<AdminPromoCode>(ENDPOINTS.admin.finance.promoCodes.create, payload);
  },

  getPromoCode(id: string): Promise<AdminPromoCode> {
    return httpClient.get<AdminPromoCode>(ENDPOINTS.admin.finance.promoCodes.detail(id));
  },

  updatePromoCode(id: string, payload: UpdatePromoCodePayload): Promise<AdminPromoCode> {
    return httpClient.patch<AdminPromoCode>(ENDPOINTS.admin.finance.promoCodes.update(id), payload);
  },

  togglePromoCode(id: string, payload: TogglePromoCodePayload): Promise<AdminPromoCode> {
    return httpClient.post<AdminPromoCode>(ENDPOINTS.admin.finance.promoCodes.toggle(id), payload);
  },

  deletePromoCode(id: string): Promise<void> {
    return httpClient.delete<void>(ENDPOINTS.admin.finance.promoCodes.delete(id));
  },
};
