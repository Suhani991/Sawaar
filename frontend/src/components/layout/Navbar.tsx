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
    <header className="sticky top-0 z-10 flex items-center justify-between border-b border-beige bg-ivory/85 px-6 py-3 backdrop-blur-sm">
      <Link to={ROUTES.HOME} className="font-display text-2xl font-semibold tracking-tight text-charcoal">
        SAWAAR
      </Link>

      {!isLoading && <GlobalSearchBar />}

      {!isLoading && (
        <nav className="flex items-center gap-4">
          {isAuthenticated && user ? (
            <>
              {isAdmin ? (
                <Link to={ROUTES.ADMIN_DASHBOARD} className="text-sm text-charcoal transition-colors duration-200 hover:text-clay">
                  Admin Panel
                </Link>
              ) : (
                <>
                  <Link to={ROUTES.FEED} className="text-sm text-charcoal transition-colors duration-200 hover:text-clay">
                    Feed
                  </Link>
                  <Link to={ROUTES.DISCOVER} className="text-sm text-charcoal transition-colors duration-200 hover:text-clay">
                    Discover
                  </Link>
                  <Link to={ROUTES.MESSAGES} className="text-sm text-charcoal transition-colors duration-200 hover:text-clay">
                    Messages
                  </Link>
                  {user.role === 'recruiter' ? (
                    <>
                      <Link to={ROUTES.JOBS_MY} className="text-sm text-charcoal transition-colors duration-200 hover:text-clay">
                        My Jobs
                      </Link>
                      <Link to={ROUTES.RECRUITER_DASHBOARD} className="text-sm text-charcoal transition-colors duration-200 hover:text-clay">
                        Dashboard
                      </Link>
                      <Link to={ROUTES.ANALYTICS} className="text-sm text-charcoal transition-colors duration-200 hover:text-clay">
                        Analytics
                      </Link>
                    </>
                  ) : (
                    <>
                      <Link to={ROUTES.PORTFOLIO_MY} className="text-sm text-charcoal transition-colors duration-200 hover:text-clay">
                        Portfolio
                      </Link>
                      <Link to={ROUTES.JOB_BOARD} className="text-sm text-charcoal transition-colors duration-200 hover:text-clay">
                        Jobs
                      </Link>
                      <Link to={ROUTES.MY_APPLICATIONS} className="text-sm text-charcoal transition-colors duration-200 hover:text-clay">
                        My Applications
                      </Link>
                      <Link to={ROUTES.SAVED_JOBS} className="text-sm text-charcoal transition-colors duration-200 hover:text-clay">
                        Saved
                      </Link>
                      <Link to={ROUTES.TRENDS} className="text-sm text-charcoal transition-colors duration-200 hover:text-clay">
                        Trends
                      </Link>
                      <Link to={ROUTES.MENTOR} className="text-sm text-charcoal transition-colors duration-200 hover:text-clay">
                        Mentor
                      </Link>
                      <Link to={ROUTES.ANALYTICS} className="text-sm text-charcoal transition-colors duration-200 hover:text-clay">
                        Analytics
                      </Link>
                      <Link to={ROUTES.COLLABORATIONS_BROWSE} className="text-sm text-charcoal transition-colors duration-200 hover:text-clay">
                        Collaborate
                      </Link>
                    </>
                  )}
                </>
              )}
              <NotificationBell />
              <Link to={ROUTES.PROFILE_ME} className="text-sm text-charcoal transition-colors duration-200 hover:text-clay">
                {user.name}
              </Link>
              <Button variant="ghost" onClick={handleLogout}>
                Log out
              </Button>
            </>
          ) : (
            <>
              <Link to={ROUTES.LOGIN} className="text-sm text-charcoal transition-colors duration-200 hover:text-clay">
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
