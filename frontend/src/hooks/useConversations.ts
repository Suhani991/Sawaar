import { useCallback, useEffect, useState } from 'react';
import { conversationApi } from '@/api/conversation.api';
import { useAuth } from '@hooks/useAuth';
import { useSocket } from '@hooks/useSocket';
import { SERVER_EVENTS } from '@services/socket/events';
import { getApiErrorMessage } from '@utils/apiError';
import type { Conversation, ConversationUpdatedPayload } from '@/types/messaging.types';

function sortConversations(list: Conversation[]): Conversation[] {
  return [...list].sort((a, b) => {
    if (a.isPinned !== b.isPinned) {
      return a.isPinned ? -1 : 1;
    }
    const aTime = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
    const bTime = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
    return bTime - aTime;
  });
}

interface UseConversationsResult {
  conversations: Conversation[];
  isLoading: boolean;
  error: string | null;
  reload: () => void;
  upsert: (conversation: Conversation) => void;
  zeroUnread: (conversationId: string) => void;
  removeLocal: (conversationId: string) => void;
}

export function useConversations(activeConversationId: string | null): UseConversationsResult {
  const { user } = useAuth();
  const { socket, applyPresence } = useSocket();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(() => {
    setIsLoading(true);
    conversationApi
      .listMyConversations()
      .then((list) => {
        setConversations(sortConversations(list));
        // Seed presence for everyone we can see, so online dots are correct on first paint.
        const partnerIds = Array.from(
          new Set(list.flatMap((c) => c.participants.map((p) => p.userId)).filter((id) => id !== user?.id)),
        );
        if (partnerIds.length > 0) {
          void conversationApi.getPresence(partnerIds).then(applyPresence).catch(() => undefined);
        }
      })
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load conversations.')))
      .finally(() => setIsLoading(false));
  }, [user?.id, applyPresence]);

  useEffect(() => {
    reload();
  }, [reload]);

  const upsert = useCallback((conversation: Conversation) => {
    setConversations((prev) => {
      const without = prev.filter((c) => c.id !== conversation.id);
      return sortConversations([conversation, ...without]);
    });
  }, []);

  const zeroUnread = useCallback((conversationId: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === conversationId ? { ...c, unreadCount: 0 } : c)),
    );
  }, []);

  const removeLocal = useCallback((conversationId: string) => {
    setConversations((prev) => prev.filter((c) => c.id !== conversationId));
  }, []);

  // Live list updates.
  useEffect(() => {
    if (!socket) {
      return;
    }
    const onCreated = (conversation: Conversation): void => upsert(conversation);
    const onUpdated = (payload: ConversationUpdatedPayload): void => {
      if (payload.deleted || payload.removed) {
        removeLocal(payload.conversationId);
        return;
      }
      setConversations((prev) =>
        sortConversations(
          prev.map((c) => {
            if (c.id !== payload.conversationId) {
              return c;
            }
            const isActive = payload.conversationId === activeConversationId;
            const fromMe = payload.lastMessageSenderId === user?.id;
            const bumpUnread = Boolean(payload.messageId) && !isActive && !fromMe;
            return {
              ...c,
              lastMessagePreview: payload.lastMessagePreview ?? c.lastMessagePreview,
              lastMessageSenderId: payload.lastMessageSenderId ?? c.lastMessageSenderId,
              lastMessageAt: payload.lastMessageAt ?? c.lastMessageAt,
              unreadCount: bumpUnread ? c.unreadCount + 1 : c.unreadCount,
            };
          }),
        ),
      );
    };

    socket.on(SERVER_EVENTS.CONVERSATION_CREATED, onCreated);
    socket.on(SERVER_EVENTS.CONVERSATION_UPDATED, onUpdated);
    return () => {
      socket.off(SERVER_EVENTS.CONVERSATION_CREATED, onCreated);
      socket.off(SERVER_EVENTS.CONVERSATION_UPDATED, onUpdated);
    };
  }, [socket, activeConversationId, user?.id, upsert, removeLocal]);

  return { conversations, isLoading, error, reload, upsert, zeroUnread, removeLocal };
}
