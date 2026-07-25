import { useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, Search as SearchIcon, User as UserIcon } from 'lucide-react';
import { useAuth } from '@hooks/useAuth';
import { Avatar, Button, Icon } from '@design-system/components';
import { useDisclosure, useOutsideClick } from '@design-system/hooks';
import { NotificationBell } from '@components/notifications/NotificationBell';
import { GlobalSearchBar } from '@components/search/GlobalSearchBar';
import { ROUTES } from '@constants/routes.constants';
import { cn } from '@utils/cn';

interface NavbarProps {
  /** Opens the mobile nav drawer (see `MainLayout`) — omitted for logged-out screens, which have no sidebar. */
  onOpenMenu?: () => void;
}

export function Navbar({ onOpenMenu }: NavbarProps) {
  const { isAuthenticated, isLoading, user, logout } = useAuth();
  const navigate = useNavigate();
  const profileMenu = useDisclosure();
  const profileRef = useRef<HTMLDivElement>(null);
  useOutsideClick(profileRef, profileMenu.close, profileMenu.isOpen);

  async function handleLogout(): Promise<void> {
    profileMenu.close();
    await logout();
    navigate(ROUTES.HOME);
  }

  return (
    <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-beige bg-ivory/85 px-4 py-3 backdrop-blur-sm sm:px-6">
      <div className="flex items-center gap-3">
        {isAuthenticated && (
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open navigation menu"
            className="flex h-9 w-9 items-center justify-center rounded-full text-charcoal transition-colors duration-150 hover:bg-linen hover:text-clay lg:hidden"
          >
            <Icon icon={Menu} size="md" />
          </button>
        )}
        <Link
          to={ROUTES.HOME}
          className={cn(
            'font-display text-xl font-semibold tracking-tight text-charcoal',
            isAuthenticated && 'lg:hidden',
          )}
        >
          SAWAAR
        </Link>
      </div>

      {!isLoading && isAuthenticated && (
        <>
          <div className="hidden flex-1 justify-center sm:flex">
            <GlobalSearchBar />
          </div>
          <Link
            to={ROUTES.SEARCH}
            aria-label="Search"
            className="flex h-9 w-9 items-center justify-center rounded-full text-charcoal transition-colors duration-150 hover:bg-linen hover:text-clay sm:hidden"
          >
            <Icon icon={SearchIcon} size="md" />
          </Link>
        </>
      )}

      {!isLoading && (
        <div className="flex shrink-0 items-center gap-2">
          {isAuthenticated && user ? (
            <>
              <NotificationBell />
              <div ref={profileRef} className="relative">
                <button
                  type="button"
                  onClick={profileMenu.toggle}
                  aria-haspopup="menu"
                  aria-expanded={profileMenu.isOpen}
                  className="flex items-center gap-1.5 rounded-full py-1 pl-1 pr-2 transition-colors duration-150 hover:bg-linen"
                >
                  <Avatar name={user.name} size="sm" />
                  <Icon
                    icon={ChevronDown}
                    size="xs"
                    className={cn('text-stone transition-transform duration-150', profileMenu.isOpen && 'rotate-180')}
                  />
                </button>

                {profileMenu.isOpen && (
                  <div
                    role="menu"
                    className="animate-scale-in surface absolute right-0 top-11 z-20 w-48 rounded-2xl p-2 shadow-floating"
                  >
                    <div className="px-3 py-2">
                      <p className="truncate text-sm font-medium text-charcoal">{user.name}</p>
                      <p className="truncate text-xs capitalize text-stone">{user.role.replace('_', ' ')}</p>
                    </div>
                    <hr className="hairline my-1" />
                    <Link
                      to={ROUTES.PROFILE_ME}
                      role="menuitem"
                      onClick={profileMenu.close}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-charcoal transition-colors duration-150 hover:bg-sand"
                    >
                      <Icon icon={UserIcon} size="sm" />
                      View Profile
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => void handleLogout()}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-terracotta transition-colors duration-150 hover:bg-terracotta/5"
                    >
                      <Icon icon={LogOut} size="sm" />
                      Log out
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link
                to={ROUTES.LOGIN}
                className="text-sm text-charcoal transition-colors duration-200 hover:text-clay"
              >
                Sign in
              </Link>
              <Link to={ROUTES.REGISTER}>
                <Button>Join</Button>
              </Link>
            </>
          )}
        </div>
      )}
    </header>
  );
}
