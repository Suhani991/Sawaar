/**
 * TrendPulse's curated, versioned trend reference set — the "trend truth" the
 * scoring engine measures a portfolio against. Per docs/BACKEND_SPEC.md § 4.2
 * this is a deliberately curated, admin-editable artifact rather than a live
 * scrape: deterministic, reproducible, offline-demoable, and legally clean.
 *
 * Every element carries a `weight` ∈ [0,1] — "how hot is this right now" — so
 * matching a red-hot trend earns more than matching a fading one. The engine
 * multiplies overlap by this weight, which is how "current trend weight" (a
 * Sprint 7 scoring requirement) enters the math.
 *
 * `version` is stamped onto every TrendScore/TrendHistory document so a score
 * is always traceable to exactly which reference set produced it. Bump it
 * (and add a new entry) whenever the curated set changes — never mutate an
 * existing version in place, so historical scores stay explainable.
 */
export interface TrendElement {
  /** Normalized, lowercase label matched against StyleSense tags. */
  label: string;
  /** 0-1 — how strongly this element is trending in the current cycle. */
  weight: number;
}

export interface TrendDimension {
  styles: TrendElement[];
  colors: TrendElement[];
  garmentTypes: TrendElement[];
  fabrics: TrendElement[];
  patterns: TrendElement[];
  occasions: TrendElement[];
}

export interface TrendReferenceSet {
  version: string;
  /** Human label for the cycle this set represents (shown in the UI). */
  season: string;
  /** Seasons the current cycle emphasizes — feeds the season-relevance factor. */
  currentSeasons: string[];
  dimensions: TrendDimension;
}

/**
 * v2025.1 — "Quiet Luxury / Elevated Minimalism" cycle.
 * Curated for the SAWAAR demo; an admin can supersede it via a new version in
 * the TrendDataset collection (this file is the seed / built-in fallback).
 */
export const TREND_REFERENCE_V1: TrendReferenceSet = {
  version: 'v2025.1',
  season: 'Quiet Luxury / Elevated Minimalism',
  currentSeasons: ['spring', 'summer', 'all-season'],
  dimensions: {
    styles: [
      { label: 'minimalist', weight: 0.95 },
      { label: 'quiet luxury', weight: 0.95 },
      { label: 'elevated basics', weight: 0.85 },
      { label: 'streetwear', weight: 0.7 },
      { label: 'old money', weight: 0.8 },
      { label: 'coastal', weight: 0.65 },
      { label: 'bohemian', weight: 0.55 },
      { label: 'avant-garde', weight: 0.5 },
      { label: 'utility', weight: 0.6 },
      { label: 'romantic', weight: 0.5 },
    ],
    colors: [
      { label: 'ivory', weight: 0.9 },
      { label: 'cream', weight: 0.9 },
      { label: 'beige', weight: 0.85 },
      { label: 'taupe', weight: 0.8 },
      { label: 'charcoal', weight: 0.75 },
      { label: 'black', weight: 0.7 },
      { label: 'sage', weight: 0.7 },
      { label: 'butter yellow', weight: 0.8 },
      { label: 'chocolate brown', weight: 0.75 },
      { label: 'navy', weight: 0.65 },
      { label: 'terracotta', weight: 0.6 },
    ],
    garmentTypes: [
      { label: 'tailored trousers', weight: 0.85 },
      { label: 'oversized blazer', weight: 0.9 },
      { label: 'slip dress', weight: 0.75 },
      { label: 'knit sweater', weight: 0.7 },
      { label: 'trench coat', weight: 0.8 },
      { label: 'wide-leg trousers', weight: 0.8 },
      { label: 'maxi skirt', weight: 0.7 },
      { label: 'shirt dress', weight: 0.65 },
      { label: 'waistcoat', weight: 0.75 },
      { label: 'relaxed suit', weight: 0.85 },
    ],
    fabrics: [
      { label: 'linen', weight: 0.9 },
      { label: 'silk', weight: 0.8 },
      { label: 'wool', weight: 0.75 },
      { label: 'cotton', weight: 0.7 },
      { label: 'cashmere', weight: 0.85 },
      { label: 'organic cotton', weight: 0.8 },
      { label: 'recycled polyester', weight: 0.7 },
      { label: 'leather', weight: 0.6 },
      { label: 'denim', weight: 0.65 },
      { label: 'tencel', weight: 0.75 },
    ],
    patterns: [
      { label: 'solid', weight: 0.85 },
      { label: 'monochrome', weight: 0.85 },
      { label: 'pinstripe', weight: 0.7 },
      { label: 'botanical', weight: 0.7 },
      { label: 'subtle check', weight: 0.65 },
      { label: 'tonal', weight: 0.8 },
      { label: 'abstract', weight: 0.55 },
      { label: 'floral', weight: 0.5 },
    ],
    occasions: [
      { label: 'workwear', weight: 0.85 },
      { label: 'casual', weight: 0.8 },
      { label: 'evening', weight: 0.7 },
      { label: 'resort', weight: 0.75 },
      { label: 'formal', weight: 0.65 },
      { label: 'athleisure', weight: 0.6 },
    ],
  },
};

/** All built-in reference sets, newest last. The active one is the last entry. */
export const TREND_REFERENCE_SETS: TrendReferenceSet[] = [TREND_REFERENCE_V1];

export const ACTIVE_TREND_REFERENCE = TREND_REFERENCE_SETS[TREND_REFERENCE_SETS.length - 1];
