import { useCallback, useEffect, useRef } from 'react';
import { useAuth } from '@hooks/useAuth';
import { useSocket } from '@hooks/useSocket';
import { useMessages } from '@hooks/useMessages';
import { CLIENT_EVENTS } from '@services/socket/events';
import { MessageBubble } from '@components/messaging/MessageBubble';
import { MessageComposer } from '@components/messaging/MessageComposer';
import { TypingIndicator } from '@components/messaging/TypingIndicator';
import { OnlineBadge } from '@components/messaging/OnlineBadge';
import { Spinner } from '@components/ui/Spinner';
import { useState } from 'react';
import type { Conversation, Message } from '@/types/messaging.types';

interface ChatWindowProps {
  conversation: Conversation;
  isOnline: (userId: string) => boolean;
  onForward: (message: Message) => void;
  onOpenSettings: () => void;
  onBack?: () => void;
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
      <div className="flex items-center gap-3 border-b border-obsidian-600/60 p-3">
        {onBack && (
          <button type="button" onClick={onBack} className="text-ivory-400 hover:text-gold-300 md:hidden">
            ←
          </button>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate font-display text-base text-ivory-50">{conversation.title}</span>
            {conversation.type === 'direct' && <OnlineBadge online={otherOnline} />}
          </div>
          <p className="text-xs text-ivory-500">
            {isGroup
              ? `${conversation.membersCount} members`
              : otherOnline
                ? 'Online'
                : 'Offline'}
          </p>
        </div>
        {isGroup && (
          <button type="button" onClick={onOpenSettings} className="text-sm text-ivory-400 hover:text-gold-300">
            ⚙ Settings
          </button>
        )}
      </div>

      <div ref={scrollRef} onScroll={handleScroll} className="flex-1 space-y-2 overflow-y-auto p-4">
        {isLoading && messages.length === 0 ? (
          <Spinner label="Loading messages…" />
        ) : (
          <>
            {hasMore && (
              <button
                type="button"
                onClick={loadOlder}
                className="mx-auto block text-xs text-ivory-500 hover:text-gold-300"
              >
                Load older messages
              </button>
            )}
            {messages.map((message) => (
              <MessageBubble
                key={message.id}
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
            ))}
            <div ref={bottomRef} />
          </>
        )}
      </div>

      {error && <p className="px-4 py-1 text-xs text-red-400">{error}</p>}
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
