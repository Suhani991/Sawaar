/**
 * Mirror of backend/src/socket/events.ts. Kept in sync manually (a small,
 * contained mirror across the network boundary — see the backend file's note
 * on why these aren't in @sawaar/shared).
 */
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

export const SERVER_EVENTS = {
  RECEIVE_MESSAGE: 'receiveMessage',
  MESSAGE_EDITED: 'messageEdited',
  MESSAGE_DELETED: 'messageDeleted',
  MESSAGE_REACTION: 'messageReaction',
  CONVERSATION_UPDATED: 'conversationUpdated',
  CONVERSATION_CREATED: 'conversationCreated',
  TYPING: 'typing',
  READ_RECEIPT: 'readReceipt',
  DELIVERED_RECEIPT: 'deliveredReceipt',
  USER_ONLINE: 'userOnline',
  USER_OFFLINE: 'userOffline',
  ERROR: 'errorEvent',
  NOTIFICATION_CREATED: 'notificationCreated',
  UNREAD_COUNT_UPDATED: 'unreadCountUpdated',
} as const;

export interface SocketAckResponse<T = unknown> {
  ok: boolean;
  data?: T;
  error?: string;
}
