import type { ConversationDocument } from '@models/conversation.model';
import type { ConversationMemberDocument, ConversationMemberRole } from '@models/conversation-member.model';
import type { ISharePreview, MessageDocument, MessageType } from '@models/message.model';
import type { MessageAttachmentDocument, MessageAttachmentType } from '@models/message-attachment.model';
import type { MessageReactionDocument } from '@models/message-reaction.model';
import { UNKNOWN_DESIGNER, type DesignerSummary } from '@services/designer-summary';

// A conversation participant / message sender. Reuses DesignerSummary (works
// for recruiters too — every account gets a profile at registration).
export type ParticipantSummary = DesignerSummary;

export interface AttachmentDto {
  id: string;
  type: MessageAttachmentType;
  url: string;
  filename: string;
  bytes: number | null;
  width: number | null;
  height: number | null;
}

export interface ReactionSummaryDto {
  emoji: string;
  count: number;
  reactedByMe: boolean;
}

export interface ReplyPreviewDto {
  id: string;
  senderId: string;
  type: MessageType;
  text: string | null;
}

export interface MessageDto {
  id: string;
  conversationId: string;
  sender: ParticipantSummary;
  type: MessageType;
  text: string | null;
  sharePreview: ISharePreview | null;
  attachments: AttachmentDto[];
  reactions: ReactionSummaryDto[];
  replyTo: ReplyPreviewDto | null;
  isForwarded: boolean;
  isEdited: boolean;
  editedAt: Date | null;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ConversationDto {
  id: string;
  type: ConversationDocument['type'];
  /** Resolved for display: group title, or the other participant's name for a direct chat. */
  title: string;
  avatarUrl: string | null;
  participants: ParticipantSummary[];
  /** For a direct conversation — the other participant (drives the presence badge). Null for groups. */
  otherParticipant: ParticipantSummary | null;
  myRole: ConversationMemberRole;
  isPinned: boolean;
  isArchived: boolean;
  isMuted: boolean;
  membersCount: number;
  collaborationId: string | null;
  lastMessagePreview: string | null;
  lastMessageSenderId: string | null;
  lastMessageAt: Date | null;
  unreadCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export function toAttachmentDto(doc: MessageAttachmentDocument): AttachmentDto {
  return {
    id: doc.id as string,
    type: doc.type,
    url: doc.url,
    filename: doc.filename,
    bytes: doc.bytes,
    width: doc.width,
    height: doc.height,
  };
}

/** Collapses raw reaction rows into per-emoji counts + whether the caller reacted. */
export function summarizeReactions(
  reactions: MessageReactionDocument[],
  currentUserId: string,
): ReactionSummaryDto[] {
  const byEmoji = new Map<string, { count: number; reactedByMe: boolean }>();
  for (const reaction of reactions) {
    const entry = byEmoji.get(reaction.emoji) ?? { count: 0, reactedByMe: false };
    entry.count += 1;
    if (reaction.userId.toString() === currentUserId) {
      entry.reactedByMe = true;
    }
    byEmoji.set(reaction.emoji, entry);
  }
  return Array.from(byEmoji.entries()).map(([emoji, { count, reactedByMe }]) => ({
    emoji,
    count,
    reactedByMe,
  }));
}

function truncate(text: string | null, max = 120): string | null {
  if (!text) {
    return text;
  }
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

export function toReplyPreviewDto(reply: MessageDocument): ReplyPreviewDto {
  return {
    id: reply.id as string,
    senderId: reply.senderId.toString(),
    type: reply.type,
    text: reply.isDeleted ? null : truncate(reply.text),
  };
}

export interface MessageDtoExtras {
  sender: ParticipantSummary;
  attachments: AttachmentDto[];
  reactions: ReactionSummaryDto[];
  replyTo: ReplyPreviewDto | null;
}

export function toMessageDto(message: MessageDocument, extras: MessageDtoExtras): MessageDto {
  return {
    id: message.id as string,
    conversationId: message.conversationId.toString(),
    sender: extras.sender,
    type: message.type,
    text: message.isDeleted ? null : message.text,
    sharePreview: message.isDeleted ? null : message.sharePreview,
    attachments: message.isDeleted ? [] : extras.attachments,
    reactions: extras.reactions,
    replyTo: extras.replyTo,
    isForwarded: message.forwardedFromId !== null,
    isEdited: message.isEdited,
    editedAt: message.editedAt,
    isDeleted: message.isDeleted,
    createdAt: message.createdAt,
    updatedAt: message.updatedAt,
  };
}

export interface ConversationDtoExtras {
  membership: ConversationMemberDocument;
  participants: ParticipantSummary[];
  currentUserId: string;
  unreadCount: number;
}

export function toConversationDto(
  conversation: ConversationDocument,
  extras: ConversationDtoExtras,
): ConversationDto {
  const { membership, participants, currentUserId, unreadCount } = extras;
  const others = participants.filter((participant) => participant.userId !== currentUserId);
  const otherParticipant = conversation.type === 'direct' ? (others[0] ?? UNKNOWN_DESIGNER) : null;

  const title =
    conversation.type === 'group'
      ? (conversation.title ?? 'Group chat')
      : (otherParticipant?.displayName ?? 'Unknown');

  const avatarUrl =
    conversation.type === 'group' ? conversation.avatarUrl : (otherParticipant?.photoUrl ?? null);

  return {
    id: conversation.id as string,
    type: conversation.type,
    title,
    avatarUrl,
    participants,
    otherParticipant,
    myRole: membership.role,
    isPinned: membership.isPinned,
    isArchived: membership.isArchived,
    isMuted: membership.isMuted,
    membersCount: conversation.membersCount,
    collaborationId: conversation.collaborationId ? conversation.collaborationId.toString() : null,
    lastMessagePreview: conversation.lastMessagePreview,
    lastMessageSenderId: conversation.lastMessageSenderId
      ? conversation.lastMessageSenderId.toString()
      : null,
    lastMessageAt: conversation.lastMessageAt,
    unreadCount,
    createdAt: conversation.createdAt,
    updatedAt: conversation.updatedAt,
  };
}
