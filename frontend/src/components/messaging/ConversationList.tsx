import { MessageSquarePlus, Search } from 'lucide-react';
import { Button } from '@components/ui/Button';
import { ConversationListItem } from '@components/messaging/ConversationListItem';
import { EmptyState, Icon, Skeleton } from '@design-system/components';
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
      <div className="flex items-center justify-between gap-2 border-b border-beige p-4">
        <h1 className="font-display text-xl text-charcoal">Messages</h1>
        <Button variant="secondary" onClick={onNew}>
          <Icon icon={MessageSquarePlus} size="sm" /> New
        </Button>
      </div>

      <div className="p-3">
        <div className="relative">
          <Icon icon={Search} size="sm" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone" />
          <input
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder="Search conversations…"
            aria-label="Search conversations"
            className="w-full rounded-xl border border-beige bg-linen/80 py-2 pl-9 pr-3 text-sm text-charcoal placeholder:text-stone transition-colors duration-150 focus:border-clay focus:outline-none"
          />
        </div>
      </div>

      <div className="flex-1 space-y-1 overflow-y-auto px-2 pb-3">
        {isLoading ? (
          <div className="flex flex-col gap-2 px-1 pt-2">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-16 w-full rounded-xl" />
            ))}
          </div>
        ) : conversations.length === 0 ? (
          <div className="pt-6">
            <EmptyState
              icon={MessageSquarePlus}
              title="No conversations yet"
              description={'Start one with the "New" button.'}
            />
          </div>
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
