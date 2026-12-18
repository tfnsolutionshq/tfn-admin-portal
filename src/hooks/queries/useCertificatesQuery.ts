import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CertificatesListParams,
  IssueCertificatePayload,
  ReadyToCertifyParams,
  RecordAssessmentPayload,
  ReissueCertificatePayload,
  RevokeCertificatePayload,
  UpdateCertificateRulesPayload,
} from '@/core/api/certificates.types';
import { queryKeys } from '@/core/query/queryKeys';
import { certificatesService } from '@/services/certificates.service';

export function useCertificatesListQuery(params?: CertificatesListParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.certificates.list((params ?? {}) as Record<string, unknown>),
    queryFn: () => certificatesService.list(params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useCertificateDetailQuery(id: string | null | undefined, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.certificates.detail(id || ''),
    queryFn: () => certificatesService.getDetail(id!),
    enabled: Boolean(id) && enabled,
  });
}

export function useReadyToCertifyQuery(params?: ReadyToCertifyParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.certificates.ready((params ?? {}) as Record<string, unknown>),
    queryFn: () => certificatesService.ready(params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useCertificateRulesQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.certificates.rules(),
    queryFn: () => certificatesService.getRules(),
    enabled,
  });
}

export function useCertificateAssessmentQuery(
  enrolmentId: string | null | undefined,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.admin.certificates.assessment(enrolmentId || ''),
    queryFn: () => certificatesService.getAssessment(enrolmentId!),
    enabled: Boolean(enrolmentId) && enabled,
  });
}

export function useUpdateCertificateRulesMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateCertificateRulesPayload) =>
      certificatesService.updateRules(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.certificates.rules() });
      qc.invalidateQueries({ queryKey: queryKeys.admin.certificates.all });
    },
  });
}

export function useRecordAssessmentMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      enrolmentId,
      payload,
    }: {
      enrolmentId: string;
      payload: RecordAssessmentPayload;
    }) => certificatesService.recordAssessment(enrolmentId, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.certificates.assessment(vars.enrolmentId) });
      qc.invalidateQueries({ queryKey: queryKeys.admin.certificates.all });
    },
  });
}

export function useIssueCertificateMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: IssueCertificatePayload) => certificatesService.issue(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.certificates.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.dashboard() });
    },
  });
}

export function useRevokeCertificateMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: RevokeCertificatePayload }) =>
      certificatesService.revoke(id, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.certificates.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.certificates.detail(vars.id) });
    },
  });
}

export function useReissueCertificateMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ReissueCertificatePayload }) =>
      certificatesService.reissue(id, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.certificates.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.certificates.detail(vars.id) });
    },
  });
}
