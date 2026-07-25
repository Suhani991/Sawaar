import { Route, Routes } from 'react-router-dom';
import { MainLayout } from '@layouts/MainLayout';
import { AuthLayout } from '@layouts/AuthLayout';
import { HomePage } from '@pages/HomePage';
import { NotFoundPage } from '@pages/NotFoundPage';
import { LoginPage } from '@pages/LoginPage';
import { RegisterPage } from '@pages/RegisterPage';
import { ForgotPasswordPage } from '@pages/ForgotPasswordPage';
import { ResetPasswordPage } from '@pages/ResetPasswordPage';
import { VerifyEmailPage } from '@pages/VerifyEmailPage';
import { MyProfilePage } from '@pages/MyProfilePage';
import { EditProfilePage } from '@pages/EditProfilePage';
import { PublicProfilePage } from '@pages/PublicProfilePage';
import { MyPortfolioPage } from '@pages/MyPortfolioPage';
import { PublicPortfolioPage } from '@pages/PublicPortfolioPage';
import { CreatePortfolioProjectPage } from '@pages/CreatePortfolioProjectPage';
import { EditPortfolioProjectPage } from '@pages/EditPortfolioProjectPage';
import { PortfolioDetailPage } from '@pages/PortfolioDetailPage';
import { MyJobsPage } from '@pages/MyJobsPage';
import { CreateJobPage } from '@pages/CreateJobPage';
import { JobCandidatesPage } from '@pages/JobCandidatesPage';
import { JobBoardPage } from '@pages/JobBoardPage';
import { JobDetailPage } from '@pages/JobDetailPage';
import { SavedJobsPage } from '@pages/SavedJobsPage';
import { MyApplicationsPage } from '@pages/MyApplicationsPage';
import { JobApplicantsPage } from '@pages/JobApplicantsPage';
import { JobAnalyticsPage } from '@pages/JobAnalyticsPage';
import { RecruiterDashboardPage } from '@pages/RecruiterDashboardPage';
import { TrendDashboardPage } from '@pages/TrendDashboardPage';
import { MentorDashboardPage } from '@pages/MentorDashboardPage';
import { AnalyticsPage } from '@pages/AnalyticsPage';
import { AdminLayout } from '@layouts/AdminLayout';
import { AdminDashboardPage } from '@pages/admin/AdminDashboardPage';
import { AdminUsersPage } from '@pages/admin/AdminUsersPage';
import { AdminModerationPage } from '@pages/admin/AdminModerationPage';
import { AdminJobsPage } from '@pages/admin/AdminJobsPage';
import { AdminReportsPage } from '@pages/admin/AdminReportsPage';
import { AdminAiMonitoringPage } from '@pages/admin/AdminAiMonitoringPage';
import { AdminAuditLogPage } from '@pages/admin/AdminAuditLogPage';
import { AdminSettingsPage } from '@pages/admin/AdminSettingsPage';
import { FeedPage } from '@pages/FeedPage';
import { MessagesPage } from '@pages/MessagesPage';
import { NotificationsPage } from '@pages/NotificationsPage';
import { NotificationPreferencesPage } from '@pages/NotificationPreferencesPage';
import { SearchPage } from '@pages/SearchPage';
import { DiscoverPage } from '@pages/DiscoverPage';
import { CollaborationsBoardPage } from '@pages/CollaborationsBoardPage';
import { CreateCollaborationPage } from '@pages/CreateCollaborationPage';
import { MyCollaborationsPage } from '@pages/MyCollaborationsPage';
import { CollaborationDetailPage } from '@pages/CollaborationDetailPage';
import { MyInvitationsPage } from '@pages/MyInvitationsPage';
import { ProtectedRoute } from '@routes/ProtectedRoute';
import { ROUTES } from '@constants/routes.constants';

