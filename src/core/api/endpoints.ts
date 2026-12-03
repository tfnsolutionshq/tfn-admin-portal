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
    admissions: {
      awaitingPayment: '/admin/admissions/awaiting-payment',
      allocationQueue: '/admin/admissions/allocation-queue',
      allocate: (id: string) => `/admin/admissions/${encodeURIComponent(id)}/allocate`,
      reassignCohort: (id: string) => `/admin/admissions/${encodeURIComponent(id)}/reassign-cohort`,
      remind: (id: string) => `/admin/admissions/${encodeURIComponent(id)}/remind`,
      renewHold: (id: string) => `/admin/admissions/${encodeURIComponent(id)}/renew-hold`,
      collectCash: (id: string) => `/admin/admissions/${encodeURIComponent(id)}/collect-cash`,
      markTransferPaid: (id: string) =>
        `/admin/admissions/${encodeURIComponent(id)}/mark-transfer-paid`,
    },
    scholarships: {
      list: '/admin/scholarship-applications',
      detail: (id: string) => `/admin/scholarship-applications/${encodeURIComponent(id)}`,
      sendTest: (id: string) =>
        `/admin/scholarship-applications/${encodeURIComponent(id)}/send-test`,
      recordScore: (id: string) =>
        `/admin/scholarship-applications/${encodeURIComponent(id)}/score`,
      award: (id: string) => `/admin/scholarship-applications/${encodeURIComponent(id)}/award`,
      decline: (id: string) =>
        `/admin/scholarship-applications/${encodeURIComponent(id)}/decline`,
      testSettings: '/admin/scholarship-test',
    },
    cohorts: {
      list: '/admin/cohorts',
      create: '/admin/cohorts',
      detail: (id: string) => `/admin/cohorts/${encodeURIComponent(id)}`,
      update: (id: string) => `/admin/cohorts/${encodeURIComponent(id)}`,
      delete: (id: string) => `/admin/cohorts/${encodeURIComponent(id)}`,
      open: (id: string) => `/admin/cohorts/${encodeURIComponent(id)}/open`,
      close: (id: string) => `/admin/cohorts/${encodeURIComponent(id)}/close`,
      start: (id: string) => `/admin/cohorts/${encodeURIComponent(id)}/start`,
      complete: (id: string) => `/admin/cohorts/${encodeURIComponent(id)}/complete`,
      assignFacilitator: (id: string) => `/admin/cohorts/${encodeURIComponent(id)}/facilitators`,
      unassignFacilitator: (id: string, userId: string) =>
        `/admin/cohorts/${encodeURIComponent(id)}/facilitators/${encodeURIComponent(userId)}`,
      members: (id: string) => `/admin/cohorts/${encodeURIComponent(id)}/members`,
      moveMember: (id: string, enrolmentId: string) =>
        `/admin/cohorts/${encodeURIComponent(id)}/members/${encodeURIComponent(enrolmentId)}/move`,
      sessions: (id: string) => `/admin/cohorts/${encodeURIComponent(id)}/sessions`,
      sessionDetail: (id: string, sessionId: string) =>
        `/admin/cohorts/${encodeURIComponent(id)}/sessions/${encodeURIComponent(sessionId)}`,
      sessionAttendance: (id: string, sessionId: string) =>
        `/admin/cohorts/${encodeURIComponent(id)}/sessions/${encodeURIComponent(sessionId)}/attendance`,
      classroomPosts: (id: string) => `/admin/cohorts/${encodeURIComponent(id)}/classroom/posts`,
      classroomPostDetail: (id: string, postId: string) =>
        `/admin/cohorts/${encodeURIComponent(id)}/classroom/posts/${encodeURIComponent(postId)}`,
      classroomPostPin: (id: string, postId: string) =>
        `/admin/cohorts/${encodeURIComponent(id)}/classroom/posts/${encodeURIComponent(postId)}/pin`,
      classroomPostUnpin: (id: string, postId: string) =>
        `/admin/cohorts/${encodeURIComponent(id)}/classroom/posts/${encodeURIComponent(postId)}/unpin`,
      classroomPostLike: (id: string, postId: string) =>
        `/admin/cohorts/${encodeURIComponent(id)}/classroom/${encodeURIComponent(postId)}/like`,
    },
    programmes: {
      list: '/admin/programmes',
    },
    facilitators: {
      list: '/admin/facilitators',
    },
    staff: {
      list: '/admin/staff',
    },
  },
} as const;
