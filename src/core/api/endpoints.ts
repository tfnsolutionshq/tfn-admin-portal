/**
 * Central dictionary for API endpoint paths.
 * Services pass these relative paths to HttpClient.
 */
export const ENDPOINTS = {
  auth: {
    login: '/auth/login',
    forgotPassword: '/auth/forgot-password',
    resetPassword: '/auth/reset-password',
    me: '/auth/me',
    changePassword: '/auth/change-password',
    logout: '/auth/logout',
    logoutAll: '/auth/logout-all',
  },
  admin: {
    ping: '/admin/ping',
    dashboard: '/admin/dashboard',
    report: (reportName: string) => `/admin/reports/${encodeURIComponent(reportName)}`,
    notifications: {
      list: '/admin/notifications',
      markRead: (id: string) => `/admin/notifications/${encodeURIComponent(id)}/read`,
      markAllRead: '/admin/notifications/read-all',
    },
    activity: {
      list: '/admin/activity',
    },
    requests: {
      list: '/admin/requests',
      detail: (id: string) => `/admin/requests/${encodeURIComponent(id)}`,
      owners: (id: string) => `/admin/requests/${encodeURIComponent(id)}/owners`,
      assignOwner: (id: string) => `/admin/requests/${encodeURIComponent(id)}/owner`,
      changeStatus: (id: string) => `/admin/requests/${encodeURIComponent(id)}/status`,
      addNote: (id: string) => `/admin/requests/${encodeURIComponent(id)}/notes`,
      action: (id: string, action: string) =>
        `/admin/requests/${encodeURIComponent(id)}/actions/${encodeURIComponent(action)}`,
    },
  },
} as const;
