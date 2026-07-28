import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { profileApi } from '@/api/profile.api';
import { conversationApi } from '@/api/conversation.api';
import { Button } from '@components/ui/Button';
import { Input } from '@components/ui/Input';
import { Avatar, Dialog, Icon, Modal } from '@design-system/components';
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
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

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
    <Modal isOpen onClose={() => !showDeleteConfirm && onClose()} title="Group settings" size="md">
      {canManage && (
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <Input name="title" label="Group name" value={title} onChange={(event) => setTitle(event.target.value)} />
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

      <h3 className="text-eyebrow mt-5 text-stone">Members ({conversation.participants.length})</h3>
      <ul className="mt-2 space-y-1">
        {conversation.participants.map((participant) => (
          <li key={participant.userId} className="flex items-center gap-3 rounded-lg bg-linen/50 px-3 py-2">
            <Avatar src={participant.photoUrl} name={participant.displayName} size="sm" />
            <span className="flex-1 truncate text-sm text-charcoal">
              {participant.displayName}
              {participant.userId === currentUserId && <span className="ml-1 text-xs text-stone">(you)</span>}
            </span>
            <div className="flex items-center gap-2 text-xs">
              {isOwner && participant.userId !== currentUserId && (
                <button
                  type="button"
                  onClick={() => run(() => conversationApi.transferOwnership(conversation.id, participant.userId))}
                  className="text-stone transition-colors duration-150 hover:text-clay"
                >
                  Make owner
                </button>
              )}
              {canManage && participant.userId !== currentUserId && (
                <button
                  type="button"
                  onClick={() => run(() => conversationApi.removeMember(conversation.id, participant.userId))}
                  className="text-stone transition-colors duration-150 hover:text-terracotta"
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
            name="addMembersQuery"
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
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-sm text-charcoal transition-colors duration-150 hover:bg-linen/60"
                >
                  <Icon icon={Plus} size="xs" className="text-stone" />
                  {profile.displayName} <span className="text-xs text-stone">@{profile.username}</span>
                </button>
              ))}
          </div>
        </div>
      )}

      {error && <p className="mt-3 text-sm text-terracotta">{error}</p>}

      <div className="mt-5 flex justify-between border-t border-beige/60 pt-4">
        <Button
          variant="secondary"
          isLoading={busy}
          onClick={() => run(() => conversationApi.leaveConversation(conversation.id), true)}
        >
          Leave group
        </Button>
        {isOwner && (
          <Button variant="danger" isLoading={busy} onClick={() => setShowDeleteConfirm(true)}>
            Delete group
          </Button>
        )}
      </div>

      <Dialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={() => {
          setShowDeleteConfirm(false);
          void run(() => conversationApi.deleteConversation(conversation.id), true);
        }}
        title="Delete this group for everyone?"
        description="This cannot be undone."
        confirmLabel="Delete"
        tone="danger"
        isConfirming={busy}
      />
    </Modal>
  );
}
