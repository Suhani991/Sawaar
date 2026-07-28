import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { profileApi } from '@/api/profile.api';
import { conversationApi } from '@/api/conversation.api';
import { Button } from '@components/ui/Button';
import { Input } from '@components/ui/Input';
import { Avatar, Icon, Modal } from '@design-system/components';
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
    <Modal isOpen onClose={onClose} title="New conversation" size="md">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setMode('direct')}
          className={mode === 'direct' ? 'rounded-full bg-rose-400/15 px-3 py-1 text-sm text-clay' : 'px-3 py-1 text-sm text-stone'}
        >
          Direct
        </button>
        <button
          type="button"
          onClick={() => setMode('group')}
          className={mode === 'group' ? 'rounded-full bg-rose-400/15 px-3 py-1 text-sm text-clay' : 'px-3 py-1 text-sm text-stone'}
        >
          Group
        </button>
      </div>

      {mode === 'group' && (
        <div className="mt-4">
          <Input name="groupTitle" label="Group name" value={groupTitle} onChange={(event) => setGroupTitle(event.target.value)} />
          {selected.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {selected.map((profile) => (
                <span key={profile.userId} className="flex items-center gap-1 rounded-full bg-sand px-2 py-0.5 text-xs text-charcoal">
                  {profile.displayName}
                  <button
                    type="button"
                    onClick={() => toggleSelected(profile)}
                    aria-label={`Remove ${profile.displayName}`}
                    className="text-stone hover:text-terracotta"
                  >
                    <Icon icon={X} size="xs" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="mt-4">
        <Input
          name="findDesignersQuery"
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
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors duration-150 hover:bg-linen/60 ${isSelected ? 'ring-1 ring-inset ring-clay/40' : ''}`}
            >
              <Avatar src={profile.photoUrl} name={profile.displayName} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-sm text-charcoal">{profile.displayName}</p>
                <p className="truncate text-xs text-stone">@{profile.username}</p>
              </div>
            </button>
          );
        })}
      </div>

      {error && <p className="mt-3 text-sm text-terracotta">{error}</p>}

      {mode === 'group' && (
        <div className="mt-4 flex justify-end">
          <Button onClick={createGroup} isLoading={isSubmitting}>
            Create group
          </Button>
        </div>
      )}
    </Modal>
  );
}
