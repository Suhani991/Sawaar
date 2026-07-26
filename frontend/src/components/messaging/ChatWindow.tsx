import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Settings } from 'lucide-react';
import { useAuth } from '@hooks/useAuth';
import { useSocket } from '@hooks/useSocket';
import { useMessages } from '@hooks/useMessages';
import { CLIENT_EVENTS } from '@services/socket/events';
import { MessageBubble } from '@components/messaging/MessageBubble';
import { MessageComposer } from '@components/messaging/MessageComposer';
import { TypingIndicator } from '@components/messaging/TypingIndicator';
import { Avatar, Icon, Skeleton } from '@design-system/components';
import type { Conversation, Message } from '@/types/messaging.types';

interface ChatWindowProps {
  conversation: Conversation;
  isOnline: (userId: string) => boolean;
  onForward: (message: Message) => void;
  onOpenSettings: () => void;
  onBack?: () => void;
}

function dateLabel(iso: string): string {
  const date = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' });
}

export function ChatWindow({ conversation, isOnline, onForward, onOpenSettings, onBack }: ChatWindowProps) {
  const { user } = useAuth();
  const { socket } = useSocket();
  const { messages, isLoading, error, hasMore, typingNames, othersReadAt, loadOlder, sendText, sendFiles, react, edit, remove } =
    useMessages(conversation);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const currentUserId = user?.id ?? '';
  const isGroup = conversation.type === 'group';
  const otherOnline = conversation.otherParticipant ? isOnline(conversation.otherParticipant.userId) : false;

  // Auto-scroll to the newest message.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'auto' });
  }, [messages.length]);

  const emitTyping = useCallback(
    (isTyping: boolean) => {
      if (!socket?.connected) {
        return;
      }
      socket.emit(isTyping ? CLIENT_EVENTS.TYPING_START : CLIENT_EVENTS.TYPING_STOP, {
        conversationId: conversation.id,
      });
    },
    [socket, conversation.id],
  );

  function handleScroll(): void {
    if (scrollRef.current && scrollRef.current.scrollTop < 60 && hasMore && !isLoading) {
      loadOlder();
    }
  }

  function handleSendText(text: string): void {
    sendText(text, replyTo?.id);
    setReplyTo(null);
  }

  async function handleSendFiles(files: File[], text: string): Promise<void> {
    await sendFiles(files, text, replyTo?.id);
    setReplyTo(null);
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-beige p-4">
        {onBack && (
          <button type="button" onClick={onBack} aria-label="Back to conversations" className="text-stone transition-colors duration-150 hover:text-clay md:hidden">
            <Icon icon={ArrowLeft} size="md" />
          </button>
        )}
        <Avatar
          src={conversation.avatarUrl}
          name={conversation.title}
          size="md"
          status={conversation.type === 'direct' ? (otherOnline ? 'online' : 'offline') : undefined}
        />
        <div className="min-w-0 flex-1">
          <span className="truncate font-display text-lg text-charcoal">{conversation.title}</span>
          <p className="text-xs text-stone">
            {isGroup
              ? `${conversation.membersCount} members`
              : otherOnline
                ? 'Online'
                : 'Offline'}
          </p>
        </div>
        {isGroup && (
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Group settings"
            className="flex items-center gap-1.5 text-sm text-stone transition-colors duration-150 hover:text-clay"
          >
            <Icon icon={Settings} size="sm" /> Settings
          </button>
        )}
      </div>

      <div ref={scrollRef} onScroll={handleScroll} className="flex-1 space-y-1 overflow-y-auto p-4">
        {isLoading && messages.length === 0 ? (
          <div className="flex flex-col gap-4">
            <Skeleton className="ml-auto h-12 w-2/3 rounded-2xl" />
            <Skeleton className="h-12 w-1/2 rounded-2xl" />
            <Skeleton className="ml-auto h-12 w-3/5 rounded-2xl" />
          </div>
        ) : (
          <>
            {hasMore && (
              <button
                type="button"
                onClick={loadOlder}
                className="mx-auto block text-xs text-stone transition-colors duration-150 hover:text-clay"
              >
                Load older messages
              </button>
            )}
            {messages.map((message, index) => {
              const previous = messages[index - 1];
              const showDateSeparator = !previous || new Date(previous.createdAt).toDateString() !== new Date(message.createdAt).toDateString();
              return (
                <div key={message.id}>
                  {showDateSeparator && (
                    <div className="my-3 flex items-center justify-center">
                      <span className="text-eyebrow rounded-full bg-sand px-3 py-1">{dateLabel(message.createdAt)}</span>
                    </div>
                  )}
                  <MessageBubble
                    message={message}
                    isMine={message.sender.userId === currentUserId}
                    isGroup={isGroup}
                    seen={
                      conversation.type === 'direct' &&
                      message.sender.userId === currentUserId &&
                      othersReadAt !== null &&
                      message.createdAt <= othersReadAt
                    }
                    onReact={react}
                    onReply={setReplyTo}
                    onForward={onForward}
                    onEdit={edit}
                    onDelete={remove}
                  />
                </div>
              );
            })}
            <div ref={bottomRef} />
          </>
        )}
      </div>

      {error && <p className="px-4 py-1 text-xs text-terracotta">{error}</p>}
      <TypingIndicator names={typingNames} />

      <MessageComposer
        replyTo={replyTo}
        onCancelReply={() => setReplyTo(null)}
        onSendText={handleSendText}
        onSendFiles={handleSendFiles}
        onTyping={emitTyping}
      />
    </div>
  );
}