/**
 * Root route tree — see the full table in docs/ARCHITECTURE.md § 11.1.
 * Static-segment routes (e.g. /portfolio/new) are declared before dynamic
 * ones (/portfolio/:id) for readability; React Router ranks static segments
 * above dynamic params automatically, so ordering doesn't affect matching.
 */
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path={ROUTES.HOME} element={<HomePage />} />

        <Route
          path={ROUTES.PROFILE_ME}
          element={
            <ProtectedRoute>
              <MyProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path={ROUTES.PROFILE_EDIT}
          element={
            <ProtectedRoute>
              <EditProfilePage />
            </ProtectedRoute>
          }
        />
        <Route path="/profile/:username" element={<PublicProfilePage />} />

        <Route
          path={ROUTES.PORTFOLIO_NEW}
          element={
            <ProtectedRoute>
              <CreatePortfolioProjectPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={ROUTES.PORTFOLIO_MY}
          element={
            <ProtectedRoute>
              <MyPortfolioPage />
            </ProtectedRoute>
          }
        />
        <Route path="/portfolio/of/:username" element={<PublicPortfolioPage />} />
        <Route
          path="/portfolio/:id/edit"
          element={
            <ProtectedRoute>
              <EditPortfolioProjectPage />
            </ProtectedRoute>
          }
        />
        <Route path="/portfolio/:id" element={<PortfolioDetailPage />} />

        <Route
          path={ROUTES.JOBS_NEW}
          element={
            <ProtectedRoute roles={['recruiter']}>
              <CreateJobPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={ROUTES.JOBS_MY}
          element={
            <ProtectedRoute roles={['recruiter']}>
              <MyJobsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/jobs/:jobId/candidates"
          element={
            <ProtectedRoute roles={['recruiter']}>
              <JobCandidatesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/jobs/:jobId/applicants"
          element={
            <ProtectedRoute roles={['recruiter']}>
              <JobApplicantsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/jobs/:jobId/analytics"
          element={
            <ProtectedRoute roles={['recruiter']}>
              <JobAnalyticsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={ROUTES.RECRUITER_DASHBOARD}
          element={
            <ProtectedRoute roles={['recruiter']}>
              <RecruiterDashboardPage />
            </ProtectedRoute>
          }
        />

        <Route path={ROUTES.JOB_BOARD} element={<JobBoardPage />} />
        <Route
          path={ROUTES.SAVED_JOBS}
          element={
            <ProtectedRoute roles={['designer']}>
              <SavedJobsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={ROUTES.MY_APPLICATIONS}
          element={
            <ProtectedRoute roles={['designer']}>
              <MyApplicationsPage />
            </ProtectedRoute>
          }
        />
        <Route path="/jobs/browse/:id" element={<JobDetailPage />} />

        <Route
          path={ROUTES.TRENDS}
          element={
            <ProtectedRoute roles={['designer']}>
              <TrendDashboardPage />
            </ProtectedRoute>
          }
        />

        <Route
          path={ROUTES.MENTOR}
          element={
            <ProtectedRoute roles={['designer']}>
              <MentorDashboardPage />
            </ProtectedRoute>
          }
        />

        <Route
          path={ROUTES.ANALYTICS}
          element={
            <ProtectedRoute roles={['designer', 'recruiter']}>
              <AnalyticsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path={ROUTES.FEED}
          element={
            <ProtectedRoute>
              <FeedPage />
            </ProtectedRoute>
          }
        />

        <Route
          path={ROUTES.MESSAGES}
          element={
            <ProtectedRoute>
              <MessagesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/messages/:conversationId"
          element={
            <ProtectedRoute>
              <MessagesPage />
            </ProtectedRoute>
          }
        />

        <Route path={ROUTES.SEARCH} element={<SearchPage />} />
        <Route
          path={ROUTES.DISCOVER}
          element={
            <ProtectedRoute>
              <DiscoverPage />
            </ProtectedRoute>
          }
        />

        <Route
          path={ROUTES.NOTIFICATION_PREFERENCES}
          element={
            <ProtectedRoute>
              <NotificationPreferencesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={ROUTES.NOTIFICATIONS}
          element={
            <ProtectedRoute>
              <NotificationsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path={ROUTES.COLLABORATION_NEW}
          element={
            <ProtectedRoute roles={['designer']}>
              <CreateCollaborationPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={ROUTES.COLLABORATIONS_MY}
          element={
            <ProtectedRoute>
              <MyCollaborationsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={ROUTES.MY_INVITATIONS}
          element={
            <ProtectedRoute>
              <MyInvitationsPage />
            </ProtectedRoute>
          }
        />
        <Route path={ROUTES.COLLABORATIONS_BROWSE} element={<CollaborationsBoardPage />} />
        <Route path="/collaborations/:id" element={<CollaborationDetailPage />} />

        <Route path="*" element={<NotFoundPage />} />
      </Route>

      <Route element={<AuthLayout />}>
        <Route path={ROUTES.LOGIN} element={<LoginPage />} />
        <Route path={ROUTES.REGISTER} element={<RegisterPage />} />
        <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
        <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
        <Route path="/verify-email/:token" element={<VerifyEmailPage />} />
      </Route>

      <Route
        element={
          <ProtectedRoute roles={['admin', 'super_admin']}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route path={ROUTES.ADMIN_DASHBOARD} element={<AdminDashboardPage />} />
        <Route path={ROUTES.ADMIN_USERS} element={<AdminUsersPage />} />
        <Route path={ROUTES.ADMIN_MODERATION} element={<AdminModerationPage />} />
        <Route path={ROUTES.ADMIN_JOBS} element={<AdminJobsPage />} />
        <Route path={ROUTES.ADMIN_REPORTS} element={<AdminReportsPage />} />
        <Route path={ROUTES.ADMIN_AI_MONITORING} element={<AdminAiMonitoringPage />} />
        <Route path={ROUTES.ADMIN_AUDIT_LOGS} element={<AdminAuditLogPage />} />
        <Route
          path={ROUTES.ADMIN_SETTINGS}
          element={
            <ProtectedRoute roles={['super_admin']}>
              <AdminSettingsPage />
            </ProtectedRoute>
          }
        />
      </Route>
    </Routes>
  );
}
