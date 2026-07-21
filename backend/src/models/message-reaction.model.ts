import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/**
 * One row per (message, user, emoji). Referenced rather than embedded on the
 * message so a reaction toggle is a single-document write that never rewrites
 * the message, and "who reacted with what" is a cheap indexed lookup.
 */
export interface IMessageReaction {
  messageId: Types.ObjectId;
  conversationId: Types.ObjectId;
  userId: Types.ObjectId;
  emoji: string;
  createdAt: Date;
  updatedAt: Date;
}

const messageReactionSchema = new Schema<IMessageReaction>(
  {
    messageId: { type: Schema.Types.ObjectId, ref: 'Message', required: true },
    conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    emoji: { type: String, required: true, maxlength: 16 },
  },
  { timestamps: true },
);

// A user can't apply the same emoji twice to one message — toggle is idempotent.
messageReactionSchema.index({ messageId: 1, userId: 1, emoji: 1 }, { unique: true });
messageReactionSchema.index({ messageId: 1 });

export type MessageReactionDocument = HydratedDocument<IMessageReaction>;
export const MessageReactionModel = model<IMessageReaction>('MessageReaction', messageReactionSchema);
