import { Types } from 'mongoose';
import type { ISavedSearchRepository } from '@interfaces/saved-search-repository.interface';
import { savedSearchRepository } from '@repositories/saved-search.repository';
import type { SavedSearchDocument } from '@models/saved-search.model';
import type { SearchCategory } from '@models/search-history.model';
import { normalizeCursorPagination, buildCursorPage } from '@utils/cursor-pagination';
import { ApiError } from '@utils/ApiError';
import type { CursorPaginatedResult } from '@sawaar/shared';

export interface SavedSearchDto {
  id: string;
  name: string | null;
  category: SearchCategory;
  query: string | null;
  filters: Record<string, unknown>;
  createdAt: Date;
}

function toDto(doc: SavedSearchDocument): SavedSearchDto {
  return {
    id: doc.id as string,
    name: doc.name,
    category: doc.category,
    query: doc.query,
    filters: doc.filters,
    createdAt: doc.createdAt,
  };
}

export interface CreateSavedSearchDto {
  name?: string;
  category: SearchCategory;
  query?: string;
  filters?: Record<string, unknown>;
}

export class SavedSearchService {
  constructor(private readonly savedSearchRepo: ISavedSearchRepository = savedSearchRepository) {}

  async save(userId: string, dto: CreateSavedSearchDto): Promise<SavedSearchDto> {
    const created = await this.savedSearchRepo.create({
      userId: new Types.ObjectId(userId),
      name: dto.name ?? null,
      category: dto.category,
      query: dto.query ?? null,
      filters: dto.filters ?? {},
    });
    return toDto(created);
  }

  async list(userId: string, query: { cursor?: string; limit?: number }): Promise<CursorPaginatedResult<SavedSearchDto>> {
    const { cursor, limit } = normalizeCursorPagination(query);
    const rows = await this.savedSearchRepo.listForUser(userId, cursor, limit + 1);
    const page = buildCursorPage(rows, limit, (row) => row.createdAt.getTime(), (row) => row.id as string);
    return { items: page.items.map(toDto), nextCursor: page.nextCursor, hasMore: page.hasMore };
  }

  async delete(userId: string, id: string): Promise<void> {
    const removed = await this.savedSearchRepo.deleteForUser(userId, id);
    if (!removed) {
      throw ApiError.notFound('Saved search not found');
    }
  }
}

export const savedSearchService = new SavedSearchService();
