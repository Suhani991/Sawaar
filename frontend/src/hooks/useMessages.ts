import { useCallback, useEffect, useRef, useState } from 'react';
import { messageApi } from '@/api/message.api';
import { useAuth } from '@hooks/useAuth';
import { useSocket } from '@hooks/useSocket';
import { CLIENT_EVENTS, SERVER_EVENTS, type SocketAckResponse } from '@services/socket/events';
import { getApiErrorMessage } from '@utils/apiError';
import type {
  Conversation,
  Message,
  ReactionBroadcast,
  ReadReceiptBroadcast,
  TypingBroadcast,
} from '@/types/messaging.types';

const TYPING_TIMEOUT_MS = 4000;

interface UseMessagesResult {
  messages: Message[];
  isLoading: boolean;
  error: string | null;
  hasMore: boolean;
  typingNames: string[];
  othersReadAt: string | null;
  loadOlder: () => void;
  sendText: (text: string, replyToId?: string) => void;
  sendFiles: (files: File[], text: string, replyToId?: string) => Promise<void>;
  react: (messageId: string, emoji: string) => Promise<void>;
  edit: (messageId: string, text: string) => Promise<void>;
  remove: (messageId: string) => Promise<void>;
}

export function useMessages(conversation: Conversation | null): UseMessagesResult {
  const { user } = useAuth();
  const { socket } = useSocket();
  const conversationId = conversation?.id ?? null;

  const [messages, setMessages] = useState<Message[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [typingUserIds, setTypingUserIds] = useState<string[]>([]);
  const [othersReadAt, setOthersReadAt] = useState<string | null>(null);
  const typingTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const markLatestRead = useCallback(
    (latest: Message | undefined) => {
      if (!latest || !conversationId) {
        return;
      }
      if (socket?.connected) {
        socket.emit(CLIENT_EVENTS.MESSAGE_READ, { conversationId, messageId: latest.id });
      } else {
        void messageApi.markRead(conversationId, latest.id).catch(() => undefined);
      }
    },
    [socket, conversationId],
  );

  // Initial history load whenever the open conversation changes.
  useEffect(() => {
    if (!conversationId) {
      setMessages([]);
      return;
    }
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    setOthersReadAt(null);
    messageApi
      .listMessages(conversationId)
      .then((result) => {
        if (cancelled) {
          return;
        }
        const ordered = [...result.items].reverse(); // API is newest-first; render oldest-first
        setMessages(ordered);
        setCursor(result.nextCursor);
        setHasMore(result.hasMore);
        markLatestRead(ordered[ordered.length - 1]);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(getApiErrorMessage(err, 'Could not load messages.'));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [conversationId, markLatestRead]);

  // Join the conversation room + wire realtime listeners.
  useEffect(() => {
    if (!socket || !conversationId) {
      return;
    }
    socket.emit(CLIENT_EVENTS.JOIN_CONVERSATION, { conversationId });

    const onReceive = (message: Message): void => {
      if (message.conversationId !== conversationId) {
        return;
      }
      setMessages((prev) => {
        if (prev.some((existing) => existing.id === message.id)) {
          return prev;
        }
        return [...prev, message];
      });
      markLatestRead(message);
    };
    const onEdited = (message: Message): void => {
      if (message.conversationId !== conversationId) {
        return;
      }
      setMessages((prev) => prev.map((existing) => (existing.id === message.id ? message : existing)));
    };
    const onDeleted = (payload: { conversationId: string; messageId: string }): void => {
      if (payload.conversationId !== conversationId) {
        return;
      }
      setMessages((prev) =>
        prev.map((existing) =>
          existing.id === payload.messageId
            ? { ...existing, isDeleted: true, text: null, attachments: [], sharePreview: null }
            : existing,
        ),
      );
    };
    const onReaction = (payload: ReactionBroadcast): void => {
      if (payload.conversationId !== conversationId) {
        return;
      }
      setMessages((prev) =>
        prev.map((existing) =>
          existing.id === payload.messageId ? { ...existing, reactions: payload.reactions } : existing,
        ),
      );
    };
    const onTyping = (payload: TypingBroadcast): void => {
      if (payload.conversationId !== conversationId || payload.userId === user?.id) {
        return;
      }
      const timers = typingTimers.current;
      const existing = timers.get(payload.userId);
      if (existing) {
        clearTimeout(existing);
      }
      if (payload.isTyping) {
        setTypingUserIds((prev) => (prev.includes(payload.userId) ? prev : [...prev, payload.userId]));
        timers.set(
          payload.userId,
          setTimeout(() => {
            setTypingUserIds((prev) => prev.filter((id) => id !== payload.userId));
            timers.delete(payload.userId);
          }, TYPING_TIMEOUT_MS),
        );
      } else {
        setTypingUserIds((prev) => prev.filter((id) => id !== payload.userId));
        timers.delete(payload.userId);
      }
    };
    const onReadReceipt = (payload: ReadReceiptBroadcast): void => {
      if (payload.conversationId !== conversationId || payload.userId === user?.id) {
        return;
      }
      setOthersReadAt((prev) => (!prev || payload.lastReadAt > prev ? payload.lastReadAt : prev));
    };

    socket.on(SERVER_EVENTS.RECEIVE_MESSAGE, onReceive);
    socket.on(SERVER_EVENTS.MESSAGE_EDITED, onEdited);
    socket.on(SERVER_EVENTS.MESSAGE_DELETED, onDeleted);
    socket.on(SERVER_EVENTS.MESSAGE_REACTION, onReaction);
    socket.on(SERVER_EVENTS.TYPING, onTyping);
    socket.on(SERVER_EVENTS.READ_RECEIPT, onReadReceipt);

    const timers = typingTimers.current;
    return () => {
      socket.emit(CLIENT_EVENTS.LEAVE_CONVERSATION, { conversationId });
      socket.off(SERVER_EVENTS.RECEIVE_MESSAGE, onReceive);
      socket.off(SERVER_EVENTS.MESSAGE_EDITED, onEdited);
      socket.off(SERVER_EVENTS.MESSAGE_DELETED, onDeleted);
      socket.off(SERVER_EVENTS.MESSAGE_REACTION, onReaction);
      socket.off(SERVER_EVENTS.TYPING, onTyping);
      socket.off(SERVER_EVENTS.READ_RECEIPT, onReadReceipt);
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
      setTypingUserIds([]);
    };
  }, [socket, conversationId, user?.id, markLatestRead]);

  const loadOlder = useCallback(() => {
    if (!conversationId || !cursor || isLoading) {
      return;
    }
    setIsLoading(true);
    messageApi
      .listMessages(conversationId, { cursor })
      .then((result) => {
        const older = [...result.items].reverse();
        setMessages((prev) => [...older, ...prev]);
        setCursor(result.nextCursor);
        setHasMore(result.hasMore);
      })
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load older messages.')))
      .finally(() => setIsLoading(false));
  }, [conversationId, cursor, isLoading]);

  const sendText = useCallback(
    (text: string, replyToId?: string) => {
      if (!conversationId) {
        return;
      }
      if (socket?.connected) {
        socket.emit(
          CLIENT_EVENTS.SEND_MESSAGE,
          { conversationId, text, replyToId },
          (ack: SocketAckResponse) => {
            if (ack && !ack.ok) {
              setError(ack.error ?? 'Could not send message.');
            }
          },
        );
      } else {
        void messageApi
          .sendMessage(conversationId, { text, replyToId })
          .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not send message.')));
      }
    },
    [socket, conversationId],
  );

  const sendFiles = useCallback(
    async (files: File[], text: string, replyToId?: string) => {
      if (!conversationId || files.length === 0) {
        return;
      }
      try {
        await messageApi.sendAttachmentMessage(conversationId, files, {
          text: text || undefined,
          replyToId,
        });
      } catch (err) {
        setError(getApiErrorMessage(err, 'Could not upload the files.'));
      }
    },
    [conversationId],
  );

  const react = useCallback(async (messageId: string, emoji: string) => {
    try {
      await messageApi.toggleReaction(messageId, emoji);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not react.'));
    }
  }, []);

  const edit = useCallback(async (messageId: string, text: string) => {
    try {
      await messageApi.editMessage(messageId, text);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not edit the message.'));
    }
  }, []);

  const remove = useCallback(async (messageId: string) => {
    try {
      await messageApi.deleteMessage(messageId);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not delete the message.'));
    }
  }, []);

  const typingNames = typingUserIds
    .map((id) => conversation?.participants.find((participant) => participant.userId === id)?.displayName)
    .filter((name): name is string => Boolean(name));

  return {
    messages,
    isLoading,
    error,
    hasMore,
    typingNames,
    othersReadAt,
    loadOlder,
    sendText,
    sendFiles,
    react,
    edit,
    remove,
  };
}
