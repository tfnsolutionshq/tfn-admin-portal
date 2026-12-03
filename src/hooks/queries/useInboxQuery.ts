import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { InboxListParams, InboxRequestStatus } from '@/core/api/inbox.types';
import { queryKeys } from '@/core/query';
import { inboxService } from '@/services/inbox.service';

export function useInboxListQuery(params?: InboxListParams) {
  return useQuery({
    queryKey: queryKeys.admin.requests.list(params as Record<string, unknown> | undefined),
    queryFn: () => inboxService.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useInboxDetailQuery(id: string) {
  return useQuery({
    queryKey: queryKeys.admin.requests.detail(id),
    queryFn: () => inboxService.get(id),
    enabled: Boolean(id),
  });
}

export function useInboxOwnersQuery(id: string) {
  return useQuery({
    queryKey: queryKeys.admin.requests.owners(id),
    queryFn: () => inboxService.listOwners(id),
    enabled: Boolean(id),
  });
}

export function useAssignInboxOwnerMutation(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ownerId: string | null) => inboxService.assignOwner(id, ownerId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.requests.all });
    },
  });
}

export function useChangeInboxStatusMutation(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (status: InboxRequestStatus) => inboxService.changeStatus(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.requests.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.dashboard() });
    },
  });
}

export function useAddInboxNoteMutation(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => inboxService.addNote(id, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.requests.detail(id) });
      qc.invalidateQueries({ queryKey: queryKeys.admin.requests.all });
    },
  });
}

export function useRunInboxActionMutation(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ action, note }: { action: string; note?: string }) =>
      inboxService.runAction(id, action, note),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.requests.detail(id) });
      qc.invalidateQueries({ queryKey: queryKeys.admin.requests.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.admissions.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.scholarships.all });
      qc.invalidateQueries({ queryKey: queryKeys.admin.dashboard() });
    },
  });
}
