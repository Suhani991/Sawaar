import { describe, it, expect, vi } from 'vitest';
import { AutocompleteService } from '@services/search/autocomplete.service';
import type { SearchAnalyticsService } from '@services/search/search-analytics.service';

function createMockAnalytics(overrides: Partial<SearchAnalyticsService> = {}): SearchAnalyticsService {
  return {
    recordQuery: vi.fn(),
    getPopular: vi.fn().mockResolvedValue([]),
    getTrending: vi.fn().mockResolvedValue([]),
    suggestByPrefix: vi.fn().mockResolvedValue([]),
    ...overrides,
  } as unknown as SearchAnalyticsService;
}

describe('AutocompleteService.suggest', () => {
  it('never queries for a prefix shorter than 2 characters', async () => {
    const analytics = createMockAnalytics();
    const service = new AutocompleteService(analytics);
    expect(await service.suggest('a')).toEqual([]);
    expect(analytics.suggestByPrefix).not.toHaveBeenCalled();
  });

  it('maps analytics rows into suggestions once the prefix is long enough', async () => {
    const analytics = createMockAnalytics({
      suggestByPrefix: vi.fn().mockResolvedValue([{ query: 'bridal gowns', count: 12 }]),
    });
    const service = new AutocompleteService(analytics);
    const result = await service.suggest('bri');
    expect(result).toEqual([{ text: 'bridal gowns', count: 12 }]);
  });
});

describe('AutocompleteService.suggestedFilters', () => {
  it('returns the full StyleSense-aligned filter set for portfolios', () => {
    const service = new AutocompleteService(createMockAnalytics());
    const filters = service.suggestedFilters('portfolios');
    expect(Object.keys(filters)).toEqual(
      expect.arrayContaining(['garmentType', 'style', 'fabric', 'color', 'season', 'occasion', 'pattern', 'fashionCategory']),
    );
    expect(filters.style).toContain('minimalist');
  });

  it('returns an empty object for a category with no curated filters', () => {
    const service = new AutocompleteService(createMockAnalytics());
    expect(service.suggestedFilters('posts')).toEqual({});
  });
});
