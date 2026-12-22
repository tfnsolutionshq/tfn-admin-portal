/**
 * Type-safe query key factory to guarantee consistent keys for cache invalidation.
 */
export const queryKeys = {
  auth: {
    all: ['auth'] as const,
    me: () => [...queryKeys.auth.all, 'me'] as const,
  },
  student: {
    all: ['student'] as const,
    dashboard: () => [...queryKeys.student.all, 'dashboard'] as const,
    progress: () => [...queryKeys.student.all, 'progress'] as const,
    schedule: (page: number) => [...queryKeys.student.all, 'schedule', page] as const,
    pastSchedule: () => [...queryKeys.student.all, 'schedule', 'past'] as const,
    leaderboard: () => [...queryKeys.student.all, 'leaderboard'] as const,
    notificationPreferences: () =>
      [...queryKeys.student.all, 'notification-preferences'] as const,
    curriculum: (slug: string) => [...queryKeys.student.all, 'curriculum', slug] as const,
    posts: {
      all: ['student', 'posts'] as const,
      list: (page: number) => ['student', 'posts', 'list', page] as const,
      replies: (id: string) => ['student', 'posts', 'replies', id] as const,
    },
    profile: () => [...queryKeys.student.all, 'profile'] as const,
    applications: () => [...queryKeys.student.all, 'applications'] as const,
    payments: (page: number) => [...queryKeys.student.all, 'payments', page] as const,
    certificates: (page: number) => [...queryKeys.student.all, 'certificates', page] as const,
    notifications: () => [...queryKeys.student.all, 'notifications'] as const,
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
    waitlist: {
      all: ['admin', 'waitlist'] as const,
      list: (params?: Record<string, unknown>) =>
        [...queryKeys.admin.waitlist.all, 'list', params ?? {}] as const,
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
      detail: (id: string) => [...queryKeys.admin.programmes.all, 'detail', id] as const,
      versions: (id: string, params?: Record<string, unknown>) =>
        [...queryKeys.admin.programmes.all, 'versions', id, params ?? {}] as const,
      versionDetail: (id: string, versionNumber: number | string) =>
        [...queryKeys.admin.programmes.all, 'versions', id, String(versionNumber)] as const,
      categories: (params?: Record<string, unknown>) =>
        [...queryKeys.admin.programmes.all, 'categories', params ?? {}] as const,
      certifications: {
        all: ['admin', 'certifications'] as const,
        list: (params?: Record<string, unknown>) =>
          ['admin', 'certifications', 'list', params ?? {}] as const,
        detail: (id: string) => ['admin', 'certifications', 'detail', id] as const,
      },
    },
    facilitators: {
      all: ['admin', 'facilitators'] as const,
      list: (params?: Record<string, unknown>) =>
        [...queryKeys.admin.facilitators.all, 'list', params ?? {}] as const,
      detail: (id: string) => [...queryKeys.admin.facilitators.all, 'detail', id] as const,
    },
    students: {
      all: ['admin', 'students'] as const,
      list: (params?: Record<string, unknown>) =>
        [...queryKeys.admin.students.all, 'list', params ?? {}] as const,
      detail: (id: string) => [...queryKeys.admin.students.all, 'detail', id] as const,
    },
    staff: {
      all: ['admin', 'staff'] as const,
      list: (params?: Record<string, unknown>) =>
        [...queryKeys.admin.staff.all, 'list', params ?? {}] as const,
      detail: (id: string) => [...queryKeys.admin.staff.all, 'detail', id] as const,
    },
    roles: {
      all: ['admin', 'roles'] as const,
      list: (params?: Record<string, unknown>) =>
        [...queryKeys.admin.roles.all, 'list', params ?? {}] as const,
      detail: (id: string) => [...queryKeys.admin.roles.all, 'detail', id] as const,
      permissionMatrix: () => [...queryKeys.admin.roles.all, 'permission-matrix'] as const,
    },
    finance: {
      all: ['admin', 'finance'] as const,
      kpis: (params?: Record<string, unknown>) =>
        [...queryKeys.admin.finance.all, 'kpis', params ?? {}] as const,
      fundingSummary: () =>
        [...queryKeys.admin.finance.all, 'funding-summary'] as const,
      payments: {
        all: ['admin', 'finance', 'payments'] as const,
        list: (params?: Record<string, unknown>) =>
          ['admin', 'finance', 'payments', 'list', params ?? {}] as const,
        detail: (id: string) => ['admin', 'finance', 'payments', 'detail', id] as const,
        exportDetail: (exportId: string) =>
          ['admin', 'finance', 'payments', 'exports', exportId] as const,
      },
      promoCodes: {
        all: ['admin', 'finance', 'promo-codes'] as const,
        list: (params?: Record<string, unknown>) =>
          ['admin', 'finance', 'promo-codes', 'list', params ?? {}] as const,
        detail: (id: string) => ['admin', 'finance', 'promo-codes', 'detail', id] as const,
      },
    },
    certificates: {
      all: ['admin', 'certificates'] as const,
      list: (params?: Record<string, unknown>) =>
        ['admin', 'certificates', 'list', params ?? {}] as const,
      detail: (id: string) => ['admin', 'certificates', 'detail', id] as const,
      ready: (params?: Record<string, unknown>) =>
        ['admin', 'certificates', 'ready', params ?? {}] as const,
      rules: () => ['admin', 'certificates', 'rules'] as const,
      assessment: (enrolmentId: string) =>
        ['admin', 'certificates', 'assessment', enrolmentId] as const,
    },
    hub: {
      all: ['admin', 'hub'] as const,
      overview: () => ['admin', 'hub', 'overview'] as const,
      hours: () => ['admin', 'hub', 'hours'] as const,
      spaces: {
        all: ['admin', 'hub', 'spaces'] as const,
        list: (params?: Record<string, unknown>) =>
          ['admin', 'hub', 'spaces', 'list', params ?? {}] as const,
      },
      bookings: {
        all: ['admin', 'hub', 'bookings'] as const,
        list: (params?: Record<string, unknown>) =>
          ['admin', 'hub', 'bookings', 'list', params ?? {}] as const,
        detail: (id: string) => ['admin', 'hub', 'bookings', 'detail', id] as const,
      },
    },
    content: {
      all: ['admin', 'content'] as const,
      blogCategories: {
        all: ['admin', 'content', 'blog-categories'] as const,
        list: (params?: Record<string, unknown>) =>
          ['admin', 'content', 'blog-categories', 'list', params ?? {}] as const,
      },
      blog: {
        all: ['admin', 'content', 'blog'] as const,
        list: (params?: Record<string, unknown>) =>
          ['admin', 'content', 'blog', 'list', params ?? {}] as const,
        detail: (id: string) => ['admin', 'content', 'blog', 'detail', id] as const,
      },
      stories: {
        all: ['admin', 'content', 'stories'] as const,
        list: (params?: Record<string, unknown>) =>
          ['admin', 'content', 'stories', 'list', params ?? {}] as const,
        detail: (id: string) => ['admin', 'content', 'stories', 'detail', id] as const,
      },
      talent: {
        all: ['admin', 'content', 'talent'] as const,
        list: (params?: Record<string, unknown>) =>
          ['admin', 'content', 'talent', 'list', params ?? {}] as const,
        detail: (id: string) => ['admin', 'content', 'talent', 'detail', id] as const,
      },
      careers: {
        all: ['admin', 'content', 'careers'] as const,
        list: (params?: Record<string, unknown>) =>
          ['admin', 'content', 'careers', 'list', params ?? {}] as const,
        detail: (id: string) => ['admin', 'content', 'careers', 'detail', id] as const,
      },
      faqs: {
        all: ['admin', 'content', 'faqs'] as const,
        list: (params?: Record<string, unknown>) =>
          ['admin', 'content', 'faqs', 'list', params ?? {}] as const,
        detail: (id: string) => ['admin', 'content', 'faqs', 'detail', id] as const,
      },
      videoCategories: {
        all: ['admin', 'content', 'video-categories'] as const,
        list: (params?: Record<string, unknown>) =>
          ['admin', 'content', 'video-categories', 'list', params ?? {}] as const,
      },
      videos: {
        all: ['admin', 'content', 'videos'] as const,
        list: (params?: Record<string, unknown>) =>
          ['admin', 'content', 'videos', 'list', params ?? {}] as const,
        detail: (id: string) => ['admin', 'content', 'videos', 'detail', id] as const,
      },
    },
    settings: {
      all: ['admin', 'settings'] as const,
      platform: () => ['admin', 'settings', 'platform'] as const,
      standardFee: () => ['admin', 'settings', 'standard-fee'] as const,
      integrations: () => ['admin', 'settings', 'integrations'] as const,
      notificationTemplates: {
        all: ['admin', 'settings', 'notification-templates'] as const,
        list: (params?: Record<string, unknown>) =>
          ['admin', 'settings', 'notification-templates', 'list', params ?? {}] as const,
        detail: (id: string) =>
          ['admin', 'settings', 'notification-templates', 'detail', id] as const,
      },
      notificationChannels: () => ['admin', 'settings', 'notification-channels'] as const,
      notificationDeliveries: (params?: Record<string, unknown>) =>
        ['admin', 'settings', 'notification-deliveries', params ?? {}] as const,
    },
  },
} as const;
