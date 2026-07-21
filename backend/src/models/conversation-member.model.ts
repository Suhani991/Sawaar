import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/**
 * Membership row + the per-user conversation state that cannot live on the
 * shared Conversation: mute/pin/archive are personal, and group role is
 * per-member. Read/delivery high-water marks live in MessageReadStatus, not
 * here, so a read-receipt write doesn't touch the membership/prefs row.
 */
export type ConversationMemberRole = 'owner' | 'admin' | 'member';

export const GROUP_MANAGER_ROLES: ConversationMemberRole[] = ['owner', 'admin'];

export interface IConversationMember {
  conversationId: Types.ObjectId;
  userId: Types.ObjectId;
  role: ConversationMemberRole;
  isPinned: boolean;
  isArchived: boolean;
  isMuted: boolean;
  joinedAt: Date;
  /** Set when a member leaves a group — the row is kept for message attribution/history. */
  leftAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const conversationMemberSchema = new Schema<IConversationMember>(
  {
    conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['owner', 'admin', 'member'], default: 'member' },
    isPinned: { type: Boolean, default: false },
    isArchived: { type: Boolean, default: false },
    isMuted: { type: Boolean, default: false },
    joinedAt: { type: Date, default: () => new Date() },
    leftAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// One membership per user per conversation.
conversationMemberSchema.index({ conversationId: 1, userId: 1 }, { unique: true });
// "My conversations" listing — active (not left), optionally filtered by archived.
conversationMemberSchema.index({ userId: 1, leftAt: 1, isArchived: 1 });

export type ConversationMemberDocument = HydratedDocument<IConversationMember>;
export const ConversationMemberModel = model<IConversationMember>(
  'ConversationMember',
  conversationMemberSchema,
);
