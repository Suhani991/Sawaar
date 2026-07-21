import type { DesignerSummary } from '@/types/talentmatch.types';

/** A conversation participant / message sender — same shape backend uses for any account. */
export type ParticipantSummary = DesignerSummary;

export type ConversationType = 'direct' | 'group';
export type ConversationMemberRole = 'owner' | 'admin' | 'member';

export type MessageType = 'text' | 'image' | 'video' | 'document' | 'share';
export type SharePreviewKind = 'portfolio' | 'job' | 'collaboration' | 'ai_analysis';
export type AttachmentType = 'image' | 'video' | 'raw';

export interface SharePreview {
  kind: SharePreviewKind;
  refId: string;
  title: string;
  subtitle: string | null;
  imageUrl: string | null;
}

export interface Attachment {
  id: string;
  type: AttachmentType;
  url: string;
  filename: string;
  bytes: number | null;
  width: number | null;
  height: number | null;
}

export interface ReactionSummary {
  emoji: string;
  count: number;
  reactedByMe: boolean;
}

export interface ReplyPreview {
  id: string;
  senderId: string;
  type: MessageType;
  text: string | null;
}

export interface Message {
  id: string;
  conversationId: string;
  sender: ParticipantSummary;
  type: MessageType;
  text: string | null;
  sharePreview: SharePreview | null;
  attachments: Attachment[];
  reactions: ReactionSummary[];
  replyTo: ReplyPreview | null;
  isForwarded: boolean;
  isEdited: boolean;
  editedAt: string | null;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Conversation {
  id: string;
  type: ConversationType;
  title: string;
  avatarUrl: string | null;
  participants: ParticipantSummary[];
  otherParticipant: ParticipantSummary | null;
  myRole: ConversationMemberRole;
  isPinned: boolean;
  isArchived: boolean;
  isMuted: boolean;
  membersCount: number;
  collaborationId: string | null;
  lastMessagePreview: string | null;
  lastMessageSenderId: string | null;
  lastMessageAt: string | null;
  unreadCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PresenceEntry {
  userId: string;
  status: 'online' | 'offline';
  lastSeenAt: string | null;
}

// --- Realtime event payloads (server → client) ---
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

export interface ConversationUpdatedPayload {
  conversationId: string;
  lastMessagePreview?: string;
  lastMessageSenderId?: string;
  lastMessageAt?: string;
  messageId?: string;
  deleted?: boolean;
  removed?: boolean;
}

export interface ReactionBroadcast {
  conversationId: string;
  messageId: string;
  reactions: ReactionSummary[];
}

export interface MessageDeletedPayload {
  conversationId: string;
  messageId: string;
}

// --- Request payloads ---
export interface CreateGroupPayload {
  title: string;
  memberIds: string[];
  collaborationId?: string;
}

export interface SendMessagePayload {
  text?: string;
  replyToId?: string;
  sharePreview?: SharePreview;
}
