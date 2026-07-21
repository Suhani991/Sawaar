import { logger } from '@utils/logger';

/**
 * Integration seam for the future Notification system (Epic 11). The messaging
 * services call these hooks at the moments a notification would fire — but the
 * notification module itself is NOT built this sprint (per the spec: "Prepare
 * hooks... Do not build the notification system yet").
 *
 * Today each hook only debug-logs. When Epic 11 lands it swaps this no-op impl
 * for one that persists a Notification + pushes it over the socket — no
 * messaging-service change needed, since the call sites already exist.
 */
export interface NewMessageNotification {
  conversationId: string;
  messageId: string;
  senderId: string;
  recipientIds: string[];
  preview: string;
  isGroup: boolean;
}

export interface ReplyNotification {
  conversationId: string;
  messageId: string;
  senderId: string;
  replyToSenderId: string;
}

export interface MentionNotification {
  conversationId: string;
  messageId: string;
  senderId: string;
  mentionedUserIds: string[];
}

export interface GroupInviteNotification {
  conversationId: string;
  actorId: string;
  addedUserIds: string[];
}

export interface SharedFileNotification {
  conversationId: string;
  messageId: string;
  senderId: string;
  recipientIds: string[];
  attachmentCount: number;
}

export const notificationHooks = {
  onNewMessage(payload: NewMessageNotification): void {
    logger.debug('notif hook: new message', { conversationId: payload.conversationId, messageId: payload.messageId });
  },
  onReply(payload: ReplyNotification): void {
    logger.debug('notif hook: reply', { conversationId: payload.conversationId, messageId: payload.messageId });
  },
  onMention(payload: MentionNotification): void {
    logger.debug('notif hook: mention', { conversationId: payload.conversationId, count: payload.mentionedUserIds.length });
  },
  onGroupInvite(payload: GroupInviteNotification): void {
    logger.debug('notif hook: group invite', { conversationId: payload.conversationId, count: payload.addedUserIds.length });
  },
  onSharedFile(payload: SharedFileNotification): void {
    logger.debug('notif hook: shared file', { conversationId: payload.conversationId, messageId: payload.messageId });
  },
};
