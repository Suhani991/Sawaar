/**
 * Single source of truth for socket event names on the server. The frontend
 * mirrors these in `frontend/src/services/socket/events.ts` — the two must stay
 * in sync (kept as a small deliberate mirror rather than a shared-package
 * export, since @sawaar/shared's CJS dev-serve interop is fragile — see
 * frontend/vite.config.ts).
 *
 * Pure constants + payload types: zero runtime imports, so services can import
 * the names without dragging in socket.io.
 */

/** Client → Server (handlers listen for these). */
export const CLIENT_EVENTS = {
  JOIN_CONVERSATION: 'joinConversation',
  LEAVE_CONVERSATION: 'leaveConversation',
  SEND_MESSAGE: 'sendMessage',
  TYPING_START: 'typingStart',
  TYPING_STOP: 'typingStop',
  MESSAGE_READ: 'messageRead',
  MESSAGE_DELIVERED: 'messageDelivered',
  HEARTBEAT: 'heartbeat',
} as const;

/** Server → Client (the emitter pushes these). */
export const SERVER_EVENTS = {
  /** A new message in a conversation the socket is viewing (full DTO). */
  RECEIVE_MESSAGE: 'receiveMessage',
  MESSAGE_EDITED: 'messageEdited',
  MESSAGE_DELETED: 'messageDeleted',
  MESSAGE_REACTION: 'messageReaction',
  /** Light preview + unread bump to a member's personal room (list updates live). */
  CONVERSATION_UPDATED: 'conversationUpdated',
  CONVERSATION_CREATED: 'conversationCreated',
  TYPING: 'typing',
  READ_RECEIPT: 'readReceipt',
  DELIVERED_RECEIPT: 'deliveredReceipt',
  USER_ONLINE: 'userOnline',
  USER_OFFLINE: 'userOffline',
  ERROR: 'errorEvent',
  /** A notification group was created/bumped (full group DTO). */
  NOTIFICATION_CREATED: 'notificationCreated',
  /** Lightweight badge refresh — fired alongside NOTIFICATION_CREATED and after mark-read actions. */
  UNREAD_COUNT_UPDATED: 'unreadCountUpdated',
} as const;

export type ClientEvent = (typeof CLIENT_EVENTS)[keyof typeof CLIENT_EVENTS];
export type ServerEvent = (typeof SERVER_EVENTS)[keyof typeof SERVER_EVENTS];

// --- Client → server payloads (validated with Zod in the handlers) ---
export interface JoinConversationPayload {
  conversationId: string;
}
export interface SendMessageSocketPayload {
  conversationId: string;
  text?: string;
  replyToId?: string;
}
export interface TypingPayload {
  conversationId: string;
}
export interface ReadReceiptPayload {
  conversationId: string;
  messageId: string;
}

// --- Server → client envelopes ---
export interface TypingBroadcast {
  conversationId: string;
  userId: string;
  isTyping: boolean;
}
export interface ReadReceiptBroadcast {
  conversationId: string;
  userId: string;
  lastReadMessageId: string;
  lastReadAt: string;
}
export interface PresenceBroadcast {
  userId: string;
  status: 'online' | 'offline';
  lastSeenAt: string | null;
}
