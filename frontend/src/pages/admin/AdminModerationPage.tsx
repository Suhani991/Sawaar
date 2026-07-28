import { useEffect, useState } from 'react';
import { Shield } from 'lucide-react';
import { Card } from '@components/ui/Card';
import { Badge } from '@components/ui/Badge';
import { Button } from '@components/ui/Button';
import { Input } from '@components/ui/Input';
import { Select } from '@components/ui/Select';
import { EmptyState } from '@design-system/components';
import { getApiErrorMessage } from '@utils/apiError';
import { adminApi } from '@/api/admin.api';
import type {
  ContentModerationAction,
  ContentTargetType,
  ModerationFeedEntry,
  ModerationHistoryEntry,
} from '@/types/admin.types';

const TARGET_TYPES: Array<{ value: ContentTargetType; label: string }> = [
  { value: 'post', label: 'Feed Post' },
  { value: 'comment', label: 'Comment' },
  { value: 'portfolioProject', label: 'Portfolio Project' },
  { value: 'collaboration', label: 'Collaboration Project' },
];

/**
 * A direct moderation console: look up any post/comment/portfolio
 * project/collaboration by id, view its moderation history, and hide/remove/
 * restore it. The Reports page covers the "act on something a user flagged"
 * path; this one covers "an admin found something themselves."
 */
export function AdminModerationPage() {
  const [targetType, setTargetType] = useState<ContentTargetType>('post');
  const [targetId, setTargetId] = useState('');
  const [note, setNote] = useState('');
  const [history, setHistory] = useState<ModerationHistoryEntry[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [recentActions, setRecentActions] = useState<ModerationFeedEntry[]>([]);

  useEffect(() => {
    adminApi.listRecentModerationActions({ limit: 20 }).then(setRecentActions).catch(() => undefined);
  }, []);

  async function handleLookup(): Promise<void> {
    if (!targetId.trim()) return;
    setIsLoading(true);
    setError(null);
    try {
      const rows = await adminApi.getModerationHistory(targetType, targetId.trim());
      setHistory(rows);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Could not load moderation history.'));
    } finally {
      setIsLoading(false);
    }
  }

  async function handleAction(action: ContentModerationAction): Promise<void> {
    if (!targetId.trim()) return;
    setIsLoading(true);
    setError(null);
    setMessage(null);
    try {
      await adminApi.moderateContent(targetType, targetId.trim(), action, { note: note || undefined });
      setMessage(`Content ${action === 'restore' ? 'restored' : action + 'n'}.`);
      await handleLookup();
      adminApi.listRecentModerationActions({ limit: 20 }).then(setRecentActions).catch(() => undefined);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Action failed.'));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-eyebrow">Operations</p>
        <h1 className="font-display text-3xl text-charcoal">Content Moderation</h1>
      </div>

      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <Select name="targetType" label="Content Type" value={targetType} onChange={(e) => setTargetType(e.target.value as ContentTargetType)}>
            {TARGET_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </Select>
          <Input
            name="targetId"
            label="Content ID"
            placeholder="Paste the post/comment/project/collaboration id"
            value={targetId}
            onChange={(e) => setTargetId(e.target.value)}
            className="min-w-72"
          />
          <Button variant="secondary" isLoading={isLoading} onClick={handleLookup}>
            Look Up History
          </Button>
        </div>
        <div className="mt-3">
          <Input
            name="note"
            label="Note (optional)"
            placeholder="Reason for this action"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="secondary" isLoading={isLoading} onClick={() => handleAction('hide')}>
            Hide
          </Button>
          <Button variant="danger" isLoading={isLoading} onClick={() => handleAction('remove')}>
            Remove
          </Button>
          <Button variant="ghost" isLoading={isLoading} onClick={() => handleAction('restore')}>
            Restore
          </Button>
        </div>
        {message && <p className="mt-3 text-sm text-sage">{message}</p>}
        {error && <p className="mt-3 text-sm text-terracotta">{error}</p>}
      </Card>

      {history && (
        <Card>
          <h2 className="font-display text-lg text-charcoal">Moderation History</h2>
          {history.length === 0 ? (
            <EmptyState title="No moderation actions yet" description="Nothing recorded for this content yet." className="py-8" />
          ) : (
            <ul className="mt-3 flex flex-col divide-y divide-beige">
              {history.map((entry) => (
                <li key={entry.id} className="flex items-center justify-between py-2 text-sm first:pt-0 last:pb-0">
                  <span className="capitalize text-charcoal">{entry.action.replace(/_/g, ' ')}</span>
                  <span className="text-xs text-stone">{new Date(entry.createdAt).toLocaleString()}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      <Card>
        <h2 className="font-display text-lg text-charcoal">Recent Moderation Activity</h2>
        {recentActions.length === 0 ? (
          <EmptyState icon={Shield} title="No moderation actions taken yet" className="py-8" />
        ) : (
          <ul className="mt-3 flex flex-col divide-y divide-beige">
            {recentActions.map((entry) => (
              <li key={entry.id} className="flex items-center justify-between gap-3 py-2 text-sm first:pt-0 last:pb-0">
                <div className="flex items-center gap-2">
                  <Badge tone="gold" className="capitalize">
                    {entry.targetType}
                  </Badge>
                  <span className="capitalize text-charcoal">{entry.action.replace(/_/g, ' ')}</span>
                </div>
                <span className="text-xs text-stone">{new Date(entry.createdAt).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
