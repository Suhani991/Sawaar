import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/**
 * A file shared in a message (image / video / raw document, plus mood boards,
 * sketches, portfolio files — all just Cloudinary assets). `conversationId` is
 * denormalized from the parent message so "search shared files" scopes to a
 * conversation with one indexed query instead of joining through messages.
 */
export type MessageAttachmentType = 'image' | 'video' | 'raw';

export interface IMessageAttachment {
  messageId: Types.ObjectId;
  conversationId: Types.ObjectId;
  uploaderId: Types.ObjectId;
  type: MessageAttachmentType;
  url: string;
  publicId: string;
  filename: string;
  bytes: number | null;
  width: number | null;
  height: number | null;
  createdAt: Date;
  updatedAt: Date;
}

const messageAttachmentSchema = new Schema<IMessageAttachment>(
  {
    messageId: { type: Schema.Types.ObjectId, ref: 'Message', required: true },
    conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true },
    uploaderId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['image', 'video', 'raw'], required: true },
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    filename: { type: String, required: true, maxlength: 300 },
    bytes: { type: Number, default: null },
    width: { type: Number, default: null },
    height: { type: Number, default: null },
  },
  { timestamps: true },
);

messageAttachmentSchema.index({ messageId: 1 });
// "Search shared files" within a conversation, newest first.
messageAttachmentSchema.index({ conversationId: 1, createdAt: -1 });

export type MessageAttachmentDocument = HydratedDocument<IMessageAttachment>;
export const MessageAttachmentModel = model<IMessageAttachment>(
  'MessageAttachment',
  messageAttachmentSchema,
);
