import { History } from 'lucide-react';
import { NotificationCategoryIcon } from '@components/notifications/NotificationCategoryIcon';
import { PriorityDot } from '@components/notifications/PriorityDot';
import { Avatar, EmptyState, Skeleton } from '@design-system/components';
import type { NotificationGroup } from '@/types/notification.types';

interface ActivityTimelineProps {
  notifications: NotificationGroup[];
  isLoading: boolean;
  onOpen: (notification: NotificationGroup) => void;
}

function dayLabel(iso: string): string {
  const date = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/** A read-only, chronological "activity journal" view of the same notification data the Inbox tab shows. */
export function ActivityTimeline({ notifications, isLoading, onOpen }: ActivityTimelineProps) {
  if (isLoading && notifications.length === 0) {
    return (
      <div className="flex flex-col gap-6 py-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex gap-4">
            <Skeleton className="h-7 w-7 shrink-0 rounded-full" />
            <div className="flex flex-1 flex-col gap-2 pt-1">
              <Skeleton className="h-3 w-1/3" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (notifications.length === 0) {
    return (
      <EmptyState
        icon={History}
        title="No activity yet"
        description="Your engagement across SAWAAR will appear here as it happens."
        className="py-14"
      />
    );
  }

  const groups: Array<{ label: string; items: NotificationGroup[] }> = [];
  for (const notification of notifications) {
    const label = dayLabel(notification.lastEventAt);
    const last = groups[groups.length - 1];
    if (last && last.label === label) {
      last.items.push(notification);
    } else {
      groups.push({ label, items: [notification] });
    }
  }

  return (
    <div className="flex flex-col gap-8 py-2">
      {groups.map((group) => (
        <div key={group.label}>
          <p className="text-eyebrow mb-4 text-stone">{group.label}</p>
          <ol className="flex flex-col gap-6 border-l border-beige pl-6">
            {group.items.map((notification) => {
              const actor = notification.sampleActors[0];
              return (
                <li key={notification.id} className="relative">
                  <span className="absolute -left-[1.9375rem] top-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-ivory ring-2 ring-beige">
                    <NotificationCategoryIcon
                      category={notification.category}
                      className="flex h-full w-full items-center justify-center text-clay"
                    />
                  </span>
                  <button type="button" onClick={() => onOpen(notification)} className="block w-full text-left">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-charcoal">{notification.title}</span>
                      <PriorityDot priority={notification.priority} />
                      <span className="ml-auto shrink-0 text-[11px] text-stone">
                        {formatTime(notification.lastEventAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-stone">{notification.body}</p>
                    {actor && (
                      <div className="mt-2 flex items-center gap-2">
                        <Avatar src={actor.photoUrl} name={actor.displayName} size="sm" />
                        <span className="text-xs text-stone">{actor.displayName}</span>
                      </div>
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </div>
  );
}
