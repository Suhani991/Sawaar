import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useNotifications } from '@hooks/useNotifications';
import { NotificationCard } from '@components/notifications/NotificationCard';
import { Spinner } from '@components/ui/Spinner';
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
        className="relative flex h-9 w-9 items-center justify-center rounded-full text-ivory-200 hover:bg-obsidian-800 hover:text-gold-400"
        aria-label="Notifications"
      >
        🔔
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-gold-500 px-1 text-[10px] font-semibold text-obsidian-950">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="glass-panel absolute right-0 top-11 z-20 w-80 max-h-[28rem] overflow-y-auto rounded-2xl p-2 shadow-xl">
          <div className="flex items-center justify-between px-2 py-1.5">
            <span className="font-display text-sm text-ivory-100">Notifications</span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void markAllRead()}
                className="text-xs text-gold-400 hover:text-gold-300"
              >
                Mark all read
              </button>
            )}
          </div>

          {isLoading && notifications.length === 0 ? (
            <div className="py-6">
              <Spinner label="Loading…" />
            </div>
          ) : notifications.length === 0 ? (
            <p className="px-2 py-6 text-center text-xs text-ivory-500">You're all caught up.</p>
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
            className="mt-1 block rounded-lg px-2 py-2 text-center text-xs text-gold-400 hover:bg-obsidian-800 hover:text-gold-300"
          >
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
