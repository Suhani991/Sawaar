import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { useAuth } from '@hooks/useAuth';
import { useSocket } from '@hooks/useSocket';
import { useConversations } from '@hooks/useConversations';
import { ConversationList } from '@components/messaging/ConversationList';
import { ChatWindow } from '@components/messaging/ChatWindow';
import { NewConversationModal } from '@components/messaging/NewConversationModal';
import { ForwardModal } from '@components/messaging/ForwardModal';
import { GroupSettingsModal } from '@components/messaging/GroupSettingsModal';
import { EmptyState } from '@design-system/components';
import { cn } from '@utils/cn';
import type { Conversation, Message } from '@/types/messaging.types';

export function MessagesPage() {
  const { user } = useAuth();
  const { isOnline } = useSocket();
  const { conversationId: routeId } = useParams<{ conversationId?: string }>();
  const navigate = useNavigate();

  const [activeId, setActiveId] = useState<string | null>(routeId ?? null);
  const { conversations, isLoading, upsert, zeroUnread, removeLocal } = useConversations(activeId);
  const [search, setSearch] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [forwarding, setForwarding] = useState<Message | null>(null);

  // Keep the active id in sync with the route (deep links / back-forward).
  useEffect(() => {
    setActiveId(routeId ?? null);
  }, [routeId]);

  const activeConversation = useMemo(
    () => conversations.find((conversation) => conversation.id === activeId) ?? null,
    [conversations, activeId],
  );

  function selectConversation(conversation: Conversation): void {
    setActiveId(conversation.id);
    zeroUnread(conversation.id);
    navigate(`/messages/${conversation.id}`);
  }

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) {
      return conversations;
    }
    return conversations.filter(
      (conversation) =>
        conversation.title.toLowerCase().includes(term) ||
        conversation.participants.some(
          (participant) =>
            participant.displayName.toLowerCase().includes(term) ||
            participant.username.toLowerCase().includes(term),
        ),
    );
  }, [conversations, search]);

  return (
    <section className="mx-auto flex h-[calc(100vh-4rem)] max-w-6xl px-0 md:px-4 md:py-4">
      <div className="surface flex w-full overflow-hidden md:rounded-2xl">
        <div
          className={cn(
            'w-full border-r border-beige/60 md:w-80 md:shrink-0',
            activeConversation ? 'hidden md:block' : 'block',
          )}
        >
          <ConversationList
            conversations={filtered}
            activeId={activeId}
            isLoading={isLoading}
            search={search}
            onSearch={setSearch}
            onSelect={selectConversation}
            onNew={() => setShowNew(true)}
            isOnline={isOnline}
          />
        </div>

        <div className={cn('flex-1', activeConversation ? 'block' : 'hidden md:block')}>
          {activeConversation ? (
            <ChatWindow
              key={activeConversation.id}
              conversation={activeConversation}
              isOnline={isOnline}
              onForward={setForwarding}
              onOpenSettings={() => setShowSettings(true)}
              onBack={() => {
                setActiveId(null);
                navigate('/messages');
              }}
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <EmptyState
                icon={MessageCircle}
                title="Your conversations"
                description="Select a conversation from the list, or start a new one, to begin messaging."
              />
            </div>
          )}
        </div>
      </div>

      {showNew && (
        <NewConversationModal
          onClose={() => setShowNew(false)}
          onCreated={(conversation) => {
            upsert(conversation);
            setShowNew(false);
            selectConversation(conversation);
          }}
        />
      )}

      {forwarding && (
        <ForwardModal
          message={forwarding}
          conversations={conversations}
          onClose={() => setForwarding(null)}
          onForwarded={() => setForwarding(null)}
        />
      )}

      {showSettings && activeConversation && (
        <GroupSettingsModal
          conversation={activeConversation}
          currentUserId={user?.id ?? ''}
          onClose={() => setShowSettings(false)}
          onUpdated={(conversation) => {
            upsert(conversation);
            setShowSettings(false);
          }}
          onLeft={() => {
            removeLocal(activeConversation.id);
            setActiveId(null);
            setShowSettings(false);
            navigate('/messages');
          }}
        />
      )}
    </section>
  );
}
