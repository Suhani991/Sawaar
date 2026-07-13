import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/**
 * One completed turn of a Style Mentor conversation — the prompt the designer
 * sent and the response the mentor gave, stored together (a mentor reply always
 * answers exactly one prompt, so a turn-pair is the natural unit and halves the
 * document count versus one row per message).
 *
 * `ownerId` is denormalized from the conversation (the same pattern as
 * PortfolioMedia.ownerId) so a turn always carries its owner — but note that
 * authorization actually flows through the *conversation*, so this field is not
 * indexed: nothing queries history by owner alone, and an index nothing reads is
 * pure write cost. Add one the day a "delete all my data" sweep needs it.
 */
export interface IMentorHistory {
  conversationId: Types.ObjectId;
  ownerId: Types.ObjectId;
  prompt: string;
  response: string;
  provider: string;
  createdAt: Date;
  updatedAt: Date;
}

const mentorHistorySchema = new Schema<IMentorHistory>(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: 'MentorConversation',
      required: true,
    },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    prompt: { type: String, required: true, maxlength: 4000 },
    response: { type: String, required: true, maxlength: 8000 },
    provider: { type: String, required: true, default: 'gemini' },
  },
  { timestamps: true },
);

// Serves both the chronological transcript and the newest-first prompt window.
mentorHistorySchema.index({ conversationId: 1, createdAt: 1 });

export type MentorHistoryDocument = HydratedDocument<IMentorHistory>;
export const MentorHistoryModel = model<IMentorHistory>('MentorHistory', mentorHistorySchema);
