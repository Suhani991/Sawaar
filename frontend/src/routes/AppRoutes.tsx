import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { MainLayout } from '@layouts/MainLayout';
import { AuthLayout } from '@layouts/AuthLayout';
import { AdminLayout } from '@layouts/AdminLayout';
import { ProtectedRoute } from '@routes/ProtectedRoute';
import { RouteFallback } from '@routes/RouteFallback';
import { ROUTES } from '@constants/routes.constants';

const HomePage = lazy(() => import('@pages/HomePage').then((m) => ({ default: m.HomePage })));
const NotFoundPage = lazy(() => import('@pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));
const LoginPage = lazy(() => import('@pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('@pages/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const ForgotPasswordPage = lazy(() =>
  import('@pages/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })),
);
const ResetPasswordPage = lazy(() =>
  import('@pages/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })),
);
const VerifyEmailPage = lazy(() => import('@pages/VerifyEmailPage').then((m) => ({ default: m.VerifyEmailPage })));
const MyProfilePage = lazy(() => import('@pages/MyProfilePage').then((m) => ({ default: m.MyProfilePage })));
const EditProfilePage = lazy(() => import('@pages/EditProfilePage').then((m) => ({ default: m.EditProfilePage })));
const PublicProfilePage = lazy(() =>
  import('@pages/PublicProfilePage').then((m) => ({ default: m.PublicProfilePage })),
);
const MyPortfolioPage = lazy(() => import('@pages/MyPortfolioPage').then((m) => ({ default: m.MyPortfolioPage })));
const PublicPortfolioPage = lazy(() =>
  import('@pages/PublicPortfolioPage').then((m) => ({ default: m.PublicPortfolioPage })),
);
const CreatePortfolioProjectPage = lazy(() =>
  import('@pages/CreatePortfolioProjectPage').then((m) => ({ default: m.CreatePortfolioProjectPage })),
);
const EditPortfolioProjectPage = lazy(() =>
  import('@pages/EditPortfolioProjectPage').then((m) => ({ default: m.EditPortfolioProjectPage })),
);
const PortfolioDetailPage = lazy(() =>
  import('@pages/PortfolioDetailPage').then((m) => ({ default: m.PortfolioDetailPage })),
);
const MyJobsPage = lazy(() => import('@pages/MyJobsPage').then((m) => ({ default: m.MyJobsPage })));
const CreateJobPage = lazy(() => import('@pages/CreateJobPage').then((m) => ({ default: m.CreateJobPage })));
const JobCandidatesPage = lazy(() =>
  import('@pages/JobCandidatesPage').then((m) => ({ default: m.JobCandidatesPage })),
);
const JobBoardPage = lazy(() => import('@pages/JobBoardPage').then((m) => ({ default: m.JobBoardPage })));
const JobDetailPage = lazy(() => import('@pages/JobDetailPage').then((m) => ({ default: m.JobDetailPage })));
const SavedJobsPage = lazy(() => import('@pages/SavedJobsPage').then((m) => ({ default: m.SavedJobsPage })));
const MyApplicationsPage = lazy(() =>
  import('@pages/MyApplicationsPage').then((m) => ({ default: m.MyApplicationsPage })),
);
const JobApplicantsPage = lazy(() =>
  import('@pages/JobApplicantsPage').then((m) => ({ default: m.JobApplicantsPage })),
);
const JobAnalyticsPage = lazy(() => import('@pages/JobAnalyticsPage').then((m) => ({ default: m.JobAnalyticsPage })));
const RecruiterDashboardPage = lazy(() =>
  import('@pages/RecruiterDashboardPage').then((m) => ({ default: m.RecruiterDashboardPage })),
);
const TrendDashboardPage = lazy(() =>
  import('@pages/TrendDashboardPage').then((m) => ({ default: m.TrendDashboardPage })),
);
const MentorDashboardPage = lazy(() =>
  import('@pages/MentorDashboardPage').then((m) => ({ default: m.MentorDashboardPage })),
);
const AnalyticsPage = lazy(() => import('@pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })));
const AdminDashboardPage = lazy(() =>
  import('@pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
);
const AdminUsersPage = lazy(() =>
  import('@pages/admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage })),
);
const AdminModerationPage = lazy(() =>
  import('@pages/admin/AdminModerationPage').then((m) => ({ default: m.AdminModerationPage })),
);
const AdminJobsPage = lazy(() => import('@pages/admin/AdminJobsPage').then((m) => ({ default: m.AdminJobsPage })));
const AdminReportsPage = lazy(() =>
  import('@pages/admin/AdminReportsPage').then((m) => ({ default: m.AdminReportsPage })),
);
const AdminAiMonitoringPage = lazy(() =>
  import('@pages/admin/AdminAiMonitoringPage').then((m) => ({ default: m.AdminAiMonitoringPage })),
);
const AdminAuditLogPage = lazy(() =>
  import('@pages/admin/AdminAuditLogPage').then((m) => ({ default: m.AdminAuditLogPage })),
);
const AdminSettingsPage = lazy(() =>
  import('@pages/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage })),
);
const FeedPage = lazy(() => import('@pages/FeedPage').then((m) => ({ default: m.FeedPage })));
const MessagesPage = lazy(() => import('@pages/MessagesPage').then((m) => ({ default: m.MessagesPage })));
const NotificationsPage = lazy(() =>
  import('@pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage })),
);
const NotificationPreferencesPage = lazy(() =>
  import('@pages/NotificationPreferencesPage').then((m) => ({ default: m.NotificationPreferencesPage })),
);
const SearchPage = lazy(() => import('@pages/SearchPage').then((m) => ({ default: m.SearchPage })));
const DiscoverPage = lazy(() => import('@pages/DiscoverPage').then((m) => ({ default: m.DiscoverPage })));
const CollaborationsBoardPage = lazy(() =>
  import('@pages/CollaborationsBoardPage').then((m) => ({ default: m.CollaborationsBoardPage })),
);
const CreateCollaborationPage = lazy(() =>
  import('@pages/CreateCollaborationPage').then((m) => ({ default: m.CreateCollaborationPage })),
);
const MyCollaborationsPage = lazy(() =>
  import('@pages/MyCollaborationsPage').then((m) => ({ default: m.MyCollaborationsPage })),
);
const CollaborationDetailPage = lazy(() =>
  import('@pages/CollaborationDetailPage').then((m) => ({ default: m.CollaborationDetailPage })),
);
const MyInvitationsPage = lazy(() =>
  import('@pages/MyInvitationsPage').then((m) => ({ default: m.MyInvitationsPage })),
);

/**
 * Root route tree — see the full table in docs/ARCHITECTURE.md § 11.1.
 * Static-segment routes (e.g. /portfolio/new) are declared before dynamic
 * ones (/portfolio/:id) for readability; React Router ranks static segments
 * above dynamic params automatically, so ordering doesn't affect matching.
 *
 * Every page is code-split via `lazy()` — only the layout shells (Main/Auth/
 * Admin) and the route table itself are in the main bundle. Each layout's
 * `<Outlet/>` is wrapped in its own `<Suspense>` so navigating within a shell
 * shows a small centered `Spinner` in the content area rather than
 * unmounting the persistent sidebar/navbar.
 */
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route
          path={ROUTES.HOME}
          element={
            <Suspense fallback={<RouteFallback />}>
              <HomePage />
            </Suspense>
          }
        />

        <Route
          path={ROUTES.PROFILE_ME}
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <MyProfilePage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path={ROUTES.PROFILE_EDIT}
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <EditProfilePage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile/:username"
          element={
            <Suspense fallback={<RouteFallback />}>
              <PublicProfilePage />
            </Suspense>
          }
        />

        <Route
          path={ROUTES.PORTFOLIO_NEW}
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <CreatePortfolioProjectPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path={ROUTES.PORTFOLIO_MY}
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <MyPortfolioPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/portfolio/of/:username"
          element={
            <Suspense fallback={<RouteFallback />}>
              <PublicPortfolioPage />
            </Suspense>
          }
        />
        <Route
          path="/portfolio/:id/edit"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <EditPortfolioProjectPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/portfolio/:id"
          element={
            <Suspense fallback={<RouteFallback />}>
              <PortfolioDetailPage />
            </Suspense>
          }
        />

        <Route
          path={ROUTES.JOBS_NEW}
          element={
            <ProtectedRoute roles={['recruiter']}>
              <Suspense fallback={<RouteFallback />}>
                <CreateJobPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path={ROUTES.JOBS_MY}
          element={
            <ProtectedRoute roles={['recruiter']}>
              <Suspense fallback={<RouteFallback />}>
                <MyJobsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/jobs/:jobId/candidates"
          element={
            <ProtectedRoute roles={['recruiter']}>
              <Suspense fallback={<RouteFallback />}>
                <JobCandidatesPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/jobs/:jobId/applicants"
          element={
            <ProtectedRoute roles={['recruiter']}>
              <Suspense fallback={<RouteFallback />}>
                <JobApplicantsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/jobs/:jobId/analytics"
          element={
            <ProtectedRoute roles={['recruiter']}>
              <Suspense fallback={<RouteFallback />}>
                <JobAnalyticsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path={ROUTES.RECRUITER_DASHBOARD}
          element={
            <ProtectedRoute roles={['recruiter']}>
              <Suspense fallback={<RouteFallback />}>
                <RecruiterDashboardPage />
              </Suspense>
            </ProtectedRoute>
          }
        />

        <Route
          path={ROUTES.JOB_BOARD}
          element={
            <Suspense fallback={<RouteFallback />}>
              <JobBoardPage />
            </Suspense>
          }
        />
        <Route
          path={ROUTES.SAVED_JOBS}
          element={
            <ProtectedRoute roles={['designer']}>
              <Suspense fallback={<RouteFallback />}>
                <SavedJobsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path={ROUTES.MY_APPLICATIONS}
          element={
            <ProtectedRoute roles={['designer']}>
              <Suspense fallback={<RouteFallback />}>
                <MyApplicationsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/jobs/browse/:id"
          element={
            <Suspense fallback={<RouteFallback />}>
              <JobDetailPage />
            </Suspense>
          }
        />

        <Route
          path={ROUTES.TRENDS}
          element={
            <ProtectedRoute roles={['designer']}>
              <Suspense fallback={<RouteFallback />}>
                <TrendDashboardPage />
              </Suspense>
            </ProtectedRoute>
          }
        />

        <Route
          path={ROUTES.MENTOR}
          element={
            <ProtectedRoute roles={['designer']}>
              <Suspense fallback={<RouteFallback />}>
                <MentorDashboardPage />
              </Suspense>
            </ProtectedRoute>
          }
        />

        <Route
          path={ROUTES.ANALYTICS}
          element={
            <ProtectedRoute roles={['designer', 'recruiter']}>
              <Suspense fallback={<RouteFallback />}>
                <AnalyticsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />

        <Route
          path={ROUTES.FEED}
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <FeedPage />
              </Suspense>
            </ProtectedRoute>
          }
        />

        <Route
          path={ROUTES.MESSAGES}
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <MessagesPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="/messages/:conversationId"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <MessagesPage />
              </Suspense>
            </ProtectedRoute>
          }
        />

        <Route
          path={ROUTES.SEARCH}
          element={
            <Suspense fallback={<RouteFallback />}>
              <SearchPage />
            </Suspense>
          }
        />
        <Route
          path={ROUTES.DISCOVER}
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <DiscoverPage />
              </Suspense>
            </ProtectedRoute>
          }
        />

        <Route
          path={ROUTES.NOTIFICATION_PREFERENCES}
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <NotificationPreferencesPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path={ROUTES.NOTIFICATIONS}
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <NotificationsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />

        <Route
          path={ROUTES.COLLABORATION_NEW}
          element={
            <ProtectedRoute roles={['designer']}>
              <Suspense fallback={<RouteFallback />}>
                <CreateCollaborationPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path={ROUTES.COLLABORATIONS_MY}
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <MyCollaborationsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path={ROUTES.MY_INVITATIONS}
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <MyInvitationsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path={ROUTES.COLLABORATIONS_BROWSE}
          element={
            <Suspense fallback={<RouteFallback />}>
              <CollaborationsBoardPage />
            </Suspense>
          }
        />
        <Route
          path="/collaborations/:id"
          element={
            <Suspense fallback={<RouteFallback />}>
              <CollaborationDetailPage />
            </Suspense>
          }
        />

        <Route
          path="*"
          element={
            <Suspense fallback={<RouteFallback />}>
              <NotFoundPage />
            </Suspense>
          }
        />
      </Route>

      <Route element={<AuthLayout />}>
        <Route
          path={ROUTES.LOGIN}
          element={
            <Suspense fallback={<RouteFallback />}>
              <LoginPage />
            </Suspense>
          }
        />
        <Route
          path={ROUTES.REGISTER}
          element={
            <Suspense fallback={<RouteFallback />}>
              <RegisterPage />
            </Suspense>
          }
        />
        <Route
          path={ROUTES.FORGOT_PASSWORD}
          element={
            <Suspense fallback={<RouteFallback />}>
              <ForgotPasswordPage />
            </Suspense>
          }
        />
        <Route
          path="/reset-password/:token"
          element={
            <Suspense fallback={<RouteFallback />}>
              <ResetPasswordPage />
            </Suspense>
          }
        />
        <Route
          path="/verify-email/:token"
          element={
            <Suspense fallback={<RouteFallback />}>
              <VerifyEmailPage />
            </Suspense>
          }
        />
      </Route>

      <Route
        element={
          <ProtectedRoute roles={['admin', 'super_admin']}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route
          path={ROUTES.ADMIN_DASHBOARD}
          element={
            <Suspense fallback={<RouteFallback />}>
              <AdminDashboardPage />
            </Suspense>
          }
        />
        <Route
          path={ROUTES.ADMIN_USERS}
          element={
            <Suspense fallback={<RouteFallback />}>
              <AdminUsersPage />
            </Suspense>
          }
        />
        <Route
          path={ROUTES.ADMIN_MODERATION}
          element={
            <Suspense fallback={<RouteFallback />}>
              <AdminModerationPage />
            </Suspense>
          }
        />
        <Route
          path={ROUTES.ADMIN_JOBS}
          element={
            <Suspense fallback={<RouteFallback />}>
              <AdminJobsPage />
            </Suspense>
          }
        />
        <Route
          path={ROUTES.ADMIN_REPORTS}
          element={
            <Suspense fallback={<RouteFallback />}>
              <AdminReportsPage />
            </Suspense>
          }
        />
        <Route
          path={ROUTES.ADMIN_AI_MONITORING}
          element={
            <Suspense fallback={<RouteFallback />}>
              <AdminAiMonitoringPage />
            </Suspense>
          }
        />
        <Route
          path={ROUTES.ADMIN_AUDIT_LOGS}
          element={
            <Suspense fallback={<RouteFallback />}>
              <AdminAuditLogPage />
            </Suspense>
          }
        />
        <Route
          path={ROUTES.ADMIN_SETTINGS}
          element={
            <ProtectedRoute roles={['super_admin']}>
              <Suspense fallback={<RouteFallback />}>
                <AdminSettingsPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
      </Route>
    </Routes>
  );
}
