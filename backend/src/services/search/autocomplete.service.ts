import type { SearchCategory } from '@models/search-history.model';
import { searchAnalyticsService, type SearchAnalyticsService } from '@services/search/search-analytics.service';
import {
  COLOR_VOCAB,
  FABRIC_VOCAB,
  FASHION_CATEGORY_VOCAB,
  GARMENT_TYPE_VOCAB,
  OCCASION_VOCAB,
  PATTERN_VOCAB,
  SEASON_VOCAB,
  STYLE_VOCAB,
} from '@services/search/vocab';

const MIN_PREFIX_LENGTH = 2;

export interface AutocompleteSuggestion {
  text: string;
  /** How many past searches this suggestion is based on — lets the UI show "put more weight on" ordering without a second round-trip. */
  count: number;
}

/**
 * Autocomplete is driven entirely by `SearchAnalytics` (real past searches),
 * not a live scan of every collection — cheap, and naturally biased toward
 * what people actually search for. "Suggested Filters" is the one piece
 * that's genuinely static: a curated vocab list per category (see vocab.ts),
 * since there's no per-category "distinct filter values" index worth
 * querying live for a list this small and this stable.
 */
export class AutocompleteService {
  constructor(private readonly analytics: SearchAnalyticsService = searchAnalyticsService) {}

  async suggest(prefix: string, limit = 8): Promise<AutocompleteSuggestion[]> {
    const trimmed = prefix.trim();
    if (trimmed.length < MIN_PREFIX_LENGTH) {
      return [];
    }
    const matches = await this.analytics.suggestByPrefix(trimmed, limit);
    return matches.map((m) => ({ text: m.query, count: m.count }));
  }

  suggestedFilters(category: SearchCategory): Record<string, string[]> {
    switch (category) {
      case 'portfolios':
        return {
          garmentType: GARMENT_TYPE_VOCAB,
          style: STYLE_VOCAB,
          fabric: FABRIC_VOCAB,
          color: COLOR_VOCAB,
          season: SEASON_VOCAB,
          occasion: OCCASION_VOCAB,
          pattern: PATTERN_VOCAB,
          fashionCategory: FASHION_CATEGORY_VOCAB,
        };
      case 'jobs':
        return {
          employmentType: ['full-time', 'part-time', 'freelance', 'internship'],
          experienceLevel: ['entry', 'mid', 'senior'],
        };
      case 'designers':
        return {
          availability: ['available', 'busy', 'not_available'],
        };
      case 'collaborations':
        return {
          projectType: ['personal', 'commercial', 'competition', 'student', 'other'],
        };
      default:
        return {};
    }
  }
}

export const autocompleteService = new AutocompleteService();
