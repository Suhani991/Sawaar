import { Link } from 'react-router-dom';
import { Archive, Check, X } from 'lucide-react';
import { cn } from '@utils/cn';
import { NotificationCategoryIcon } from '@components/notifications/NotificationCategoryIcon';
import { PriorityDot } from '@components/notifications/PriorityDot';
import { Avatar, Badge, Checkbox, Icon } from '@design-system/components';
import type { NotificationGroup } from '@/types/notification.types';

interface NotificationCardProps {
  notification: NotificationGroup;
  onMarkRead: (id: string) => void;
  onArchive: (id: string) => void;
  onDelete: (id: string) => void;
  compact?: boolean;
  selectable?: boolean;
  selected?: boolean;
  onToggleSelect?: (id: string) => void;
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

export function NotificationCard({
  notification,
  onMarkRead,
  onArchive,
  onDelete,
  compact,
  selectable,
  selected,
  onToggleSelect,
}: NotificationCardProps) {
  const actors = notification.sampleActors.slice(0, 3);

  const content = (
    <div
      className={cn(
        'group flex w-full items-start gap-3 rounded-xl px-3 text-left transition-colors duration-150',
        compact ? 'py-2' : 'py-3.5',
        notification.isRead ? 'hover:bg-linen/60' : 'bg-rose-400/5 hover:bg-rose-400/10',
      )}
    >
      {selectable ? (
        <span className="pt-1.5">
          <Checkbox
            checked={!!selected}
            onChange={() => onToggleSelect?.(notification.id)}
            aria-label={`Select notification: ${notification.title}`}
          />
        </span>
      ) : (
        <div className="relative shrink-0">
          <NotificationCategoryIcon category={notification.category} />
          {!notification.isRead && (
            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-rose-400 ring-2 ring-ivory" />
          )}
        </div>
      )}

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className={cn('truncate text-sm text-charcoal', !notification.isRead && 'font-medium')}>
            {notification.title}
          </span>
          <PriorityDot priority={notification.priority} />
        </div>
        <p className={cn('mt-0.5 text-xs text-stone', compact ? 'line-clamp-1' : 'line-clamp-2')}>
          {notification.body}
        </p>
        <div className="mt-1.5 flex items-center gap-2">
          <span className="text-[11px] text-stone">{formatRelativeTime(notification.lastEventAt)}</span>
          {notification.count > 1 && <Badge className="px-1.5 py-0.5 text-[10px]">×{notification.count}</Badge>}
          {!compact && actors.length > 0 && (
            <span className="flex -space-x-1.5">
              {actors.map((actor) => (
                <Avatar key={actor.userId} src={actor.photoUrl} name={actor.displayName} size="sm" className="ring-2 ring-ivory" />
              ))}
            </span>
          )}
        </div>
      </div>

      {!compact && !selectable && (
        <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
          {!notification.isRead && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onMarkRead(notification.id);
              }}
              className="rounded-md p-1.5 text-stone transition-colors duration-150 hover:text-clay"
              title="Mark as read"
              aria-label="Mark as read"
            >
              <Icon icon={Check} size="xs" />
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onArchive(notification.id);
            }}
            className="rounded-md p-1.5 text-stone transition-colors duration-150 hover:text-clay"
            title="Archive"
            aria-label="Archive"
          >
            <Icon icon={Archive} size="xs" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onDelete(notification.id);
            }}
            className="rounded-md p-1.5 text-stone transition-colors duration-150 hover:text-terracotta"
            title="Delete"
            aria-label="Delete"
          >
            <Icon icon={X} size="xs" />
          </button>
        </div>
      )}
    </div>
  );

  function handleOpen(): void {
    if (selectable) {
      onToggleSelect?.(notification.id);
      return;
    }
    if (!notification.isRead) {
      onMarkRead(notification.id);
    }
  }

  if (selectable || !notification.link) {
    return (
      <button type="button" onClick={handleOpen} className="block w-full">
        {content}
      </button>
    );
  }

  return (
    <Link to={notification.link} onClick={handleOpen} className="block w-full">
      {content}
    </Link>
  );
}
