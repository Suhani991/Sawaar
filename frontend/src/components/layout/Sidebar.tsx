import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Bookmark,
  Briefcase,
  Compass,
  FileText,
  Home,
  Image,
  LayoutDashboard,
  MessageSquare,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useAuth } from '@hooks/useAuth';
import { Logo, Sidebar as DesignSystemSidebar } from '@design-system/components';
import type { SidebarItem } from '@design-system/components';
import { ROUTES } from '@constants/routes.constants';
import { cn } from '@utils/cn';

function buildItems(role: string | undefined, isAdmin: boolean, pathname: string): SidebarItem[] {
  const isActive = (path: string): boolean => pathname === path || pathname.startsWith(`${path}/`);

  if (isAdmin) {
    return [
      {
        label: 'Admin Panel',
        href: ROUTES.ADMIN_DASHBOARD,
        icon: LayoutDashboard,
        active: isActive(ROUTES.ADMIN_DASHBOARD),
      },
    ];
  }

  const common: SidebarItem[] = [
    { label: 'Feed', href: ROUTES.FEED, icon: Home, active: isActive(ROUTES.FEED) },
    { label: 'Discover', href: ROUTES.DISCOVER, icon: Compass, active: isActive(ROUTES.DISCOVER) },
    {
      label: 'Messages',
      href: ROUTES.MESSAGES,
      icon: MessageSquare,
      active: isActive(ROUTES.MESSAGES),
    },
    {
      label: 'Notifications',
      href: ROUTES.NOTIFICATIONS,
      icon: Bell,
      active: isActive(ROUTES.NOTIFICATIONS),
    },
  ];

  const recruiterItems: SidebarItem[] = [
    { label: 'My Jobs', href: ROUTES.JOBS_MY, icon: Briefcase, active: isActive(ROUTES.JOBS_MY) },
    {
      label: 'Dashboard',
      href: ROUTES.RECRUITER_DASHBOARD,
      icon: LayoutDashboard,
      active: isActive(ROUTES.RECRUITER_DASHBOARD),
    },
    {
      label: 'Analytics',
      href: ROUTES.ANALYTICS,
      icon: BarChart3,
      active: isActive(ROUTES.ANALYTICS),
    },
  ];

  const designerItems: SidebarItem[] = [
    {
      label: 'Portfolio',
      href: ROUTES.PORTFOLIO_MY,
      icon: Image,
      active: isActive(ROUTES.PORTFOLIO_MY),
    },
    { label: 'Jobs', href: ROUTES.JOB_BOARD, icon: Briefcase, active: isActive(ROUTES.JOB_BOARD) },
    {
      label: 'My Applications',
      href: ROUTES.MY_APPLICATIONS,
      icon: FileText,
      active: isActive(ROUTES.MY_APPLICATIONS),
    },
    {
      label: 'Saved',
      href: ROUTES.SAVED_JOBS,
      icon: Bookmark,
      active: isActive(ROUTES.SAVED_JOBS),
    },
    { label: 'Trends', href: ROUTES.TRENDS, icon: TrendingUp, active: isActive(ROUTES.TRENDS) },
    { label: 'Mentor', href: ROUTES.MENTOR, icon: Sparkles, active: isActive(ROUTES.MENTOR) },
    {
      label: 'Analytics',
      href: ROUTES.ANALYTICS,
      icon: BarChart3,
      active: isActive(ROUTES.ANALYTICS),
    },
    {
      label: 'Collaborate',
      href: ROUTES.COLLABORATIONS_BROWSE,
      icon: Users,
      active: isActive(ROUTES.COLLABORATIONS_BROWSE),
    },
  ];

  return [...common, ...(role === 'recruiter' ? recruiterItems : designerItems)];
}

interface AppSidebarProps {
  /** 'desktop' (default) hides below `lg` for the fixed rail; 'drawer' always renders full-width for the mobile slide-in panel. */
  variant?: 'desktop' | 'drawer';
  onNavigate?: () => void;
}

/**
 * The app-specific sidebar — wraps the generic `@design-system` `Sidebar`
 * with real routes, icons and role-based filtering, the same relationship
 * `components/layout/Navbar.tsx` already has with its generic counterpart.
 * Reused unchanged inside the mobile `Drawer` (see `MainLayout`) so the nav
 * list is never defined twice.
 */
export function AppSidebar({ variant = 'desktop', onNavigate }: AppSidebarProps) {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  if (!user) return null;

  const isAdmin = user.role === 'admin' || user.role === 'super_admin';
  const items = buildItems(user.role, isAdmin, pathname);

  async function handleLogout(): Promise<void> {
    onNavigate?.();
    await logout();
    navigate(ROUTES.HOME);
  }

  return (
    <div
      onClick={onNavigate}
      className={cn(
        'flex-col border-beige bg-ivory',
        // The rail is its own full-viewport column pinned to the top of the
        // scrollport, so the page scrolls past a stationary sidebar without a
        // second scroll container wrapping the main content.
        variant === 'desktop'
          ? 'sticky top-0 hidden h-screen w-60 shrink-0 border-r lg:flex'
          : 'flex w-full',
      )}
    >
      <Link
        to={ROUTES.HOME}
        aria-label="SAWAAR home"
        className="shrink-0 px-4 pb-2 pt-6 text-charcoal"
      >
        <Logo variant="horizontal" size={36} />
      </Link>

      <DesignSystemSidebar
        className="min-h-0 flex-1"
        items={items}
        footer={
          <div className="border-t border-beige pt-4 text-xs text-stone">
            <p className="text-charcoal">{user.name}</p>
            <p className="capitalize">{user.role.replace('_', ' ')}</p>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="mt-2 font-medium text-clay transition-colors duration-150 hover:underline"
            >
              Log out
            </button>
          </div>
        }
      />
    </div>
  );
}
