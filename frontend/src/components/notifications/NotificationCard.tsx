import { Link } from 'react-router-dom';
import { cn } from '@utils/cn';
import { NotificationCategoryIcon } from '@components/notifications/NotificationCategoryIcon';
import { PriorityDot } from '@components/notifications/PriorityDot';
import type { NotificationGroup } from '@/types/notification.types';

interface NotificationCardProps {
  notification: NotificationGroup;
  onMarkRead: (id: string) => void;
  onArchive: (id: string) => void;
  onDelete: (id: string) => void;
  compact?: boolean;
}

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const diffMinutes = Math.round(diffMs / 60_000);
  if (diffMinutes < 1) return 'just now';
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.round(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function NotificationCard({ notification, onMarkRead, onArchive, onDelete, compact }: NotificationCardProps) {
  const body = (
    <div
      className={cn(
        'group flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition',
        notification.isRead ? 'hover:bg-obsidian-800/60' : 'bg-gold-500/5 hover:bg-gold-500/10',
      )}
    >
      <div className="relative shrink-0">
        <NotificationCategoryIcon category={notification.category} />
        {!notification.isRead && (
          <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-gold-400 ring-2 ring-obsidian-900" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-sm font-medium text-ivory-100">{notification.title}</span>
          <PriorityDot priority={notification.priority} />
        </div>
        <p className="mt-0.5 line-clamp-2 text-xs text-ivory-400">{notification.body}</p>
        <div className="mt-1 flex items-center gap-2">
          <span className="text-[11px] text-ivory-600">{formatRelativeTime(notification.lastEventAt)}</span>
          {notification.count > 1 && (
            <span className="rounded-full bg-obsidian-700 px-1.5 py-0.5 text-[10px] font-medium text-ivory-400">
              ×{notification.count}
            </span>
          )}
        </div>
      </div>

      {!compact && (
        <div className="flex shrink-0 items-center gap-1 opacity-0 transition group-hover:opacity-100">
          {!notification.isRead && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onMarkRead(notification.id);
              }}
              className="rounded-md px-1.5 py-1 text-xs text-ivory-500 hover:text-gold-300"
              title="Mark as read"
            >
              ✓
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onArchive(notification.id);
            }}
            className="rounded-md px-1.5 py-1 text-xs text-ivory-500 hover:text-gold-300"
            title="Archive"
          >
            🗄
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onDelete(notification.id);
            }}
            className="rounded-md px-1.5 py-1 text-xs text-ivory-500 hover:text-red-400"
            title="Delete"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );

  function handleOpen(): void {
    if (!notification.isRead) {
      onMarkRead(notification.id);
    }
  }

  if (!notification.link) {
    return (
      <button type="button" onClick={handleOpen} className="block w-full">
        {body}
      </button>
    );
  }

  return (
    <Link to={notification.link} onClick={handleOpen} className="block w-full">
      {body}
    </Link>
  );
}
