import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/**
 * A single message. Attachments and reactions are their own referenced
 * collections (independent lifecycle + so "search shared files" is an indexed
 * query, not an embedded-array scan). Shares (portfolio/job/project/AI
 * analysis) carry a denormalized `sharePreview` snapshot so they render
 * without a live join and survive the source being edited or deleted.
 */
export type MessageType = 'text' | 'image' | 'video' | 'document' | 'share';

/** What a `share` message points at — a snapshot, not a live reference. */
export type SharePreviewKind = 'portfolio' | 'job' | 'collaboration' | 'ai_analysis';

export interface ISharePreview {
  kind: SharePreviewKind;
  refId: string;
  title: string;
  subtitle: string | null;
  imageUrl: string | null;
}

export interface IMessage {
  conversationId: Types.ObjectId;
  senderId: Types.ObjectId;
  type: MessageType;
  /** Body text, or the caption on an attachment/share message. Null-safe. */
  text: string | null;
  sharePreview: ISharePreview | null;
  /** Message this one replies to (threaded reply) — null otherwise. */
  replyToId: Types.ObjectId | null;
  /** Original message this was forwarded from — null otherwise. */
  forwardedFromId: Types.ObjectId | null;
  isEdited: boolean;
  editedAt: Date | null;
  /** Soft delete — the row stays so history/threads don't break; body is cleared. */
  isDeleted: boolean;
  deletedAt: Date | null;
  attachmentsCount: number;
  reactionsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const sharePreviewSchema = new Schema<ISharePreview>(
  {
    kind: { type: String, enum: ['portfolio', 'job', 'collaboration', 'ai_analysis'], required: true },
    refId: { type: String, required: true },
    title: { type: String, required: true, maxlength: 200 },
    subtitle: { type: String, maxlength: 300, default: null },
    imageUrl: { type: String, default: null },
  },
  { _id: false },
);

const messageSchema = new Schema<IMessage>(
  {
    conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true },
    senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['text', 'image', 'video', 'document', 'share'], default: 'text' },
    text: { type: String, maxlength: 5000, default: null },
    sharePreview: { type: sharePreviewSchema, default: null },
    replyToId: { type: Schema.Types.ObjectId, ref: 'Message', default: null },
    forwardedFromId: { type: Schema.Types.ObjectId, ref: 'Message', default: null },
    isEdited: { type: Boolean, default: false },
    editedAt: { type: Date, default: null },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
    attachmentsCount: { type: Number, default: 0, min: 0 },
    reactionsCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

// Message history within a conversation — cursor pagination on (createdAt, _id).
messageSchema.index({ conversationId: 1, createdAt: -1, _id: -1 });
// Full-text search across message bodies ("search messages").
messageSchema.index({ text: 'text' });

export type MessageDocument = HydratedDocument<IMessage>;
export const MessageModel = model<IMessage>('Message', messageSchema);
