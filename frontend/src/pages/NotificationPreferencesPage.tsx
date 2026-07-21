import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { notificationApi } from '@/api/notification.api';
import { Spinner } from '@components/ui/Spinner';
import { Button } from '@components/ui/Button';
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

  if (isLoading) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-10">
        <Spinner label="Loading preferences…" />
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-2xl px-4 py-8">
      <Link to={ROUTES.NOTIFICATIONS} className="text-sm text-ivory-400 hover:text-gold-300">
        ← Back to notifications
      </Link>
      <h1 className="mb-1 mt-3 font-display text-2xl text-ivory-50">Notification preferences</h1>
      <p className="mb-6 text-sm text-ivory-500">Choose which categories you want to hear from, and whether we push them to you live.</p>

      {error && <p className="mb-4 text-sm text-red-400">{error}</p>}

      <div className="glass-panel mb-6 flex items-center justify-between rounded-xl p-4">
        <div>
          <p className="text-sm font-medium text-ivory-100">Realtime delivery</p>
          <p className="text-xs text-ivory-500">Push new notifications to you instantly while you're online.</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={realtimeEnabled}
          onClick={() => setRealtimeEnabled((prev) => !prev)}
          className={`h-6 w-11 rounded-full transition ${realtimeEnabled ? 'bg-gold-500' : 'bg-obsidian-600'}`}
        >
          <span
            className={`block h-5 w-5 translate-x-0.5 rounded-full bg-obsidian-950 transition ${
              realtimeEnabled ? 'translate-x-[1.375rem]' : ''
            }`}
          />
        </button>
      </div>

      <div className="glass-panel divide-y divide-obsidian-700 rounded-xl">
        {CATEGORY_OPTIONS.map((option) => {
          const muted = mutedCategories.includes(option.value);
          return (
            <div key={option.value} className="flex items-center justify-between gap-4 p-4">
              <div>
                <p className="text-sm font-medium text-ivory-100">{option.label}</p>
                <p className="text-xs text-ivory-500">{option.description}</p>
              </div>
              <button
                type="button"
                onClick={() => toggleCategory(option.value)}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition ${
                  muted ? 'bg-obsidian-700 text-ivory-400' : 'bg-gold-500/15 text-gold-300'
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
    </section>
  );
}
