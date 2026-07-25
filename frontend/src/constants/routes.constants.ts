/**
 * Central route-path registry. Every <Link>/<Route> references this instead of
 * a hardcoded string, so a path only ever changes in one place — see the full
 * route table in docs/ARCHITECTURE.md § 11.1.
 */
export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: (token: string) => `/reset-password/${token}`,
  VERIFY_EMAIL: (token: string) => `/verify-email/${token}`,

  PROFILE_ME: '/profile/me',
  PROFILE_EDIT: '/profile/me/edit',
  PROFILE_BY_USERNAME: (username: string) => `/profile/${username}`,

  PORTFOLIO_MY: '/portfolio',
  PORTFOLIO_NEW: '/portfolio/new',
  PORTFOLIO_EDIT: (id: string) => `/portfolio/${id}/edit`,
  PORTFOLIO_DETAIL: (id: string) => `/portfolio/${id}`,
  PORTFOLIO_BY_USERNAME: (username: string) => `/portfolio/of/${username}`,

  JOBS_MY: '/jobs',
  JOBS_NEW: '/jobs/new',
  JOB_CANDIDATES: (jobId: string) => `/jobs/${jobId}/candidates`,
  JOB_APPLICANTS: (jobId: string) => `/jobs/${jobId}/applicants`,
  JOB_ANALYTICS: (jobId: string) => `/jobs/${jobId}/analytics`,

  JOB_BOARD: '/jobs/browse',
  JOB_DETAIL: (jobId: string) => `/jobs/browse/${jobId}`,
  SAVED_JOBS: '/jobs/saved',
  MY_APPLICATIONS: '/applications/me',

  RECRUITER_DASHBOARD: '/recruiter/dashboard',

  TRENDS: '/trends',
  MENTOR: '/mentor',
  ANALYTICS: '/analytics',

  FEED: '/feed',

  MESSAGES: '/messages',
  MESSAGE_THREAD: (conversationId: string) => `/messages/${conversationId}`,

  NOTIFICATIONS: '/notifications',
  NOTIFICATION_PREFERENCES: '/notifications/preferences',

  SEARCH: '/search',
  DISCOVER: '/discover',

  COLLABORATIONS_BROWSE: '/collaborations',
  COLLABORATIONS_MY: '/collaborations/mine',
  COLLABORATION_NEW: '/collaborations/new',
  COLLABORATION_DETAIL: (id: string) => `/collaborations/${id}`,
  MY_INVITATIONS: '/invitations/me',

  ADMIN_DASHBOARD: '/admin',
  ADMIN_USERS: '/admin/users',
  ADMIN_MODERATION: '/admin/moderation',
  ADMIN_JOBS: '/admin/jobs',
  ADMIN_REPORTS: '/admin/reports',
  ADMIN_AI_MONITORING: '/admin/ai',
  ADMIN_AUDIT_LOGS: '/admin/audit-logs',
  ADMIN_SETTINGS: '/admin/settings',
} as const;
