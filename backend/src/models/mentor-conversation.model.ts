import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/**
 * A Style Mentor chat thread. The turns themselves live in MentorHistory
 * (referenced, not embedded) — the same "summary here, detail referenced" split
 * used across the schema, so listing a designer's threads never drags along
 * every message in them.
 */
export interface IMentorConversation {
  ownerId: Types.ObjectId;
  title: string;
  messageCount: number;
  lastMessageAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const mentorConversationSchema = new Schema<IMentorConversation>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    messageCount: { type: Number, default: 0, min: 0 },
    lastMessageAt: { type: Date, required: true },
  },
  { timestamps: true },
);

mentorConversationSchema.index({ ownerId: 1, lastMessageAt: -1 });

export type MentorConversationDocument = HydratedDocument<IMentorConversation>;
export const MentorConversationModel = model<IMentorConversation>(
  'MentorConversation',
  mentorConversationSchema,
);
