import { ENDPOINTS, httpClient, type PaginatedResponse } from '@/core/api';
import type {
  InboxListParams,
  InboxOwner,
  InboxRequestItem,
  InboxRequestStatus,
} from '@/core/api/inbox.types';

function toQueryString(entries: Record<string, string | number | undefined>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(entries)) {
    if (v !== undefined && v !== '') qs.set(k, String(v));
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export const inboxService = {
  list(params?: InboxListParams): Promise<PaginatedResponse<InboxRequestItem>> {
    const query = toQueryString({
      page: params?.page ?? 1,
      per_page: params?.per_page ?? 15,
      q: params?.q,
      'filter[type]': params?.type,
      'filter[status]': params?.status,
      'filter[owner_id]': params?.owner_id,
      'filter[from]': params?.from,
      'filter[to]': params?.to,
      sort: params?.sort ?? '-created_at',
    });
    return httpClient.getRaw<PaginatedResponse<InboxRequestItem>>(
      `${ENDPOINTS.admin.requests.list}${query}`,
    );
  },

  get(id: string): Promise<InboxRequestItem> {
    return httpClient.get<InboxRequestItem>(ENDPOINTS.admin.requests.detail(id));
  },

  listOwners(id: string): Promise<InboxOwner[]> {
    return httpClient.get<InboxOwner[]>(ENDPOINTS.admin.requests.owners(id));
  },

  assignOwner(id: string, ownerId: string | null): Promise<InboxRequestItem> {
    return httpClient.put<InboxRequestItem>(ENDPOINTS.admin.requests.assignOwner(id), {
      owner_id: ownerId,
    });
  },

  changeStatus(id: string, status: InboxRequestStatus): Promise<InboxRequestItem> {
    return httpClient.patch<InboxRequestItem>(ENDPOINTS.admin.requests.changeStatus(id), {
      status,
    });
  },

  addNote(id: string, body: string): Promise<unknown> {
    return httpClient.post(ENDPOINTS.admin.requests.addNote(id), { body });
  },

  runAction(id: string, action: string, note?: string): Promise<unknown> {
    return httpClient.post(
      ENDPOINTS.admin.requests.action(id, action),
      note ? { note } : {},
    );
  },
};
