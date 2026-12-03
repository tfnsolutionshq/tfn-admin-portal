export type InboxRequestType =
  | 'application'
  | 'scholarship'
  | 'consultation'
  | 'proposal'
  | 'contact'
  | 'career'
  | 'hub'
  | 'kids';

export type InboxRequestStatus = 'new' | 'in_progress' | 'resolved';

export interface InboxListParams {
  page?: number;
  per_page?: number;
  q?: string;
  type?: string;
  status?: string;
  owner_id?: string;
  from?: string;
  to?: string;
  sort?: string;
}

export interface InboxOwner {
  id: string;
  name: string;
  email?: string;
  role?: string;
  roles?: string[];
}

export interface InboxNote {
  id?: string;
  body?: string;
  text?: string;
  author?: { id?: string; name?: string } | string | null;
  author_name?: string;
  user?: { id?: string; name?: string } | null;
  created_at?: string;
}

export interface InboxRequestItem {
  id: string;
  type: InboxRequestType | string;
  title?: string;
  subject?: string;
  summary?: string;
  message?: string;
  status: InboxRequestStatus | string;
  urgent?: boolean;
  is_urgent?: boolean;
  name?: string;
  email?: string;
  phone?: string | null;
  from?: { name?: string; email?: string; phone?: string };
  owner_id?: string | null;
  owner?: InboxOwner | string | null;
  owner_name?: string | null;
  details?: Record<string, unknown> | null;
  payload?: Record<string, unknown> | null;
  meta?: Record<string, unknown> | null;
  available_actions?: string[];
  actions_taken?: string[];
  action_taken?: string | null;
  last_action?: string | null;
  notes?: InboxNote[];
  created_at: string;
  updated_at?: string;
}
