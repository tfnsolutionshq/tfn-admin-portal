import { ENDPOINTS, httpClient, TOKEN_STORAGE_KEY } from '@/core/api';
import { ApiError } from '@/core/api/types';
import type {
  AdminCertificate,
  AdminCertificatesListResponse,
  CertificateAssessment,
  CertificateRules,
  CertificatesListParams,
  IssueCertificatePayload,
  ReadyToCertifyListResponse,
  ReadyToCertifyParams,
  RecordAssessmentPayload,
  ReissueCertificatePayload,
  RevokeCertificatePayload,
  UpdateCertificateRulesPayload,
} from '@/core/api/certificates.types';

function buildCertificatesQuery(params: CertificatesListParams = {}): string {
  const qs = new URLSearchParams();
  if (params.page !== undefined) qs.set('page', String(params.page));
  if (params.per_page !== undefined) qs.set('per_page', String(params.per_page));
  if (params.q && params.q.trim()) qs.set('q', params.q.trim());
  if (params.status) qs.set('filter[status]', params.status);
  if (params.programme_id) qs.set('filter[programme_id]', params.programme_id);
  if (params.level) qs.set('filter[level]', params.level);
  if (params.issued_from) qs.set('filter[issued_from]', params.issued_from);
  if (params.issued_to) qs.set('filter[issued_to]', params.issued_to);
  if (params.sort) qs.set('sort', params.sort);
  const str = qs.toString();
  return str ? `?${str}` : '';
}

function buildReadyQuery(params: ReadyToCertifyParams = {}): string {
  const qs = new URLSearchParams();
  if (params.page !== undefined) qs.set('page', String(params.page));
  if (params.per_page !== undefined) qs.set('per_page', String(params.per_page));
  if (params.q && params.q.trim()) qs.set('q', params.q.trim());
  if (params.programme_id) qs.set('filter[programme_id]', params.programme_id);
  if (params.cohort_id) qs.set('filter[cohort_id]', params.cohort_id);
  if (params.status) qs.set('filter[status]', params.status);
  if (params.sort) qs.set('sort', params.sort);
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export interface CertificatePdfResult {
  blob?: Blob;
  url?: string;
  filename: string;
}

export const certificatesService = {
  list(params?: CertificatesListParams): Promise<AdminCertificatesListResponse> {
    return httpClient.getRaw<AdminCertificatesListResponse>(
      `${ENDPOINTS.admin.certificates.list}${buildCertificatesQuery(params)}`,
    );
  },

  getDetail(id: string): Promise<AdminCertificate> {
    return httpClient.get<AdminCertificate>(ENDPOINTS.admin.certificates.detail(id));
  },

  issue(payload: IssueCertificatePayload): Promise<AdminCertificate> {
    return httpClient.post<AdminCertificate>(ENDPOINTS.admin.certificates.create, payload);
  },

  revoke(id: string, payload: RevokeCertificatePayload): Promise<AdminCertificate> {
    return httpClient.post<AdminCertificate>(ENDPOINTS.admin.certificates.revoke(id), payload);
  },

  reissue(id: string, payload: ReissueCertificatePayload): Promise<AdminCertificate> {
    return httpClient.post<AdminCertificate>(ENDPOINTS.admin.certificates.reissue(id), payload);
  },

  ready(params?: ReadyToCertifyParams): Promise<ReadyToCertifyListResponse> {
    return httpClient.getRaw<ReadyToCertifyListResponse>(
      `${ENDPOINTS.admin.certificates.ready}${buildReadyQuery(params)}`,
    );
  },

  getRules(): Promise<CertificateRules> {
    return httpClient.get<CertificateRules>(ENDPOINTS.admin.certificates.rules);
  },

  updateRules(payload: UpdateCertificateRulesPayload): Promise<CertificateRules> {
    return httpClient.put<CertificateRules>(ENDPOINTS.admin.certificates.rules, payload);
  },

  getAssessment(enrolmentId: string): Promise<CertificateAssessment> {
    return httpClient.get<CertificateAssessment>(
      ENDPOINTS.admin.certificates.assessment(enrolmentId),
    );
  },

  recordAssessment(
    enrolmentId: string,
    payload: RecordAssessmentPayload,
  ): Promise<CertificateAssessment> {
    return httpClient.put<CertificateAssessment>(
      ENDPOINTS.admin.certificates.assessment(enrolmentId),
      payload,
    );
  },

  verifyPublic(certificateNumber: string): Promise<AdminCertificate> {
    return httpClient.get<AdminCertificate>(
      ENDPOINTS.admin.certificates.verifyPublic(certificateNumber.trim()),
    );
  },

  async fetchPdf(id: string, fallbackName?: string): Promise<CertificatePdfResult> {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    const path = ENDPOINTS.admin.certificates.pdf(id);
    const url = `${httpClient.getBaseUrl()}${path}`;
    const defaultFilename = `${fallbackName || `certificate-${id}`}.pdf`;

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
      let message = `Unable to download certificate PDF (${res.status}).`;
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
        (typeof data.pdf_url === 'string' && data.pdf_url) ||
        (typeof data.url === 'string' && data.url) ||
        '';
      if (!signedUrl) {
        throw new ApiError('Certificate PDF link was not returned by the server.', 500);
      }
      return { url: signedUrl, filename: defaultFilename };
    }

    const disposition = res.headers.get('content-disposition') || '';
    const match = disposition.match(/filename\*?=(?:UTF-8'')?["']?([^;"'\n]+)["']?/i);
    const filename = match?.[1] ? decodeURIComponent(match[1]) : defaultFilename;
    const blob = await res.blob();
    return { blob, filename };
  },
};
