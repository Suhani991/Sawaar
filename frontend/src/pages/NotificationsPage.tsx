import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useNotifications } from '@hooks/useNotifications';
import { notificationApi } from '@/api/notification.api';
import { NotificationCard } from '@components/notifications/NotificationCard';
import { Spinner } from '@components/ui/Spinner';
import { Input } from '@components/ui/Input';
import { cn } from '@utils/cn';
import { ROUTES } from '@constants/routes.constants';
import type { NotificationCategory, NotificationGroup } from '@/types/notification.types';

const CATEGORIES: Array<{ value: NotificationCategory | 'all'; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'feed', label: 'Feed' },
  { value: 'messaging', label: 'Messages' },
  { value: 'jobs', label: 'Jobs' },
  { value: 'recruiter', label: 'Recruiter' },
  { value: 'talentmatch', label: 'TalentMatch' },
  { value: 'peers', label: 'Peers' },
  { value: 'portfolio', label: 'Portfolio' },
  { value: 'trendpulse', label: 'TrendPulse' },
  { value: 'mentor', label: 'Mentor' },
  { value: 'auth', label: 'Account' },
  { value: 'admin', label: 'Announcements' },
];

export function NotificationsPage() {
  const [category, setCategory] = useState<NotificationCategory | 'all'>('all');
  const [archivedView, setArchivedView] = useState(false);
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<NotificationGroup[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  const {
    notifications,
    unreadCount,
    isLoading,
    error,
    hasMore,
    loadOlder,
    markRead,
    markAllRead,
    archive,
    unarchive,
    remove,
  } = useNotifications({
    category: category === 'all' ? undefined : category,
    archived: archivedView,
  });

  function handleSearch(term: string): void {
    setQuery(term);
    if (!term.trim()) {
      setSearchResults(null);
      return;
    }
    setIsSearching(true);
    notificationApi
      .searchNotifications(term.trim())
      .then((result) => setSearchResults(result.items))
      .finally(() => setIsSearching(false));
  }

  const list = searchResults ?? notifications;

  return (
    <section className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl text-ivory-50">Notifications</h1>
          <p className="text-sm text-ivory-500">
            {unreadCount > 0 ? `${unreadCount} unread` : 'You are all caught up'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {unreadCount > 0 && (
            <button type="button" onClick={() => void markAllRead()} className="text-sm text-gold-400 hover:text-gold-300">
              Mark all read
            </button>
          )}
          <Link to={ROUTES.NOTIFICATION_PREFERENCES} className="text-sm text-ivory-400 hover:text-gold-300">
            ⚙ Preferences
          </Link>
        </div>
      </div>

      <Input
        placeholder="Search notifications…"
        value={query}
        onChange={(e) => handleSearch(e.target.value)}
        className="mb-4"
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {CATEGORIES.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => setCategory(option.value)}
            className={cn(
              'rounded-full px-3 py-1 text-xs font-medium transition',
              category === option.value
                ? 'bg-gold-500 text-obsidian-950'
                : 'bg-obsidian-800 text-ivory-300 hover:bg-obsidian-700',
            )}
          >
            {option.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setArchivedView((prev) => !prev)}
          className={cn(
            'ml-auto rounded-full px-3 py-1 text-xs font-medium transition',
            archivedView ? 'bg-obsidian-600 text-ivory-100' : 'bg-obsidian-800 text-ivory-400 hover:bg-obsidian-700',
          )}
        >
          {archivedView ? 'Viewing archived' : 'View archived'}
        </button>
      </div>

      {error && <p className="mb-3 text-sm text-red-400">{error}</p>}

      {(isLoading || isSearching) && list.length === 0 ? (
        <Spinner label="Loading notifications…" />
      ) : list.length === 0 ? (
        <p className="py-10 text-center text-sm text-ivory-500">
          {searchResults ? 'No notifications match your search.' : 'Nothing here yet.'}
        </p>
      ) : (
        <div className="space-y-1">
          {list.map((notification) => (
            <NotificationCard
              key={notification.id}
              notification={notification}
              onMarkRead={(id) => void markRead(id)}
              onArchive={(id) => void (archivedView ? unarchive(id) : archive(id))}
              onDelete={(id) => void remove(id)}
            />
          ))}
        </div>
      )}

      {!searchResults && hasMore && (
        <button
          type="button"
          onClick={loadOlder}
          className="mx-auto mt-4 block text-xs text-ivory-500 hover:text-gold-300"
        >
          Load older notifications
        </button>
      )}
    </section>
  );
}
