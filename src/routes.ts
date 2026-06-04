export const routes = {
  home: "/",
  auth: {
    signIn: "/auth/sign-in",
    passwordless: "/auth/passwordless",
    verify: "/auth/passwordless/verify",
    invite: (token = ":token") => `/auth/invite/${token}`
  },
  educator: {
    assignments: "/educator/assignments",
    assignmentNew: "/educator/assignments/new",
    assignmentDetail: (id = ":assignmentId") => `/educator/assignments/${id}`,
    live: "/educator/live",
    reports: "/educator/reports",
    samples: "/educator/samples",
    help: "/educator/help",
    settings: "/educator/settings"
  },
  student: {
    assignments: "/student/assignments",
    assignmentDetail: (id = ":assignmentId") => `/student/assignments/${id}`,
    workspace: (id = ":assignmentId") => `/student/workspace/${id}`,
    history: (id = ":assignmentId") => `/student/history/${id}`,
    submission: (id = ":submissionId") => `/student/submissions/${id}`
  },
  review: {
    report: (id = ":reportId") => `/review/reports/${id}`
  },
  admin: {
    policy: "/admin/policy",
    audit: "/admin/audit",
    roles: "/admin/roles",
    analytics: "/admin/analytics",
    settings: "/admin/settings"
  }
} as const;

