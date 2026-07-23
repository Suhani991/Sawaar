import { NavLink, Outlet, Link } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import { ROUTES } from '@constants/routes.constants';
import { cn } from '@utils/cn';

const NAV_ITEMS = [
  { to: ROUTES.ADMIN_DASHBOARD, label: 'Dashboard' },
  { to: ROUTES.ADMIN_USERS, label: 'Users' },
  { to: ROUTES.ADMIN_MODERATION, label: 'Moderation' },
  { to: ROUTES.ADMIN_JOBS, label: 'Jobs' },
  { to: ROUTES.ADMIN_REPORTS, label: 'Reports' },
  { to: ROUTES.ADMIN_AI_MONITORING, label: 'AI Monitoring' },
  { to: ROUTES.ADMIN_AUDIT_LOGS, label: 'Audit Logs' },
];

/** Platform Settings is destructive/system-level — sidebar-visible only to SUPER_ADMIN, same gate as the API itself. */
const SUPER_ADMIN_NAV_ITEM = { to: ROUTES.ADMIN_SETTINGS, label: 'Settings' };

export function AdminLayout() {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'super_admin';

  return (
    <div className="flex min-h-screen">
      <aside className="glass-panel flex w-56 shrink-0 flex-col gap-1 border-r border-gold-400/10 p-4">
        <Link to={ROUTES.HOME} className="mb-4 font-display text-lg font-semibold text-gold-400">
          SAWAAR Admin
        </Link>
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === ROUTES.ADMIN_DASHBOARD}
            className={({ isActive }) =>
              cn(
                'rounded-lg px-3 py-2 text-sm font-medium transition',
                isActive ? 'bg-gold-500 text-obsidian-950' : 'text-ivory-200 hover:bg-obsidian-700',
              )
            }
          >
            {item.label}
          </NavLink>
        ))}
        {isSuperAdmin && (
          <NavLink
            to={SUPER_ADMIN_NAV_ITEM.to}
            className={({ isActive }) =>
              cn(
                'rounded-lg px-3 py-2 text-sm font-medium transition',
                isActive ? 'bg-gold-500 text-obsidian-950' : 'text-ivory-200 hover:bg-obsidian-700',
              )
            }
          >
            {SUPER_ADMIN_NAV_ITEM.label}
          </NavLink>
        )}
        <div className="mt-auto pt-4 text-xs text-ivory-600">
          Signed in as <span className="text-ivory-300">{user?.name}</span>
          <br />
          <span className="capitalize">{user?.role?.replace('_', ' ')}</span>
        </div>
      </aside>
      <main className="flex-1 overflow-x-hidden px-6 py-8 sm:px-8">
        <Outlet />
      </main>
    </div>
  );
}
