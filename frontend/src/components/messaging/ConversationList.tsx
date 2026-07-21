import { Spinner } from '@components/ui/Spinner';
import { Button } from '@components/ui/Button';
import { ConversationListItem } from '@components/messaging/ConversationListItem';
import type { Conversation } from '@/types/messaging.types';

interface ConversationListProps {
  conversations: Conversation[];
  activeId: string | null;
  isLoading: boolean;
  search: string;
  onSearch: (value: string) => void;
  onSelect: (conversation: Conversation) => void;
  onNew: () => void;
  isOnline: (userId: string) => boolean;
}

export function ConversationList({
  conversations,
  activeId,
  isLoading,
  search,
  onSearch,
  onSelect,
  onNew,
  isOnline,
}: ConversationListProps) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-obsidian-600/60 p-3">
        <h1 className="font-display text-lg text-ivory-50">Messages</h1>
        <Button variant="secondary" onClick={onNew}>
          New
        </Button>
      </div>

      <div className="p-3">
        <input
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          placeholder="Search conversations…"
          className="w-full rounded-xl border border-obsidian-500 bg-obsidian-800/80 px-3 py-2 text-sm text-ivory-50 placeholder:text-ivory-600 focus:border-gold-500 focus:outline-none"
        />
      </div>

      <div className="flex-1 space-y-1 overflow-y-auto px-2 pb-3">
        {isLoading ? (
          <div className="pt-6">
            <Spinner label="Loading conversations…" />
          </div>
        ) : conversations.length === 0 ? (
          <p className="px-3 pt-6 text-sm text-ivory-500">
            No conversations yet. Start one with the “New” button.
          </p>
        ) : (
          conversations.map((conversation) => (
            <ConversationListItem
              key={conversation.id}
              conversation={conversation}
              isActive={conversation.id === activeId}
              online={
                conversation.otherParticipant ? isOnline(conversation.otherParticipant.userId) : false
              }
              onClick={() => onSelect(conversation)}
            />
          ))
        )}
      </div>
    </div>
  );
}
