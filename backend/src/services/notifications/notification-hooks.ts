import { emitAppEvent } from '@events/app-events';

/**
 * Integration seam between Messaging and the Notification & Activity Center
 * (Sprint 13). The messaging services call these hooks at the moments a
 * notification should fire; each hook now forwards onto the platform event
 * bus (`app-events.ts`) that `notification-listeners.ts` consumes — the same
 * decoupling role this file always played, just wired to a real consumer
 * instead of a debug log. No messaging-service change was needed since the
 * call sites already existed.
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
    emitAppEvent('messaging.new_message', {
      recipientIds: payload.recipientIds,
      senderId: payload.senderId,
      conversationId: payload.conversationId,
      preview: payload.preview,
      isGroup: payload.isGroup,
    });
  },
  /**
   * Intentionally a no-op — the reply's recipient already gets a "New
   * Message" notification from onNewMessage above, and Messaging's required
   * notification types (New Message, Mention, Group Invitation) don't include
   * a distinct Reply type. Kept as a real hook (not deleted) so a
   * reply-specific notification can be added later with no service change.
   */
  onReply(_payload: ReplyNotification): void {},
  onMention(payload: MentionNotification): void {
    emitAppEvent('messaging.mention', {
      recipientIds: payload.mentionedUserIds,
      senderId: payload.senderId,
      conversationId: payload.conversationId,
      messageId: payload.messageId,
    });
  },
  onGroupInvite(payload: GroupInviteNotification): void {
    emitAppEvent('messaging.group_invite', {
      recipientIds: payload.addedUserIds,
      actorId: payload.actorId,
      conversationId: payload.conversationId,
    });
  },
  /** No-op — see onReply's note; an attachment message already fires onNewMessage. */
  onSharedFile(_payload: SharedFileNotification): void {},
};
