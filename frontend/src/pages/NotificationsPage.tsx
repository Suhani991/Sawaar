import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Archive, Check, ListChecks, Settings, Trash2, X } from 'lucide-react';
import { useNotifications } from '@hooks/useNotifications';
import { notificationApi } from '@/api/notification.api';
import { NotificationCard } from '@components/notifications/NotificationCard';
import { ActivityTimeline } from '@components/notifications/ActivityTimeline';
import { CATEGORY_ICON } from '@components/notifications/notificationCategoryIcons';
import { EmptyState, Icon, SearchBar, Skeleton, Tabs } from '@design-system/components';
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

function dayLabel(iso: string): string {
  const date = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString([], { month: 'long', day: 'numeric' });
}

function groupByDay(items: NotificationGroup[]): Array<{ label: string; items: NotificationGroup[] }> {
  const groups: Array<{ label: string; items: NotificationGroup[] }> = [];
  for (const item of items) {
    const label = dayLabel(item.lastEventAt);
    const last = groups[groups.length - 1];
    if (last && last.label === label) {
      last.items.push(item);
    } else {
      groups.push({ label, items: [item] });
    }
  }
  return groups;
}

export function NotificationsPage() {
  const navigate = useNavigate();
  const [view, setView] = useState<'inbox' | 'timeline'>('inbox');
  const [category, setCategory] = useState<NotificationCategory | 'all'>('all');
  const [archivedView, setArchivedView] = useState(false);
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<NotificationGroup[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkWorking, setIsBulkWorking] = useState(false);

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
  const dayGroups = useMemo(() => groupByDay(list), [list]);

  function toggleSelect(id: string): void {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function exitSelectMode(): void {
    setSelectMode(false);
    setSelectedIds(new Set());
  }

  async function bulkMarkRead(): Promise<void> {
    setIsBulkWorking(true);
    try {
      await Promise.all([...selectedIds].map((id) => markRead(id)));
    } finally {
      setIsBulkWorking(false);
      exitSelectMode();
    }
  }

  async function bulkArchive(): Promise<void> {
    setIsBulkWorking(true);
    try {
      await Promise.all([...selectedIds].map((id) => (archivedView ? unarchive(id) : archive(id))));
    } finally {
      setIsBulkWorking(false);
      exitSelectMode();
    }
  }

  async function bulkDelete(): Promise<void> {
    setIsBulkWorking(true);
    try {
      await Promise.all([...selectedIds].map((id) => remove(id)));
    } finally {
      setIsBulkWorking(false);
      exitSelectMode();
    }
  }

  function openFromTimeline(notification: NotificationGroup): void {
    if (!notification.isRead) {
      void markRead(notification.id);
    }
    if (notification.link) {
      navigate(notification.link);
    }
  }

  return (
    <section className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <p className="text-eyebrow">Activity</p>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl text-charcoal">Notifications</h1>
        <div className="flex items-center gap-4">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => void markAllRead()}
              className="text-sm text-clay transition-colors duration-150 hover:text-charcoal"
            >
              Mark all read
            </button>
          )}
          <Link
            to={ROUTES.NOTIFICATION_PREFERENCES}
            className="flex items-center gap-1.5 text-sm text-stone transition-colors duration-150 hover:text-clay"
          >
            <Icon icon={Settings} size="sm" /> Preferences
          </Link>
        </div>
      </div>
      <p className="mt-1 text-sm text-stone">{unreadCount > 0 ? `${unreadCount} unread` : 'You are all caught up'}</p>

      <Tabs
        tabs={[
          { value: 'inbox', label: 'Inbox' },
          { value: 'timeline', label: 'Timeline' },
        ]}
        value={view}
        onChange={(value) => setView(value as 'inbox' | 'timeline')}
        className="mt-6"
      />

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchBar value={query} onChange={handleSearch} placeholder="Search notifications…" className="sm:max-w-xs" />
        {view === 'inbox' && (
          <button
            type="button"
            onClick={() => (selectMode ? exitSelectMode() : setSelectMode(true))}
            className={`flex items-center gap-1.5 self-start text-sm transition-colors duration-150 sm:self-auto ${
              selectMode ? 'text-clay' : 'text-stone hover:text-clay'
            }`}
          >
            <Icon icon={ListChecks} size="sm" /> {selectMode ? 'Cancel' : 'Select'}
          </button>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {CATEGORIES.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => setCategory(option.value)}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
              category === option.value ? 'bg-charcoal text-ivory' : 'bg-linen text-stone hover:bg-sand'
            }`}
          >
            {option.value !== 'all' && <Icon icon={CATEGORY_ICON[option.value]} size="xs" />}
            {option.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setArchivedView((prev) => !prev)}
          className={`ml-auto rounded-full px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
            archivedView ? 'bg-beige text-charcoal' : 'bg-linen text-stone hover:bg-sand'
          }`}
        >
          {archivedView ? 'Viewing archived' : 'View archived'}
        </button>
      </div>

      {selectMode && (
        <div className="surface mt-4 flex items-center justify-between rounded-xl px-4 py-2.5">
          <span className="text-sm text-stone">{selectedIds.size} selected</span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={selectedIds.size === 0 || isBulkWorking}
              onClick={() => void bulkMarkRead()}
              className="flex items-center gap-1.5 text-sm text-stone transition-colors duration-150 hover:text-clay disabled:opacity-40"
            >
              <Icon icon={Check} size="xs" /> Mark read
            </button>
            <button
              type="button"
              disabled={selectedIds.size === 0 || isBulkWorking}
              onClick={() => void bulkArchive()}
              className="flex items-center gap-1.5 text-sm text-stone transition-colors duration-150 hover:text-clay disabled:opacity-40"
            >
              <Icon icon={Archive} size="xs" /> {archivedView ? 'Unarchive' : 'Archive'}
            </button>
            <button
              type="button"
              disabled={selectedIds.size === 0 || isBulkWorking}
              onClick={() => void bulkDelete()}
              className="flex items-center gap-1.5 text-sm text-stone transition-colors duration-150 hover:text-terracotta disabled:opacity-40"
            >
              <Icon icon={Trash2} size="xs" /> Delete
            </button>
            <button
              type="button"
              onClick={exitSelectMode}
              aria-label="Exit select mode"
              className="text-stone transition-colors duration-150 hover:text-charcoal"
            >
              <Icon icon={X} size="xs" />
            </button>
          </div>
        </div>
      )}

      {error && <p className="mt-4 text-sm text-terracotta">{error}</p>}

      <div className="mt-5">
        {(isLoading || isSearching) && list.length === 0 ? (
          <div className="flex flex-col gap-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3 px-3 py-3.5">
                <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-3 w-1/3" />
                  <Skeleton className="h-3 w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : list.length === 0 ? (
          <EmptyState
            title={searchResults ? 'No matches' : 'Nothing here yet'}
            description={
              searchResults
                ? 'No notifications match your search.'
                : 'New activity across SAWAAR will show up here.'
            }
            className="py-14"
          />
        ) : view === 'timeline' ? (
          <ActivityTimeline notifications={list} isLoading={false} onOpen={openFromTimeline} />
        ) : (
          <div className="flex flex-col gap-5">
            {dayGroups.map((group) => (
              <div key={group.label}>
                <p className="text-eyebrow mb-1 text-stone">{group.label}</p>
                <div className="flex flex-col gap-0.5">
                  {group.items.map((notification) => (
                    <NotificationCard
                      key={notification.id}
                      notification={notification}
                      onMarkRead={(id) => void markRead(id)}
                      onArchive={(id) => void (archivedView ? unarchive(id) : archive(id))}
                      onDelete={(id) => void remove(id)}
                      selectable={selectMode}
                      selected={selectedIds.has(notification.id)}
                      onToggleSelect={toggleSelect}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {!searchResults && view === 'inbox' && hasMore && (
        <button
          type="button"
          onClick={loadOlder}
          className="mx-auto mt-6 block text-xs text-stone transition-colors duration-150 hover:text-clay"
        >
          Load older notifications
        </button>
      )}
    </section>
  );
}
