import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useNotifications } from '@hooks/useNotifications';
import { NotificationCard } from '@components/notifications/NotificationCard';
import { Icon, Skeleton } from '@design-system/components';
import { ROUTES } from '@constants/routes.constants';

/** Navbar bell — unread badge + a dropdown preview of recent notifications. */
export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { notifications, unreadCount, isLoading, markRead, markAllRead, archive, remove } = useNotifications();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent): void {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="relative flex h-9 w-9 items-center justify-center rounded-full text-charcoal transition-colors duration-150 hover:bg-linen hover:text-clay"
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
      >
        <Icon icon={Bell} size="md" />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-charcoal px-1 text-[10px] font-semibold text-ivory">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="surface animate-scale-in absolute right-0 top-11 z-20 max-h-[28rem] w-80 overflow-y-auto rounded-2xl p-2 shadow-xl">
          <div className="flex items-center justify-between px-2 py-1.5">
            <span className="font-display text-sm text-charcoal">Notifications</span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void markAllRead()}
                className="text-xs text-clay transition-colors duration-150 hover:text-charcoal"
              >
                Mark all read
              </button>
            )}
          </div>

          {isLoading && notifications.length === 0 ? (
            <div className="flex flex-col gap-2 px-1 py-1">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center gap-3 px-2 py-2">
                  <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
                  <div className="flex flex-1 flex-col gap-1.5">
                    <Skeleton className="h-2.5 w-1/2" />
                    <Skeleton className="h-2.5 w-3/4" />
                  </div>
                </div>
              ))}
            </div>
          ) : notifications.length === 0 ? (
            <p className="px-2 py-6 text-center text-xs text-stone">You're all caught up.</p>
          ) : (
            <div className="space-y-0.5">
              {notifications.slice(0, 8).map((notification) => (
                <NotificationCard
                  key={notification.id}
                  notification={notification}
                  onMarkRead={(id) => void markRead(id)}
                  onArchive={(id) => void archive(id)}
                  onDelete={(id) => void remove(id)}
                  compact
                />
              ))}
            </div>
          )}

          <Link
            to={ROUTES.NOTIFICATIONS}
            onClick={() => setOpen(false)}
            className="mt-1 block rounded-lg px-2 py-2 text-center text-xs text-clay hover:bg-linen hover:text-clay"
          >
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
