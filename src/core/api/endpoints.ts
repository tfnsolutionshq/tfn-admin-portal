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
    waitlist: {
      list: '/admin/waitlist',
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
        `/admin/cohorts/${encodeURIComponent(id)}/classroom/posts/${encodeURIComponent(postId)}/like`,
    },
    programmes: {
      list: '/admin/programmes',
      create: '/admin/programmes',
      detail: (id: string) => `/admin/programmes/${encodeURIComponent(id)}`,
      update: (id: string) => `/admin/programmes/${encodeURIComponent(id)}`,
      delete: (id: string) => `/admin/programmes/${encodeURIComponent(id)}`,
      curriculum: (id: string) => `/admin/programmes/${encodeURIComponent(id)}/curriculum`,
      reorderModules: (id: string, levelId: string) =>
        `/admin/programmes/${encodeURIComponent(id)}/levels/${encodeURIComponent(levelId)}/modules/order`,
      certificationsOf: (id: string) =>
        `/admin/programmes/${encodeURIComponent(id)}/certifications`,
      tags: (id: string) => `/admin/programmes/${encodeURIComponent(id)}/tags`,
      tools: (id: string) => `/admin/programmes/${encodeURIComponent(id)}/tools`,
      website: (id: string) => `/admin/programmes/${encodeURIComponent(id)}/website`,
      preview: (id: string) => `/admin/programmes/${encodeURIComponent(id)}/preview`,
      status: (id: string) => `/admin/programmes/${encodeURIComponent(id)}/status`,
      publishVersion: (id: string) =>
        `/admin/programmes/${encodeURIComponent(id)}/publish-version`,
      versions: (id: string) => `/admin/programmes/${encodeURIComponent(id)}/versions`,
      versionDetail: (id: string, versionNumber: number | string) =>
        `/admin/programmes/${encodeURIComponent(id)}/versions/${encodeURIComponent(String(versionNumber))}`,
      categories: '/admin/programme-categories',
      certifications: '/admin/certifications',
      certificationDetail: (id: string) => `/admin/certifications/${encodeURIComponent(id)}`,
    },
    files: {
      upload: '/admin/files',
      detail: (id: string) => `/admin/files/${encodeURIComponent(id)}`,
    },
    facilitators: {
      list: '/admin/facilitators',
      invite: '/admin/facilitators',
      detail: (id: string) => `/admin/facilitators/${encodeURIComponent(id)}`,
      assignments: (id: string) => `/admin/facilitators/${encodeURIComponent(id)}/assignments`,
      resendInvite: (id: string) => `/admin/facilitators/${encodeURIComponent(id)}/resend-invite`,
      deactivate: (id: string) => `/admin/facilitators/${encodeURIComponent(id)}/deactivate`,
      activate: (id: string) => `/admin/facilitators/${encodeURIComponent(id)}/activate`,
    },
    students: {
      list: '/admin/students',
      create: '/admin/students',
      detail: (id: string) => `/admin/students/${encodeURIComponent(id)}`,
      enrolments: (id: string) => `/admin/students/${encodeURIComponent(id)}/enrolments`,
      resetPassword: (id: string) => `/admin/students/${encodeURIComponent(id)}/reset-password`,
      deactivate: (id: string) => `/admin/students/${encodeURIComponent(id)}/deactivate`,
      activate: (id: string) => `/admin/students/${encodeURIComponent(id)}/activate`,
    },
    staff: {
      list: '/admin/staff',
      create: '/admin/staff',
      detail: (id: string) => `/admin/staff/${encodeURIComponent(id)}`,
      update: (id: string) => `/admin/staff/${encodeURIComponent(id)}`,
      delete: (id: string) => `/admin/staff/${encodeURIComponent(id)}`,
      setRoles: (id: string) => `/admin/staff/${encodeURIComponent(id)}/roles`,
      resendInvite: (id: string) => `/admin/staff/${encodeURIComponent(id)}/resend-invite`,
      deactivate: (id: string) => `/admin/staff/${encodeURIComponent(id)}/deactivate`,
      activate: (id: string) => `/admin/staff/${encodeURIComponent(id)}/activate`,
    },
    roles: {
      list: '/admin/roles',
      create: '/admin/roles',
      detail: (id: string) => `/admin/roles/${encodeURIComponent(id)}`,
      matrix: (id: string) => `/admin/roles/${encodeURIComponent(id)}/matrix`,
      permissionMatrix: '/admin/permission-matrix',
    },
    finance: {
      kpis: '/admin/finance/kpis',
      fundingSummary: '/admin/finance/funding-summary',
      payments: {
        list: '/admin/payments',
        detail: (id: string) => `/admin/payments/${encodeURIComponent(id)}`,
        confirmTransfer: (id: string) =>
          `/admin/payments/${encodeURIComponent(id)}/confirm-transfer`,
        receipt: (id: string) => `/admin/payments/${encodeURIComponent(id)}/receipt`,
        exports: '/admin/payments/exports',
        exportDetail: (exportId: string) =>
          `/admin/payments/exports/${encodeURIComponent(exportId)}`,
      },
      promoCodes: {
        list: '/admin/promo-codes',
        create: '/admin/promo-codes',
        detail: (id: string) => `/admin/promo-codes/${encodeURIComponent(id)}`,
        update: (id: string) => `/admin/promo-codes/${encodeURIComponent(id)}`,
        toggle: (id: string) => `/admin/promo-codes/${encodeURIComponent(id)}/toggle`,
        delete: (id: string) => `/admin/promo-codes/${encodeURIComponent(id)}`,
      },
    },
    certificates: {
      list: '/admin/certificates',
      create: '/admin/certificates',
      detail: (id: string) => `/admin/certificates/${encodeURIComponent(id)}`,
      pdf: (id: string) => `/admin/certificates/${encodeURIComponent(id)}/pdf`,
      revoke: (id: string) => `/admin/certificates/${encodeURIComponent(id)}/revoke`,
      reissue: (id: string) => `/admin/certificates/${encodeURIComponent(id)}/reissue`,
      ready: '/admin/certificates/ready',
      rules: '/admin/certificates/rules',
      assessment: (enrolmentId: string) =>
        `/admin/certificates/assessments/${encodeURIComponent(enrolmentId)}`,
      verifyPublic: (certificateNumber: string) =>
        `/public/certificates/${encodeURIComponent(certificateNumber)}`,
    },
    hub: {
      overview: '/admin/hub/overview',
      hours: '/admin/hub/hours',
      spaces: {
        list: '/admin/hub/spaces',
        create: '/admin/hub/spaces',
        update: (id: string) => `/admin/hub/spaces/${encodeURIComponent(id)}`,
        updateRates: (id: string) => `/admin/hub/spaces/${encodeURIComponent(id)}/rates`,
      },
      bookings: {
        list: '/admin/hub/bookings',
        create: '/admin/hub/bookings',
        detail: (id: string) => `/admin/hub/bookings/${encodeURIComponent(id)}`,
        confirm: (id: string) => `/admin/hub/bookings/${encodeURIComponent(id)}/confirm`,
        markPaid: (id: string) => `/admin/hub/bookings/${encodeURIComponent(id)}/mark-paid`,
        checkIn: (id: string) => `/admin/hub/bookings/${encodeURIComponent(id)}/check-in`,
        complete: (id: string) => `/admin/hub/bookings/${encodeURIComponent(id)}/complete`,
        decline: (id: string) => `/admin/hub/bookings/${encodeURIComponent(id)}/decline`,
      },
    },
    content: {
      blogCategories: {
        list: '/admin/content/blog-categories',
        create: '/admin/content/blog-categories',
        update: (id: string) => `/admin/content/blog-categories/${encodeURIComponent(id)}`,
        delete: (id: string) => `/admin/content/blog-categories/${encodeURIComponent(id)}`,
      },
      blog: {
        list: '/admin/content/blog',
        create: '/admin/content/blog',
        detail: (id: string) => `/admin/content/blog/${encodeURIComponent(id)}`,
        update: (id: string) => `/admin/content/blog/${encodeURIComponent(id)}`,
        media: (id: string) => `/admin/content/blog/${encodeURIComponent(id)}/media`,
        publish: (id: string) => `/admin/content/blog/${encodeURIComponent(id)}/publish`,
        unpublish: (id: string) => `/admin/content/blog/${encodeURIComponent(id)}/unpublish`,
        delete: (id: string) => `/admin/content/blog/${encodeURIComponent(id)}`,
      },
      stories: {
        list: '/admin/content/stories',
        create: '/admin/content/stories',
        detail: (id: string) => `/admin/content/stories/${encodeURIComponent(id)}`,
        update: (id: string) => `/admin/content/stories/${encodeURIComponent(id)}`,
        media: (id: string) => `/admin/content/stories/${encodeURIComponent(id)}/media`,
        publish: (id: string) => `/admin/content/stories/${encodeURIComponent(id)}/publish`,
        unpublish: (id: string) => `/admin/content/stories/${encodeURIComponent(id)}/unpublish`,
        delete: (id: string) => `/admin/content/stories/${encodeURIComponent(id)}`,
      },
      talent: {
        list: '/admin/content/talent',
        create: '/admin/content/talent',
        detail: (id: string) => `/admin/content/talent/${encodeURIComponent(id)}`,
        update: (id: string) => `/admin/content/talent/${encodeURIComponent(id)}`,
        media: (id: string) => `/admin/content/talent/${encodeURIComponent(id)}/media`,
        consent: (id: string) => `/admin/content/talent/${encodeURIComponent(id)}/consent`,
        publish: (id: string) => `/admin/content/talent/${encodeURIComponent(id)}/publish`,
        unpublish: (id: string) => `/admin/content/talent/${encodeURIComponent(id)}/unpublish`,
        delete: (id: string) => `/admin/content/talent/${encodeURIComponent(id)}`,
      },
      careers: {
        list: '/admin/content/careers',
        create: '/admin/content/careers',
        detail: (id: string) => `/admin/content/careers/${encodeURIComponent(id)}`,
        update: (id: string) => `/admin/content/careers/${encodeURIComponent(id)}`,
        publish: (id: string) => `/admin/content/careers/${encodeURIComponent(id)}/publish`,
        unpublish: (id: string) => `/admin/content/careers/${encodeURIComponent(id)}/unpublish`,
        delete: (id: string) => `/admin/content/careers/${encodeURIComponent(id)}`,
      },
      faqs: {
        list: '/admin/content/faqs',
        create: '/admin/content/faqs',
        detail: (id: string) => `/admin/content/faqs/${encodeURIComponent(id)}`,
        update: (id: string) => `/admin/content/faqs/${encodeURIComponent(id)}`,
        publish: (id: string) => `/admin/content/faqs/${encodeURIComponent(id)}/publish`,
        unpublish: (id: string) => `/admin/content/faqs/${encodeURIComponent(id)}/unpublish`,
        delete: (id: string) => `/admin/content/faqs/${encodeURIComponent(id)}`,
      },
      videoCategories: {
        list: '/admin/content/video-categories',
        create: '/admin/content/video-categories',
        update: (id: string) => `/admin/content/video-categories/${encodeURIComponent(id)}`,
        delete: (id: string) => `/admin/content/video-categories/${encodeURIComponent(id)}`,
      },
      videos: {
        list: '/admin/content/videos',
        create: '/admin/content/videos',
        detail: (id: string) => `/admin/content/videos/${encodeURIComponent(id)}`,
        update: (id: string) => `/admin/content/videos/${encodeURIComponent(id)}`,
        media: (id: string) => `/admin/content/videos/${encodeURIComponent(id)}/media`,
        publish: (id: string) => `/admin/content/videos/${encodeURIComponent(id)}/publish`,
        unpublish: (id: string) => `/admin/content/videos/${encodeURIComponent(id)}/unpublish`,
        delete: (id: string) => `/admin/content/videos/${encodeURIComponent(id)}`,
      },
    },
    settings: {
      platform: '/admin/settings',
      standardFee: '/admin/standard-fee',
      integrations: '/admin/integrations',
      integrationDetail: (key: string) => `/admin/integrations/${encodeURIComponent(key)}`,
      notificationTemplates: {
        list: '/admin/notification-templates',
        detail: (id: string) => `/admin/notification-templates/${encodeURIComponent(id)}`,
        update: (id: string) => `/admin/notification-templates/${encodeURIComponent(id)}`,
        delete: (id: string) => `/admin/notification-templates/${encodeURIComponent(id)}`,
        preview: (id: string) => `/admin/notification-templates/${encodeURIComponent(id)}/preview`,
      },
      notificationChannels: '/admin/notification-channels',
      notificationDeliveries: '/admin/notification-deliveries',
    },
  },
} as const;
