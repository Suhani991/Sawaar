import { SavedSearchModel, type SavedSearchDocument } from '@models/saved-search.model';
import type { CreateSavedSearchInput, ISavedSearchRepository } from '@interfaces/saved-search-repository.interface';
import { cursorFilterDesc, type CursorPayload } from '@utils/cursor-pagination';

export class SavedSearchRepository implements ISavedSearchRepository {
  async create(input: CreateSavedSearchInput): Promise<SavedSearchDocument> {
    return SavedSearchModel.create(input);
  }

  async findById(id: string): Promise<SavedSearchDocument | null> {
    return SavedSearchModel.findById(id);
  }

  async listForUser(userId: string, cursor: CursorPayload | null, fetchLimit: number): Promise<SavedSearchDocument[]> {
    const query = { userId, ...cursorFilterDesc(cursor, 'createdAt', (v) => new Date(v)) };
    return SavedSearchModel.find(query).sort({ createdAt: -1, _id: -1 }).limit(fetchLimit);
  }

  async deleteForUser(userId: string, id: string): Promise<boolean> {
    const result = await SavedSearchModel.deleteOne({ _id: id, userId });
    return result.deletedCount > 0;
  }
}

export const savedSearchRepository = new SavedSearchRepository();
