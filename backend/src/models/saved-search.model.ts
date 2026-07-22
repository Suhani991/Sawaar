import { Schema, model, type HydratedDocument, type Types } from 'mongoose';
import type { SearchCategory } from '@models/search-history.model';

/** A user-named, re-runnable search — query + the structured filters that were active when they saved it. */
export interface ISavedSearch {
  userId: Types.ObjectId;
  name: string | null;
  category: SearchCategory;
  query: string | null;
  filters: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const savedSearchSchema = new Schema<ISavedSearch>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, maxlength: 100, default: null },
    category: {
      type: String,
      enum: ['all', 'designers', 'portfolios', 'jobs', 'posts', 'collaborations'],
      required: true,
    },
    query: { type: String, maxlength: 200, default: null },
    filters: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);

// "My saved searches" — cursor pagination on (createdAt, _id).
savedSearchSchema.index({ userId: 1, createdAt: -1, _id: -1 });

export type SavedSearchDocument = HydratedDocument<ISavedSearch>;
export const SavedSearchModel = model<ISavedSearch>('SavedSearch', savedSearchSchema);
