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
    admissions: {
      all: ['admin', 'admissions'] as const,
      awaitingPayment: (params?: Record<string, unknown>) =>
        [...queryKeys.admin.admissions.all, 'awaiting-payment', params ?? {}] as const,
      allocationQueue: (params?: Record<string, unknown>) =>
        [...queryKeys.admin.admissions.all, 'allocation-queue', params ?? {}] as const,
    },
    scholarships: {
      all: ['admin', 'scholarships'] as const,
      list: (params?: Record<string, unknown>) =>
        [...queryKeys.admin.scholarships.all, 'list', params ?? {}] as const,
      detail: (id: string) => [...queryKeys.admin.scholarships.all, 'detail', id] as const,
      testSettings: () => [...queryKeys.admin.scholarships.all, 'test-settings'] as const,
    },
    cohorts: {
      all: ['admin', 'cohorts'] as const,
      list: (params?: Record<string, unknown>) =>
        [...queryKeys.admin.cohorts.all, 'list', params ?? {}] as const,
      detail: (id: string) => [...queryKeys.admin.cohorts.all, 'detail', id] as const,
      members: (id: string, params?: Record<string, unknown>) =>
        [...queryKeys.admin.cohorts.all, 'members', id, params ?? {}] as const,
      sessions: (id: string, params?: Record<string, unknown>) =>
        [...queryKeys.admin.cohorts.all, 'sessions', id, params ?? {}] as const,
      sessionDetail: (id: string, sessionId: string) =>
        [...queryKeys.admin.cohorts.all, 'sessions', id, 'detail', sessionId] as const,
      classroomPosts: (id: string, params?: Record<string, unknown>) =>
        [...queryKeys.admin.cohorts.all, 'classroom', id, params ?? {}] as const,
    },
    programmes: {
      all: ['admin', 'programmes'] as const,
      list: (params?: Record<string, unknown>) =>
        [...queryKeys.admin.programmes.all, 'list', params ?? {}] as const,
    },
    facilitators: {
      all: ['admin', 'facilitators'] as const,
      list: (params?: Record<string, unknown>) =>
        [...queryKeys.admin.facilitators.all, 'list', params ?? {}] as const,
    },
    staff: {
      all: ['admin', 'staff'] as const,
      list: (params?: Record<string, unknown>) =>
        [...queryKeys.admin.staff.all, 'list', params ?? {}] as const,
    },
  },
} as const;
