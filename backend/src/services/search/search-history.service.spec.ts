import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { SearchHistoryService } from '@services/search/search-history.service';
import type { ISearchHistoryRepository } from '@interfaces/search-history-repository.interface';
import type { SearchHistoryDocument } from '@models/search-history.model';

function fakeEntry(overrides: Partial<SearchHistoryDocument> = {}): SearchHistoryDocument {
  return {
    id: new Types.ObjectId().toString(),
    type: 'search',
    query: 'bridal gowns',
    category: 'portfolios',
    entityType: null,
    entityId: null,
    resultCount: 4,
    createdAt: new Date(),
    ...overrides,
  } as unknown as SearchHistoryDocument;
}

function createMockRepo(overrides: Partial<ISearchHistoryRepository> = {}): ISearchHistoryRepository {
  return {
    recordSearch: vi.fn().mockResolvedValue(fakeEntry()),
    recordView: vi.fn().mockResolvedValue(fakeEntry({ type: 'view' })),
    listRecentSearches: vi.fn().mockResolvedValue([]),
    listRecentlyViewed: vi.fn().mockResolvedValue([]),
    deleteById: vi.fn().mockResolvedValue(true),
    clearForUser: vi.fn().mockResolvedValue(0),
    countViewsByViewerRole: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
}

describe('SearchHistoryService', () => {
  it('never records a blank query', () => {
    const repo = createMockRepo();
    const service = new SearchHistoryService(repo);
    service.recordSearch(new Types.ObjectId().toString(), '   ', 'all', 0);
    expect(repo.recordSearch).not.toHaveBeenCalled();
  });

  it('swallows a repository failure instead of throwing back into the caller', async () => {
    const repo = createMockRepo({ recordSearch: vi.fn().mockRejectedValue(new Error('db down')) });
    const service = new SearchHistoryService(repo);
    expect(() => service.recordSearch(new Types.ObjectId().toString(), 'bridal', 'portfolios', 3)).not.toThrow();
    // allow the fire-and-forget promise's rejection handler to run
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  it('deleteEntry throws a 404 when nothing was removed', async () => {
    const repo = createMockRepo({ deleteById: vi.fn().mockResolvedValue(false) });
    const service = new SearchHistoryService(repo);
    await expect(service.deleteEntry(new Types.ObjectId().toString(), 'entry-1')).rejects.toMatchObject({ statusCode: 404 });
  });

  it('listRecentSearches paginates via the shared cursor helper', async () => {
    const repo = createMockRepo({ listRecentSearches: vi.fn().mockResolvedValue([fakeEntry()]) });
    const service = new SearchHistoryService(repo);
    const result = await service.listRecentSearches(new Types.ObjectId().toString(), {});
    expect(result.items).toHaveLength(1);
    expect(result.hasMore).toBe(false);
  });
});
