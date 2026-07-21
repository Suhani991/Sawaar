import { useEffect, useState } from 'react';
import { profileApi } from '@/api/profile.api';
import { conversationApi } from '@/api/conversation.api';
import { Card } from '@components/ui/Card';
import { Button } from '@components/ui/Button';
import { Input } from '@components/ui/Input';
import { getApiErrorMessage } from '@utils/apiError';
import type { PublicProfile } from '@/types/profile.types';
import type { Conversation } from '@/types/messaging.types';

interface GroupSettingsModalProps {
  conversation: Conversation;
  currentUserId: string;
  onClose: () => void;
  onUpdated: (conversation: Conversation) => void;
  onLeft: () => void;
}

export function GroupSettingsModal({ conversation, currentUserId, onClose, onUpdated, onLeft }: GroupSettingsModalProps) {
  const canManage = conversation.myRole === 'owner' || conversation.myRole === 'admin';
  const isOwner = conversation.myRole === 'owner';

  const [title, setTitle] = useState(conversation.title);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PublicProfile[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) {
      setResults([]);
      return;
    }
    const timer = setTimeout(() => {
      profileApi
        .searchProfiles({ q: term, limit: 6 })
        .then((page) => setResults(page.items))
        .catch(() => setResults([]));
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  async function run(action: () => Promise<Conversation | void>, leaving = false): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      const result = await action();
      if (leaving) {
        onLeft();
      } else if (result) {
        onUpdated(result);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'That action could not be completed.'));
    } finally {
      setBusy(false);
    }
  }

  const memberIds = new Set(conversation.participants.map((p) => p.userId));

  return (
    <div className="fixed inset-0 z-30 flex items-start justify-center overflow-y-auto bg-obsidian-950/80 px-4 py-10">
      <Card className="w-full max-w-md">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-gold-400">Group settings</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-ivory-400 hover:text-ivory-100">
            ✕
          </button>
        </div>

        {canManage && (
          <div className="mt-4 flex items-end gap-2">
            <div className="flex-1">
              <Input label="Group name" value={title} onChange={(event) => setTitle(event.target.value)} />
            </div>
            <Button
              variant="secondary"
              isLoading={busy}
              onClick={() => run(() => conversationApi.updateGroup(conversation.id, title.trim()))}
            >
              Save
            </Button>
          </div>
        )}

        <h3 className="mt-5 text-xs font-medium uppercase tracking-wide text-ivory-500">
          Members ({conversation.participants.length})
        </h3>
        <ul className="mt-2 space-y-1">
          {conversation.participants.map((participant) => (
            <li key={participant.userId} className="flex items-center justify-between rounded-lg bg-obsidian-800/50 px-3 py-2">
              <span className="text-sm text-ivory-100">
                {participant.displayName}
                {participant.userId === currentUserId && <span className="ml-1 text-xs text-ivory-500">(you)</span>}
              </span>
              <div className="flex items-center gap-2 text-xs">
                {isOwner && participant.userId !== currentUserId && (
                  <button
                    type="button"
                    onClick={() => run(() => conversationApi.transferOwnership(conversation.id, participant.userId))}
                    className="text-ivory-500 hover:text-gold-300"
                  >
                    Make owner
                  </button>
                )}
                {canManage && participant.userId !== currentUserId && (
                  <button
                    type="button"
                    onClick={() => run(() => conversationApi.removeMember(conversation.id, participant.userId))}
                    className="text-ivory-500 hover:text-red-400"
                  >
                    Remove
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>

        {canManage && (
          <div className="mt-4">
            <Input
              label="Add members"
              placeholder="Search by name…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <div className="mt-2 space-y-1">
              {results
                .filter((profile) => !memberIds.has(profile.userId))
                .map((profile) => (
                  <button
                    key={profile.userId}
                    type="button"
                    disabled={busy}
                    onClick={() => run(() => conversationApi.addMembers(conversation.id, [profile.userId]))}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-sm text-ivory-100 hover:bg-obsidian-800/60"
                  >
                    + {profile.displayName} <span className="text-xs text-ivory-500">@{profile.username}</span>
                  </button>
                ))}
            </div>
          </div>
        )}

        {error && <p className="mt-3 text-sm text-red-400">{error}</p>}

        <div className="mt-5 flex justify-between border-t border-obsidian-600/60 pt-4">
          <Button
            variant="secondary"
            isLoading={busy}
            onClick={() => run(() => conversationApi.leaveConversation(conversation.id), true)}
          >
            Leave group
          </Button>
          {isOwner && (
            <Button
              variant="danger"
              isLoading={busy}
              onClick={() => {
                if (window.confirm('Delete this group for everyone? This cannot be undone.')) {
                  void run(() => conversationApi.deleteConversation(conversation.id), true);
                }
              }}
            >
              Delete group
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
