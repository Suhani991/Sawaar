import type { Types } from 'mongoose';
import type { SavedSearchDocument } from '@models/saved-search.model';
import type { SearchCategory } from '@models/search-history.model';
import type { CursorPayload } from '@utils/cursor-pagination';

export interface CreateSavedSearchInput {
  userId: Types.ObjectId;
  name: string | null;
  category: SearchCategory;
  query: string | null;
  filters: Record<string, unknown>;
}

export interface ISavedSearchRepository {
  create(input: CreateSavedSearchInput): Promise<SavedSearchDocument>;
  findById(id: string): Promise<SavedSearchDocument | null>;
  listForUser(userId: string, cursor: CursorPayload | null, fetchLimit: number): Promise<SavedSearchDocument[]>;
  deleteForUser(userId: string, id: string): Promise<boolean>;
}
