import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { notificationApi } from '@/api/notification.api';
import { Button } from '@components/ui/Button';
import { CATEGORY_ICON } from '@components/notifications/notificationCategoryIcons';
import { Icon, Skeleton, Toggle } from '@design-system/components';
import { ROUTES } from '@constants/routes.constants';
import { getApiErrorMessage } from '@utils/apiError';
import type { NotificationCategory } from '@/types/notification.types';

const CATEGORY_OPTIONS: Array<{ value: NotificationCategory; label: string; description: string }> = [
  { value: 'feed', label: 'Community Feed', description: 'Likes, comments, replies, mentions, new followers.' },
  { value: 'messaging', label: 'Messaging', description: 'New messages, mentions, group invitations.' },
  { value: 'jobs', label: 'Jobs', description: 'Applications, interviews, offers, and status updates.' },
  { value: 'recruiter', label: 'Recruiter Dashboard', description: 'New applicants, high-match candidates, accepted offers.' },
  { value: 'talentmatch', label: 'TalentMatch AI', description: 'New job recommendations.' },
  { value: 'peers', label: 'Peers & Collaboration', description: 'Invitations, task assignments, project updates.' },
  { value: 'portfolio', label: 'Portfolio', description: 'AI analysis results and portfolio activity.' },
  { value: 'trendpulse', label: 'TrendPulse AI', description: 'Trend analysis results and score changes.' },
  { value: 'mentor', label: 'Style Mentor AI', description: 'Portfolio reviews and career recommendations.' },
  { value: 'auth', label: 'Account', description: 'Security notices like password changes.' },
  { value: 'admin', label: 'Announcements', description: 'Platform-wide announcements.' },
];

export function NotificationPreferencesPage() {
  const [mutedCategories, setMutedCategories] = useState<NotificationCategory[]>([]);
  const [realtimeEnabled, setRealtimeEnabled] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    notificationApi
      .getPreferences()
      .then((prefs) => {
        setMutedCategories(prefs.mutedCategories);
        setRealtimeEnabled(prefs.realtimeEnabled);
      })
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load preferences.')))
      .finally(() => setIsLoading(false));
  }, []);

  function toggleCategory(category: NotificationCategory): void {
    setMutedCategories((prev) =>
      prev.includes(category) ? prev.filter((c) => c !== category) : [...prev, category],
    );
  }

  async function handleSave(): Promise<void> {
    setIsSaving(true);
    setError(null);
    try {
      await notificationApi.updatePreferences({ mutedCategories, realtimeEnabled });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not save preferences.'));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
      <Link
        to={ROUTES.NOTIFICATIONS}
        className="flex items-center gap-1.5 text-sm text-stone transition-colors duration-150 hover:text-clay"
      >
        <Icon icon={ArrowLeft} size="xs" /> Back to notifications
      </Link>
      <p className="text-eyebrow mt-4">Activity</p>
      <h1 className="font-display text-3xl text-charcoal">Notification preferences</h1>
      <p className="mt-1 text-sm text-stone">
        Choose which categories you want to hear from, and whether we push them to you live.
      </p>

      {error && <p className="mt-4 text-sm text-terracotta">{error}</p>}

      {isLoading ? (
        <div className="mt-6 flex flex-col gap-3">
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      ) : (
        <>
          <div className="surface mt-6 flex items-center justify-between gap-4 rounded-xl p-4">
            <div>
              <p className="text-sm font-medium text-charcoal">Realtime delivery</p>
              <p className="text-xs text-stone">Push new notifications to you instantly while you're online.</p>
            </div>
            <Toggle checked={realtimeEnabled} onChange={setRealtimeEnabled} />
          </div>

          <div className="surface mt-4 divide-y divide-sand rounded-xl">
            {CATEGORY_OPTIONS.map((option) => {
              const muted = mutedCategories.includes(option.value);
              return (
                <div key={option.value} className="flex items-center justify-between gap-4 p-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sand text-clay">
                      <Icon icon={CATEGORY_ICON[option.value]} size="sm" />
                    </span>
                    <div>
                      <p className="text-sm font-medium text-charcoal">{option.label}</p>
                      <p className="text-xs text-stone">{option.description}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleCategory(option.value)}
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors duration-150 ${
                      muted ? 'bg-sand text-stone' : 'bg-rose-400/15 text-clay'
                    }`}
                  >
                    {muted ? 'Muted' : 'On'}
                  </button>
                </div>
              );
            })}
          </div>

          <Button onClick={() => void handleSave()} isLoading={isSaving} className="mt-6">
            Save preferences
          </Button>
        </>
      )}
    </section>
  );
}
