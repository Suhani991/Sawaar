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
import { Avatar, BotanicalSpray, Icon, Logo, PageEnd, SkipLink } from '@design-system/components';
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
  const { user, photoUrl } = useAuth();
  const isSuperAdmin = user?.role === 'super_admin';

  return (
    <div className="flex min-h-screen bg-ivory">
      <SkipLink />
      <BotanicalSpray
        size={380}
        className="pointer-events-none fixed -right-20 -top-24 -z-10 rotate-[18deg] text-clay/[0.07]"
      />
      {/* Sticky full-height rail — the document stays the only scroller, so
          the main column scrolls past a stationary sidebar with no nesting. */}
      <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-beige bg-sand p-4">
        <Link
          to={ROUTES.HOME}
          aria-label="SAWAAR home"
          className="mb-6 flex shrink-0 items-center gap-2 text-charcoal"
        >
          <Logo variant="horizontal" size={32} />
          <span className="font-display text-lg font-semibold text-clay">Admin</span>
        </Link>
        {/* Only the nav list scrolls, so the logo and account block stay put.
            `min-h-0` defeats the flex item's default `min-height: auto`. */}
        <div className="-mx-2 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-2">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === ROUTES.ADMIN_DASHBOARD}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2.5 rounded-lg border px-3 py-2 text-sm font-medium transition-all duration-200',
                  isActive
                    ? 'border-rose-300/70 bg-rose-200/45 text-clay shadow-whisper'
                    : 'border-transparent text-charcoal hover:bg-ivory',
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
                  'flex items-center gap-2.5 rounded-lg border px-3 py-2 text-sm font-medium transition-all duration-200',
                  isActive
                    ? 'border-rose-300/70 bg-rose-200/45 text-clay shadow-whisper'
                    : 'border-transparent text-charcoal hover:bg-ivory',
                )
              }
            >
              <Icon icon={SUPER_ADMIN_NAV_ITEM.icon} size="sm" />
              {SUPER_ADMIN_NAV_ITEM.label}
            </NavLink>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2.5 border-t border-beige pt-4">
          <Avatar src={photoUrl} name={user?.name ?? ''} size="sm" />
          <div className="min-w-0 text-xs">
            <p className="truncate text-charcoal">{user?.name}</p>
            <p className="capitalize text-stone">{user?.role?.replace('_', ' ')}</p>
          </div>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <main
          id="main-content"
          className="flex-1 animate-fade-in overflow-x-hidden px-6 py-8 sm:px-8"
        >
          <Outlet />
        </main>
        <PageEnd />
      </div>
    </div>
  );
}
