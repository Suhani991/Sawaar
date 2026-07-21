import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/**
 * Per-member read/delivery **high-water mark** — one row per (conversation,
 * user), NOT one per (message, user).
 *
 * This is the deliberate reconciliation of the spec's "MessageReadStatus"
 * entity with scale: a row per message per member is O(messages × members)
 * write amplification. The high-water mark makes every read-model query
 * derivable at O(members) cost instead:
 *   - unread count      = messages in conv with createdAt > lastReadAt
 *   - delivered (✓)     = lastDeliveredAt >= message.createdAt
 *   - seen (✓✓)         = lastReadAt      >= message.createdAt
 *   - "seen by" (group) = members whose lastReadAt >= message.createdAt
 */
export interface IMessageReadStatus {
  conversationId: Types.ObjectId;
  userId: Types.ObjectId;
  lastReadMessageId: Types.ObjectId | null;
  lastReadAt: Date | null;
  lastDeliveredMessageId: Types.ObjectId | null;
  lastDeliveredAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const messageReadStatusSchema = new Schema<IMessageReadStatus>(
  {
    conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    lastReadMessageId: { type: Schema.Types.ObjectId, ref: 'Message', default: null },
    lastReadAt: { type: Date, default: null },
    lastDeliveredMessageId: { type: Schema.Types.ObjectId, ref: 'Message', default: null },
    lastDeliveredAt: { type: Date, default: null },
  },
  { timestamps: true },
);

messageReadStatusSchema.index({ conversationId: 1, userId: 1 }, { unique: true });

export type MessageReadStatusDocument = HydratedDocument<IMessageReadStatus>;
export const MessageReadStatusModel = model<IMessageReadStatus>(
  'MessageReadStatus',
  messageReadStatusSchema,
);
