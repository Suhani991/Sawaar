import { useCallback, useEffect, useState } from 'react';
import { notificationApi } from '@/api/notification.api';
import { useSocket } from '@hooks/useSocket';
import { SERVER_EVENTS } from '@services/socket/events';
import { getApiErrorMessage } from '@utils/apiError';
import type { NotificationCategory, NotificationGroup, UnreadCountPayload } from '@/types/notification.types';

interface UseNotificationsOptions {
  category?: NotificationCategory;
  unreadOnly?: boolean;
  archived?: boolean;
}

interface UseNotificationsResult {
  notifications: NotificationGroup[];
  unreadCount: number;
  isLoading: boolean;
  error: string | null;
  hasMore: boolean;
  loadOlder: () => void;
  reload: () => void;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  archive: (id: string) => Promise<void>;
  unarchive: (id: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

/**
 * The Notification Center's data engine — mirrors useConversations/useMessages:
 * REST for the initial page + pagination, socket for live updates while the
 * tab is open. `unreadCount` is tracked independently of the list so the
 * navbar badge stays correct even when the dropdown/page isn't mounted.
 */
export function useNotifications(options: UseNotificationsOptions = {}): UseNotificationsResult {
  const { socket } = useSocket();
  const [notifications, setNotifications] = useState<NotificationGroup[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { category, unreadOnly, archived } = options;

  const reload = useCallback(() => {
    setIsLoading(true);
    setError(null);
    notificationApi
      .listNotifications({ category, unreadOnly, archived })
      .then((result) => {
        setNotifications(result.items);
        setCursor(result.nextCursor);
        setHasMore(result.hasMore);
      })
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load notifications.')))
      .finally(() => setIsLoading(false));
  }, [category, unreadOnly, archived]);

  useEffect(() => {
    reload();
  }, [reload]);

  useEffect(() => {
    notificationApi
      .getUnreadCount()
      .then(setUnreadCount)
      .catch(() => undefined);
  }, []);

  const loadOlder = useCallback(() => {
    if (!cursor || isLoading) {
      return;
    }
    setIsLoading(true);
    notificationApi
      .listNotifications({ category, unreadOnly, archived, cursor })
      .then((result) => {
        setNotifications((prev) => [...prev, ...result.items]);
        setCursor(result.nextCursor);
        setHasMore(result.hasMore);
      })
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load older notifications.')))
      .finally(() => setIsLoading(false));
  }, [cursor, isLoading, category, unreadOnly, archived]);

  // Live updates while this hook is mounted anywhere in the app (navbar badge, dropdown, or full page).
  useEffect(() => {
    if (!socket) {
      return;
    }
    const onCreated = (group: NotificationGroup): void => {
      setNotifications((prev) => {
        const without = prev.filter((n) => n.id !== group.id);
        return [group, ...without];
      });
    };
    const onUnreadCount = (payload: UnreadCountPayload): void => setUnreadCount(payload.unreadCount);

    socket.on(SERVER_EVENTS.NOTIFICATION_CREATED, onCreated);
    socket.on(SERVER_EVENTS.UNREAD_COUNT_UPDATED, onUnreadCount);
    return () => {
      socket.off(SERVER_EVENTS.NOTIFICATION_CREATED, onCreated);
      socket.off(SERVER_EVENTS.UNREAD_COUNT_UPDATED, onUnreadCount);
    };
  }, [socket]);

  const markRead = useCallback(async (id: string) => {
    try {
      const updated = await notificationApi.markRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? updated : n)));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not mark as read.'));
    }
  }, []);

  const markAllRead = useCallback(async () => {
    try {
      await notificationApi.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not mark all as read.'));
    }
  }, []);

  const archive = useCallback(async (id: string) => {
    try {
      await notificationApi.archiveNotification(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not archive notification.'));
    }
  }, []);

  const unarchive = useCallback(async (id: string) => {
    try {
      await notificationApi.unarchiveNotification(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not unarchive notification.'));
    }
  }, []);

  const remove = useCallback(async (id: string) => {
    try {
      await notificationApi.deleteNotification(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not delete notification.'));
    }
  }, []);

  return {
    notifications,
    unreadCount,
    isLoading,
    error,
    hasMore,
    loadOlder,
    reload,
    markRead,
    markAllRead,
    archive,
    unarchive,
    remove,
  };
}
