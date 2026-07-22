import { Types } from 'mongoose';
import type { ISearchHistoryRepository } from '@interfaces/search-history-repository.interface';
import { searchHistoryRepository } from '@repositories/search-history.repository';
import type { SearchHistoryDocument } from '@models/search-history.model';
import type { SearchCategory, SearchEntityType } from '@models/search-history.model';
import { normalizeCursorPagination, buildCursorPage } from '@utils/cursor-pagination';
import { ApiError } from '@utils/ApiError';
import { logger } from '@utils/logger';
import type { CursorPaginatedResult } from '@sawaar/shared';

export interface SearchHistoryEntryDto {
  id: string;
  type: 'search' | 'view';
  query: string | null;
  category: SearchCategory | null;
  entityType: SearchEntityType | null;
  entityId: string | null;
  resultCount: number | null;
  createdAt: Date;
}

function toDto(doc: SearchHistoryDocument): SearchHistoryEntryDto {
  return {
    id: doc.id as string,
    type: doc.type,
    query: doc.query,
    category: doc.category,
    entityType: doc.entityType,
    entityId: doc.entityId ? doc.entityId.toString() : null,
    resultCount: doc.resultCount,
    createdAt: doc.createdAt,
  };
}

/**
 * "Recently Searched" / "Recently Viewed" — a thin wrapper over
 * SearchHistoryRepository. Recording never throws back into the caller (a
 * search/view is the user-facing outcome; logging it is a side effect that
 * must not fail the request), mirroring NotificationService.notify's own
 * "swallow and log" contract.
 */
export class SearchHistoryService {
  constructor(private readonly historyRepo: ISearchHistoryRepository = searchHistoryRepository) {}

  recordSearch(userId: string, query: string, category: SearchCategory, resultCount: number): void {
    if (!query.trim()) {
      return;
    }
    void this.historyRepo
      .recordSearch({ userId: new Types.ObjectId(userId), query, category, resultCount })
      .catch((err: unknown) => {
        logger.error('SearchHistoryService.recordSearch failed', { userId, query, error: (err as Error).message });
      });
  }

  recordView(userId: string, entityType: SearchEntityType, entityId: string): void {
    void this.historyRepo
      .recordView({ userId: new Types.ObjectId(userId), entityType, entityId: new Types.ObjectId(entityId) })
      .catch((err: unknown) => {
        logger.error('SearchHistoryService.recordView failed', { userId, entityType, entityId, error: (err as Error).message });
      });
  }

  async listRecentSearches(
    userId: string,
    query: { cursor?: string; limit?: number },
  ): Promise<CursorPaginatedResult<SearchHistoryEntryDto>> {
    const { cursor, limit } = normalizeCursorPagination(query);
    const rows = await this.historyRepo.listRecentSearches(userId, cursor, limit + 1);
    const page = buildCursorPage(rows, limit, (row) => row.createdAt.getTime(), (row) => row.id as string);
    return { items: page.items.map(toDto), nextCursor: page.nextCursor, hasMore: page.hasMore };
  }

  async listRecentlyViewed(
    userId: string,
    query: { cursor?: string; limit?: number },
  ): Promise<CursorPaginatedResult<SearchHistoryEntryDto>> {
    const { cursor, limit } = normalizeCursorPagination(query);
    const rows = await this.historyRepo.listRecentlyViewed(userId, cursor, limit + 1);
    const page = buildCursorPage(rows, limit, (row) => row.createdAt.getTime(), (row) => row.id as string);
    return { items: page.items.map(toDto), nextCursor: page.nextCursor, hasMore: page.hasMore };
  }

  async deleteEntry(userId: string, id: string): Promise<void> {
    const removed = await this.historyRepo.deleteById(userId, id);
    if (!removed) {
      throw ApiError.notFound('History entry not found');
    }
  }

  async clearHistory(userId: string, type?: 'search' | 'view'): Promise<number> {
    return this.historyRepo.clearForUser(userId, type);
  }
}

export const searchHistoryService = new SearchHistoryService();
