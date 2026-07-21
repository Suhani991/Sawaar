import { useEffect, useState } from 'react';
import { profileApi } from '@/api/profile.api';
import { conversationApi } from '@/api/conversation.api';
import { Card } from '@components/ui/Card';
import { Button } from '@components/ui/Button';
import { Input } from '@components/ui/Input';
import { getApiErrorMessage } from '@utils/apiError';
import type { PublicProfile } from '@/types/profile.types';
import type { Conversation } from '@/types/messaging.types';

interface NewConversationModalProps {
  onClose: () => void;
  onCreated: (conversation: Conversation) => void;
}

export function NewConversationModal({ onClose, onCreated }: NewConversationModalProps) {
  const [mode, setMode] = useState<'direct' | 'group'>('direct');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PublicProfile[]>([]);
  const [selected, setSelected] = useState<PublicProfile[]>([]);
  const [groupTitle, setGroupTitle] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) {
      setResults([]);
      return;
    }
    const timer = setTimeout(() => {
      profileApi
        .searchProfiles({ q: term, limit: 8 })
        .then((page) => setResults(page.items))
        .catch(() => setResults([]));
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  async function startDirect(profile: PublicProfile): Promise<void> {
    setIsSubmitting(true);
    setError(null);
    try {
      const conversation = await conversationApi.createDirect(profile.userId);
      onCreated(conversation);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not start the conversation.'));
      setIsSubmitting(false);
    }
  }

  function toggleSelected(profile: PublicProfile): void {
    setSelected((prev) =>
      prev.some((p) => p.userId === profile.userId)
        ? prev.filter((p) => p.userId !== profile.userId)
        : [...prev, profile],
    );
  }

  async function createGroup(): Promise<void> {
    if (!groupTitle.trim() || selected.length === 0) {
      setError('A group needs a title and at least one member.');
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      const conversation = await conversationApi.createGroup({
        title: groupTitle.trim(),
        memberIds: selected.map((p) => p.userId),
      });
      onCreated(conversation);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not create the group.'));
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-30 flex items-start justify-center overflow-y-auto bg-obsidian-950/80 px-4 py-10">
      <Card className="w-full max-w-md">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-gold-400">New conversation</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-ivory-400 hover:text-ivory-100">
            ✕
          </button>
        </div>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => setMode('direct')}
            className={mode === 'direct' ? 'rounded-full bg-gold-500/15 px-3 py-1 text-sm text-gold-300' : 'px-3 py-1 text-sm text-ivory-400'}
          >
            Direct
          </button>
          <button
            type="button"
            onClick={() => setMode('group')}
            className={mode === 'group' ? 'rounded-full bg-gold-500/15 px-3 py-1 text-sm text-gold-300' : 'px-3 py-1 text-sm text-ivory-400'}
          >
            Group
          </button>
        </div>

        {mode === 'group' && (
          <div className="mt-4">
            <Input label="Group name" value={groupTitle} onChange={(event) => setGroupTitle(event.target.value)} />
            {selected.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {selected.map((profile) => (
                  <span key={profile.userId} className="rounded-full bg-obsidian-700 px-2 py-0.5 text-xs text-ivory-200">
                    {profile.displayName} ✕
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="mt-4">
          <Input
            label="Find designers"
            placeholder="Search by name…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>

        <div className="mt-3 max-h-64 space-y-1 overflow-y-auto">
          {results.map((profile) => {
            const isSelected = selected.some((p) => p.userId === profile.userId);
            return (
              <button
                key={profile.userId}
                type="button"
                disabled={isSubmitting}
                onClick={() => (mode === 'direct' ? startDirect(profile) : toggleSelected(profile))}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition hover:bg-obsidian-800/60 ${isSelected ? 'ring-1 ring-inset ring-gold-500/40' : ''}`}
              >
                {profile.photoUrl ? (
                  <img src={profile.photoUrl} alt="" className="h-9 w-9 rounded-full object-cover" />
                ) : (
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-obsidian-600 text-xs text-ivory-200">
                    {profile.displayName.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm text-ivory-100">{profile.displayName}</p>
                  <p className="truncate text-xs text-ivory-500">@{profile.username}</p>
                </div>
              </button>
            );
          })}
        </div>

        {error && <p className="mt-3 text-sm text-red-400">{error}</p>}

        {mode === 'group' && (
          <div className="mt-4 flex justify-end">
            <Button onClick={createGroup} isLoading={isSubmitting}>
              Create group
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
