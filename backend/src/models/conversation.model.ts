import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/**
 * Sprint 12 — Real-Time Messaging. A Conversation is the room; membership,
 * messages, reactions, attachments and per-user read state all live in their
 * own referenced collections (the same "referenced when it has an independent
 * lifecycle" reasoning as Collaboration/Task, not embedded like Post.media).
 *
 * `direct` = 1:1 (Designer↔Designer, Designer↔Recruiter, Recruiter hiring);
 * `group` = an ad-hoc named group, optionally linked to a Collaboration via
 * `collaborationId` (the sprint's "Collaboration Group Chat" / "Project
 * Discussion Rooms").
 */
export type ConversationType = 'direct' | 'group';

export interface IConversation {
  type: ConversationType;
  /** Group name — null for direct conversations. */
  title: string | null;
  avatarUrl: string | null;
  avatarPublicId: string | null;
  /** Group owner (can rename/add/remove/transfer) — null for direct. */
  ownerId: Types.ObjectId | null;
  createdBy: Types.ObjectId;
  /** Optional link to a Collaboration project (group chat / discussion room). */
  collaborationId: Types.ObjectId | null;
  /**
   * Deterministic `sortedPair(a,b)` key for direct conversations, so creating a
   * DM is idempotent (unique sparse index → never two 1:1 rooms for one pair).
   * Null for groups.
   */
  directKey: string | null;
  membersCount: number;
  // --- Denormalized last-message preview: the conversation list renders with
  //     zero message joins, and sorts on lastMessageAt.
  lastMessageId: Types.ObjectId | null;
  lastMessagePreview: string | null;
  lastMessageSenderId: Types.ObjectId | null;
  lastMessageAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const conversationSchema = new Schema<IConversation>(
  {
    type: { type: String, enum: ['direct', 'group'], required: true },
    title: { type: String, trim: true, maxlength: 120, default: null },
    avatarUrl: { type: String, default: null },
    avatarPublicId: { type: String, default: null },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    collaborationId: { type: Schema.Types.ObjectId, ref: 'Collaboration', default: null },
    directKey: { type: String, default: null },
    membersCount: { type: Number, default: 0, min: 0 },
    lastMessageId: { type: Schema.Types.ObjectId, ref: 'Message', default: null },
    lastMessagePreview: { type: String, maxlength: 300, default: null },
    lastMessageSenderId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    lastMessageAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// One direct room per user pair — sparse so groups (directKey: null) are exempt.
conversationSchema.index({ directKey: 1 }, { unique: true, sparse: true });
conversationSchema.index({ collaborationId: 1 });
conversationSchema.index({ lastMessageAt: -1 });

export type ConversationDocument = HydratedDocument<IConversation>;
export const ConversationModel = model<IConversation>('Conversation', conversationSchema);

/** Builds the canonical direct-conversation key from two user ids (order-independent). */
export function buildDirectKey(userIdA: string, userIdB: string): string {
  return [userIdA, userIdB].sort().join(':');
}
