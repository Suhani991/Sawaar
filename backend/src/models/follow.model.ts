import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/** Per docs/BACKEND_SPEC.md § 1.9 — a directed follow edge between two users. */
export interface IFollow {
  followerId: Types.ObjectId;
  followingId: Types.ObjectId;
  createdAt: Date;
}

const followSchema = new Schema<IFollow>(
  {
    followerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    followingId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

// Prevents duplicate follows and makes follow/unfollow an idempotent toggle.
followSchema.index({ followerId: 1, followingId: 1 }, { unique: true });
followSchema.index({ followingId: 1 }); // "my followers"
followSchema.index({ followerId: 1 }); // "who I follow" — feeds the following-feed query

export type FollowDocument = HydratedDocument<IFollow>;
export const FollowModel = model<IFollow>('Follow', followSchema);
