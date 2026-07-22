import { Types } from 'mongoose';
import { SearchHistoryModel, type SearchHistoryDocument, type SearchEntityType } from '@models/search-history.model';
import type {
  ISearchHistoryRepository,
  RecordSearchInput,
  RecordViewInput,
} from '@interfaces/search-history-repository.interface';
import { cursorFilterDesc, type CursorPayload } from '@utils/cursor-pagination';

export class SearchHistoryRepository implements ISearchHistoryRepository {
  async recordSearch(input: RecordSearchInput): Promise<SearchHistoryDocument> {
    return SearchHistoryModel.create({
      userId: input.userId,
      type: 'search',
      query: input.query,
      category: input.category,
      resultCount: input.resultCount,
    });
  }

  async recordView(input: RecordViewInput): Promise<SearchHistoryDocument> {
    return SearchHistoryModel.create({
      userId: input.userId,
      type: 'view',
      entityType: input.entityType,
      entityId: input.entityId,
    });
  }

  async listRecentSearches(
    userId: string,
    cursor: CursorPayload | null,
    fetchLimit: number,
  ): Promise<SearchHistoryDocument[]> {
    const query = {
      userId,
      type: 'search',
      ...cursorFilterDesc(cursor, 'createdAt', (v) => new Date(v)),
    };
    return SearchHistoryModel.find(query).sort({ createdAt: -1, _id: -1 }).limit(fetchLimit);
  }

  async listRecentlyViewed(
    userId: string,
    cursor: CursorPayload | null,
    fetchLimit: number,
  ): Promise<SearchHistoryDocument[]> {
    const query = {
      userId,
      type: 'view',
      ...cursorFilterDesc(cursor, 'createdAt', (v) => new Date(v)),
    };
    return SearchHistoryModel.find(query).sort({ createdAt: -1, _id: -1 }).limit(fetchLimit);
  }

  async deleteById(userId: string, id: string): Promise<boolean> {
    const result = await SearchHistoryModel.deleteOne({ _id: id, userId });
    return result.deletedCount > 0;
  }

  async clearForUser(userId: string, type?: 'search' | 'view'): Promise<number> {
    const query: Record<string, unknown> = { userId };
    if (type) {
      query.type = type;
    }
    const result = await SearchHistoryModel.deleteMany(query);
    return result.deletedCount;
  }

  async countViewsByViewerRole(entityType: SearchEntityType, entityId: string, viewerRole: string): Promise<number> {
    const rows = await SearchHistoryModel.aggregate<{ count: number }>([
      { $match: { type: 'view', entityType, entityId: new Types.ObjectId(entityId) } },
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          as: 'viewer',
        },
      },
      { $unwind: '$viewer' },
      { $match: { 'viewer.role': viewerRole } },
      { $count: 'count' },
    ]);
    return rows[0]?.count ?? 0;
  }
}

export const searchHistoryRepository = new SearchHistoryRepository();
