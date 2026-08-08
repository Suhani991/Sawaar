import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Bookmark,
  Briefcase,
  ChevronDown,
  FolderKanban,
  Image,
  LayoutDashboard,
  LogOut,
  Menu,
  Pencil,
  Search as SearchIcon,
  User as UserIcon,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '@hooks/useAuth';
import { Avatar, Button, Icon, Logo } from '@design-system/components';
import { useDisclosure, useOutsideClick } from '@design-system/hooks';
import { NotificationBell } from '@components/notifications/NotificationBell';
import { GlobalSearchBar } from '@components/search/GlobalSearchBar';
import { ROUTES } from '@constants/routes.constants';
import { cn } from '@utils/cn';

interface NavbarProps {
  /** Opens the mobile nav drawer (see `MainLayout`) — omitted for logged-out screens, which have no sidebar. */
  onOpenMenu?: () => void;
}

interface AccountMenuItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

// Two groups per role, only ever linking to routes that genuinely exist —
// no "Settings"/"Privacy & Security"/"Help & Support" entries, since this
// app has no page behind any of those yet and a dead link is worse than a
// shorter menu. "My Projects" reads as collaborative work for a designer
// (distinct from their solo portfolio) and as their job postings for a
// recruiter (there's no separate "projects" concept on that side).
const DESIGNER_MENU: AccountMenuItem[][] = [
  [
    { label: 'View Profile', href: ROUTES.PROFILE_ME, icon: UserIcon },
    { label: 'Edit Profile', href: ROUTES.PROFILE_EDIT, icon: Pencil },
    { label: 'My Portfolio', href: ROUTES.PORTFOLIO_MY, icon: Image },
    { label: 'My Projects', href: ROUTES.COLLABORATIONS_MY, icon: FolderKanban },
    { label: 'Saved Items', href: ROUTES.SAVED_JOBS, icon: Bookmark },
  ],
  [
    { label: 'Analytics', href: ROUTES.ANALYTICS, icon: BarChart3 },
    { label: 'Notification Preferences', href: ROUTES.NOTIFICATION_PREFERENCES, icon: Bell },
  ],
];

const RECRUITER_MENU: AccountMenuItem[][] = [
  [
    { label: 'View Profile', href: ROUTES.PROFILE_ME, icon: UserIcon },
    { label: 'Edit Profile', href: ROUTES.PROFILE_EDIT, icon: Pencil },
    { label: 'My Jobs', href: ROUTES.JOBS_MY, icon: Briefcase },
    { label: 'Dashboard', href: ROUTES.RECRUITER_DASHBOARD, icon: LayoutDashboard },
  ],
  [
    { label: 'Analytics', href: ROUTES.ANALYTICS, icon: BarChart3 },
    { label: 'Notification Preferences', href: ROUTES.NOTIFICATION_PREFERENCES, icon: Bell },
  ],
];

export function Navbar({ onOpenMenu }: NavbarProps) {
  const { isAuthenticated, isLoading, user, photoUrl, logout } = useAuth();
  const navigate = useNavigate();
  const profileMenu = useDisclosure();
  const profileRef = useRef<HTMLDivElement>(null);
  useOutsideClick(profileRef, profileMenu.close, profileMenu.isOpen);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    function handleScroll(): void {
      setIsScrolled(window.scrollY > 8);
    }
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  async function handleLogout(): Promise<void> {
    profileMenu.close();
    await logout();
    navigate(ROUTES.HOME);
  }

  function scrollToSection(event: React.MouseEvent, id: string): void {
    event.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <header
      className={cn(
        'sticky top-0 z-10 flex items-center justify-between gap-4 border-b bg-ivory/85 px-4 py-3 backdrop-blur-sm transition-shadow duration-300 sm:px-6',
        isScrolled ? 'border-beige shadow-whisper' : 'border-transparent',
      )}
    >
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
          aria-label="SAWAAR home"
          className={cn('text-charcoal', isAuthenticated && 'lg:hidden')}
        >
          <Logo variant="horizontal" size={32} />
        </Link>
      </div>

      {!isLoading && !isAuthenticated && (
        <nav className="hidden items-center gap-6 lg:flex" aria-label="Page sections">
          <a
            href="#platform"
            onClick={(e) => scrollToSection(e, 'platform')}
            className="text-sm text-charcoal transition-colors duration-150 hover:text-clay"
          >
            Platform
          </a>
          <a
            href="#faq"
            onClick={(e) => scrollToSection(e, 'faq')}
            className="text-sm text-charcoal transition-colors duration-150 hover:text-clay"
          >
            FAQ
          </a>
        </nav>
      )}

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
                  <Avatar src={photoUrl} name={user.name} size="sm" />
                  <Icon
                    icon={ChevronDown}
                    size="xs"
                    className={cn('text-stone transition-transform duration-150', profileMenu.isOpen && 'rotate-180')}
                  />
                </button>

                {profileMenu.isOpen && (
                  <div
                    role="menu"
                    className="animate-scale-in surface absolute right-0 top-11 z-20 w-64 rounded-2xl p-2 shadow-floating"
                  >
                    <div className="flex items-center gap-3 px-3 py-2.5">
                      <Avatar src={photoUrl} name={user.name} size="md" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-charcoal">{user.name}</p>
                        <p className="truncate text-xs capitalize text-stone">{user.role.replace('_', ' ')}</p>
                      </div>
                    </div>

                    {(user.role === 'recruiter' ? RECRUITER_MENU : DESIGNER_MENU).map((group, i) => (
                      <div key={i}>
                        <hr className="hairline my-1" />
                        {group.map((item) => (
                          <Link
                            key={item.href}
                            to={item.href}
                            role="menuitem"
                            onClick={profileMenu.close}
                            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-charcoal transition-colors duration-150 hover:bg-sand"
                          >
                            <Icon icon={item.icon} size="sm" className="text-stone" />
                            {item.label}
                          </Link>
                        ))}
                      </div>
                    ))}

                    <hr className="hairline my-1" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => void handleLogout()}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-terracotta transition-colors duration-150 hover:bg-terracotta/5"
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
