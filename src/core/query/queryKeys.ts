/**
 * Type-safe query key factory to guarantee consistent keys for cache invalidation.
 */
export const queryKeys = {
  auth: {
    all: ['auth'] as const,
    me: () => [...queryKeys.auth.all, 'me'] as const,
  },
  admin: {
    all: ['admin'] as const,
    dashboard: () => [...queryKeys.admin.all, 'dashboard'] as const,
    reports: {
      all: ['admin', 'reports'] as const,
      detail: (reportName: string, params?: Record<string, unknown>) =>
        [...queryKeys.admin.reports.all, reportName, params ?? {}] as const,
    },
    notifications: {
      all: ['admin', 'notifications'] as const,
      list: (params?: Record<string, unknown>) =>
        [...queryKeys.admin.notifications.all, 'list', params ?? {}] as const,
    },
    activity: {
      all: ['admin', 'activity'] as const,
      list: (params?: Record<string, unknown>) =>
        [...queryKeys.admin.activity.all, 'list', params ?? {}] as const,
    },
    requests: {
      all: ['admin', 'requests'] as const,
      list: (params?: Record<string, unknown>) =>
        [...queryKeys.admin.requests.all, 'list', params ?? {}] as const,
      detail: (id: string) => [...queryKeys.admin.requests.all, 'detail', id] as const,
      owners: (id: string) => [...queryKeys.admin.requests.all, 'owners', id] as const,
    },
  },
} as const;
