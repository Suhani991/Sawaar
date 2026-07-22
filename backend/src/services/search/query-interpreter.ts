import { escapeRegex } from '@utils/text';
import type { SearchCategory } from '@models/search-history.model';
import {
  CITY_VOCAB,
  COLOR_VOCAB,
  DESIGNER_ROLE_VOCAB,
  FABRIC_VOCAB,
  FASHION_CATEGORY_VOCAB,
  GARMENT_TYPE_VOCAB,
  OCCASION_VOCAB,
  PATTERN_VOCAB,
  SEASON_VOCAB,
  STYLE_VOCAB,
} from '@services/search/vocab';

/**
 * The "AI Search" workflow: turns a free-text query like "minimalist beige
 * bridal gowns" into structured filters against StyleSense's already-indexed
 * fields, without a live embedding/vector search (no such infra exists in
 * this stack) or a paid AI call per keystroke. Every match is drawn from a
 * fixed, explainable vocabulary (see vocab.ts) — `matchedTerms` is exactly
 * what makes the result explainable to the user ("matched: minimalist
 * (style), beige (color), bridal (occasion), gown (garment type)").
 *
 * Whatever isn't recognized falls through to `remainingQuery`, which the
 * caller still runs as a plain `$text` search — so an unrecognized brand
 * name or designer name in the query is never silently dropped.
 */
export type InterpretedField =
  | 'garmentType'
  | 'style'
  | 'fabric'
  | 'color'
  | 'occasion'
  | 'season'
  | 'pattern'
  | 'fashionCategory'
  | 'city'
  | 'category';

export interface InterpretedFilters {
  garmentType?: string;
  style?: string;
  fabric?: string;
  color?: string;
  occasion?: string;
  season?: string;
  pattern?: string;
  fashionCategory?: string;
  city?: string;
}

export interface MatchedTerm {
  term: string;
  field: InterpretedField;
}

export interface InterpretedQuery {
  filters: InterpretedFilters;
  matchedTerms: MatchedTerm[];
  /** Set when the query itself implies "find people" (e.g. "illustrators in Delhi") rather than content. */
  suggestedCategory: SearchCategory | null;
  /** Whatever wasn't recognized — still worth a `$text` search (a brand name, a designer's name, ...). */
  remainingQuery: string;
}

const CATEGORY_MATCHERS: Array<{ field: keyof InterpretedFilters; vocab: string[] }> = [
  { field: 'occasion', vocab: OCCASION_VOCAB },
  { field: 'garmentType', vocab: GARMENT_TYPE_VOCAB },
  { field: 'style', vocab: STYLE_VOCAB },
  { field: 'fabric', vocab: FABRIC_VOCAB },
  { field: 'color', vocab: COLOR_VOCAB },
  { field: 'season', vocab: SEASON_VOCAB },
  { field: 'pattern', vocab: PATTERN_VOCAB },
  { field: 'fashionCategory', vocab: FASHION_CATEGORY_VOCAB },
];

/** Finds the first (longest-first, so multi-word phrases win over their component words) vocab hit in `text`, and returns the text with that phrase blanked out. */
function findAndStrip(text: string, vocab: string[]): { match: string | null; text: string } {
  const longestFirst = [...vocab].sort((a, b) => b.length - a.length);
  for (const term of longestFirst) {
    const pattern = new RegExp(`\\b${escapeRegex(term)}\\b`, 'i');
    if (pattern.test(text)) {
      return { match: term.toLowerCase(), text: text.replace(pattern, ' ') };
    }
  }
  return { match: null, text };
}

export function interpretQuery(raw: string): InterpretedQuery {
  let working = ` ${raw.toLowerCase().trim()} `;
  const filters: InterpretedFilters = {};
  const matchedTerms: MatchedTerm[] = [];

  for (const { field, vocab } of CATEGORY_MATCHERS) {
    const { match, text } = findAndStrip(working, vocab);
    if (match) {
      filters[field] = match;
      matchedTerms.push({ term: match, field });
      working = text;
    }
  }

  const cityResult = findAndStrip(working, CITY_VOCAB);
  if (cityResult.match) {
    filters.city = cityResult.match;
    matchedTerms.push({ term: cityResult.match, field: 'city' });
    working = cityResult.text.replace(/\bin\b/gi, ' ');
  }

  let suggestedCategory: SearchCategory | null = null;
  const roleResult = findAndStrip(working, DESIGNER_ROLE_VOCAB);
  if (roleResult.match) {
    suggestedCategory = 'designers';
    matchedTerms.push({ term: roleResult.match, field: 'category' });
    working = roleResult.text;
  }

  const remainingQuery = working.replace(/\s+/g, ' ').trim();
  return { filters, matchedTerms, suggestedCategory, remainingQuery };
}
