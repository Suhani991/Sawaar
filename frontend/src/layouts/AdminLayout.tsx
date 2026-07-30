import { NavLink, Outlet, Link } from 'react-router-dom';
import {
  Briefcase,
  Cpu,
  FlagTriangleRight,
  LayoutDashboard,
  Settings,
  Shield,
  ScrollText,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '@hooks/useAuth';
import { Avatar, Icon, Logo, SkipLink } from '@design-system/components';
import { ROUTES } from '@constants/routes.constants';
import { cn } from '@utils/cn';

const NAV_ITEMS: Array<{ to: string; label: string; icon: LucideIcon }> = [
  { to: ROUTES.ADMIN_DASHBOARD, label: 'Dashboard', icon: LayoutDashboard },
  { to: ROUTES.ADMIN_USERS, label: 'Users', icon: Users },
  { to: ROUTES.ADMIN_MODERATION, label: 'Moderation', icon: Shield },
  { to: ROUTES.ADMIN_JOBS, label: 'Jobs', icon: Briefcase },
  { to: ROUTES.ADMIN_REPORTS, label: 'Reports', icon: FlagTriangleRight },
  { to: ROUTES.ADMIN_AI_MONITORING, label: 'AI Monitoring', icon: Cpu },
  { to: ROUTES.ADMIN_AUDIT_LOGS, label: 'Audit Logs', icon: ScrollText },
];

/** Platform Settings is destructive/system-level — sidebar-visible only to SUPER_ADMIN, same gate as the API itself. */
const SUPER_ADMIN_NAV_ITEM = { to: ROUTES.ADMIN_SETTINGS, label: 'Settings', icon: Settings };

export function AdminLayout() {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'super_admin';

  return (
    <div className="flex min-h-screen bg-ivory">
      <SkipLink />
      <aside className="flex w-60 shrink-0 flex-col gap-1 border-r border-beige bg-sand p-4">
        <Link
          to={ROUTES.HOME}
          aria-label="SAWAAR home"
          className="mb-6 flex items-center gap-2 text-charcoal"
        >
          <Logo variant="horizontal" size={32} />
          <span className="font-display text-lg font-semibold text-clay">Admin</span>
        </Link>
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === ROUTES.ADMIN_DASHBOARD}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150',
                isActive ? 'bg-charcoal text-ivory' : 'text-charcoal hover:bg-ivory',
              )
            }
          >
            <Icon icon={item.icon} size="sm" />
            {item.label}
          </NavLink>
        ))}
        {isSuperAdmin && (
          <NavLink
            to={SUPER_ADMIN_NAV_ITEM.to}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150',
                isActive ? 'bg-charcoal text-ivory' : 'text-charcoal hover:bg-ivory',
              )
            }
          >
            <Icon icon={SUPER_ADMIN_NAV_ITEM.icon} size="sm" />
            {SUPER_ADMIN_NAV_ITEM.label}
          </NavLink>
        )}
        <div className="mt-auto flex items-center gap-2.5 border-t border-beige pt-4">
          <Avatar name={user?.name ?? ''} size="sm" />
          <div className="min-w-0 text-xs">
            <p className="truncate text-charcoal">{user?.name}</p>
            <p className="capitalize text-stone">{user?.role?.replace('_', ' ')}</p>
          </div>
        </div>
      </aside>
      <main id="main-content" className="flex-1 animate-fade-in overflow-x-hidden px-6 py-8 sm:px-8">
        <Outlet />
      </main>
    </div>
  );
}
