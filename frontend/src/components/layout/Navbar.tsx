import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import { Button } from '@components/ui/Button';
import { NotificationBell } from '@components/notifications/NotificationBell';
import { GlobalSearchBar } from '@components/search/GlobalSearchBar';
import { ROUTES } from '@constants/routes.constants';

export function Navbar() {
  const { isAuthenticated, isLoading, user, logout } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';

  async function handleLogout(): Promise<void> {
    await logout();
    navigate(ROUTES.HOME);
  }

  return (
    <header className="glass-panel sticky top-0 z-10 flex items-center justify-between px-6 py-3">
      <Link to={ROUTES.HOME} className="font-display text-lg font-semibold text-gold-400">
        SAWAAR
      </Link>

      {!isLoading && <GlobalSearchBar />}

      {!isLoading && (
        <nav className="flex items-center gap-4">
          {isAuthenticated && user ? (
            <>
              {isAdmin ? (
                <Link to={ROUTES.ADMIN_DASHBOARD} className="text-sm text-ivory-200 hover:text-gold-400">
                  Admin Panel
                </Link>
              ) : (
                <>
                  <Link to={ROUTES.FEED} className="text-sm text-ivory-200 hover:text-gold-400">
                    Feed
                  </Link>
                  <Link to={ROUTES.DISCOVER} className="text-sm text-ivory-200 hover:text-gold-400">
                    Discover
                  </Link>
                  <Link to={ROUTES.MESSAGES} className="text-sm text-ivory-200 hover:text-gold-400">
                    Messages
                  </Link>
                  {user.role === 'recruiter' ? (
                    <>
                      <Link to={ROUTES.JOBS_MY} className="text-sm text-ivory-200 hover:text-gold-400">
                        My Jobs
                      </Link>
                      <Link to={ROUTES.RECRUITER_DASHBOARD} className="text-sm text-ivory-200 hover:text-gold-400">
                        Dashboard
                      </Link>
                      <Link to={ROUTES.ANALYTICS} className="text-sm text-ivory-200 hover:text-gold-400">
                        Analytics
                      </Link>
                    </>
                  ) : (
                    <>
                      <Link to={ROUTES.PORTFOLIO_MY} className="text-sm text-ivory-200 hover:text-gold-400">
                        Portfolio
                      </Link>
                      <Link to={ROUTES.JOB_BOARD} className="text-sm text-ivory-200 hover:text-gold-400">
                        Jobs
                      </Link>
                      <Link to={ROUTES.MY_APPLICATIONS} className="text-sm text-ivory-200 hover:text-gold-400">
                        My Applications
                      </Link>
                      <Link to={ROUTES.SAVED_JOBS} className="text-sm text-ivory-200 hover:text-gold-400">
                        Saved
                      </Link>
                      <Link to={ROUTES.TRENDS} className="text-sm text-ivory-200 hover:text-gold-400">
                        Trends
                      </Link>
                      <Link to={ROUTES.MENTOR} className="text-sm text-ivory-200 hover:text-gold-400">
                        Mentor
                      </Link>
                      <Link to={ROUTES.ANALYTICS} className="text-sm text-ivory-200 hover:text-gold-400">
                        Analytics
                      </Link>
                      <Link to={ROUTES.COLLABORATIONS_BROWSE} className="text-sm text-ivory-200 hover:text-gold-400">
                        Collaborate
                      </Link>
                    </>
                  )}
                </>
              )}
              <NotificationBell />
              <Link to={ROUTES.PROFILE_ME} className="text-sm text-ivory-200 hover:text-gold-400">
                {user.name}
              </Link>
              <Button variant="ghost" onClick={handleLogout}>
                Log out
              </Button>
            </>
          ) : (
            <>
              <Link to={ROUTES.LOGIN} className="text-sm text-ivory-200 hover:text-gold-400">
                Sign in
              </Link>
              <Link to={ROUTES.REGISTER}>
                <Button>Join</Button>
              </Link>
            </>
          )}
        </nav>
      )}
    </header>
  );
}
