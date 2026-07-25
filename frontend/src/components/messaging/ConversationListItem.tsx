import { cn } from '@utils/cn';
import { OnlineBadge } from '@components/messaging/OnlineBadge';
import { UnreadBadge } from '@components/messaging/UnreadBadge';
import type { Conversation } from '@/types/messaging.types';

interface ConversationListItemProps {
  conversation: Conversation;
  isActive: boolean;
  online: boolean;
  onClick: () => void;
}

function initials(title: string): string {
  return title.slice(0, 1).toUpperCase();
}

function formatTime(iso: string | null): string {
  if (!iso) {
    return '';
  }
  const date = new Date(iso);
  const today = new Date();
  if (date.toDateString() === today.toDateString()) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function ConversationListItem({ conversation, isActive, online, onClick }: ConversationListItemProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition',
        isActive ? 'bg-rose-400/10 ring-1 ring-inset ring-clay/30' : 'hover:bg-linen/60',
      )}
    >
      <div className="relative shrink-0">
        {conversation.avatarUrl ? (
          <img src={conversation.avatarUrl} alt="" className="h-11 w-11 rounded-full object-cover" />
        ) : (
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-beige text-sm font-semibold text-charcoal">
            {initials(conversation.title)}
          </div>
        )}
        {conversation.type === 'direct' && (
          <OnlineBadge online={online} className="absolute bottom-0 right-0" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1 truncate text-sm font-medium text-charcoal">
            {conversation.isPinned && <span className="text-clay">📌</span>}
            {conversation.title}
          </span>
          <span className="shrink-0 text-[11px] text-stone">{formatTime(conversation.lastMessageAt)}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-xs text-stone">
            {conversation.lastMessagePreview ?? 'No messages yet'}
          </span>
          <div className="flex shrink-0 items-center gap-1">
            {conversation.isMuted && <span className="text-[11px] text-stone">🔕</span>}
            <UnreadBadge count={conversation.unreadCount} />
          </div>
        </div>
      </div>
    </button>
  );
}
