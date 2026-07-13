import { describe, it, expect } from 'vitest';
import { TREND_FACTOR_WEIGHTS } from '@sawaar/shared';
import { computeTrendScore, trendBand, type PortfolioSignals } from '@services/trendpulse/scoring';
import { TREND_REFERENCE_V1 } from '@services/ai/trendpulse/trend-reference-data';

describe('TREND_FACTOR_WEIGHTS', () => {
  it('sums to exactly 100 — the invariant the whole 0-100 score depends on', () => {
    const total = Object.values(TREND_FACTOR_WEIGHTS).reduce((sum, w) => sum + w, 0);
    expect(total).toBe(100);
  });
});

function signal(label: string, count = 1) {
  return { label, count };
}

function emptySignals(overrides: Partial<PortfolioSignals> = {}): PortfolioSignals {
  return {
    styles: [],
    colors: [],
    garmentTypes: [],
    fabrics: [],
    patterns: [],
    occasions: [],
    seasons: [],
    categories: [],
    totalImages: 0,
    projectCount: 0,
    ...overrides,
  };
}

/** A portfolio dominated by the hottest v2025.1 trends. */
function onTrendSignals(): PortfolioSignals {
  return {
    styles: [signal('minimalist', 5), signal('quiet luxury', 3)],
    colors: [signal('ivory', 4), signal('beige', 3), signal('cream', 2)],
    garmentTypes: [signal('oversized blazer', 4), signal('tailored trousers', 3)],
    fabrics: [signal('linen', 5), signal('cashmere', 2)],
    patterns: [signal('solid', 4), signal('monochrome', 3)],
    occasions: [signal('workwear', 4), signal('casual', 3)],
    seasons: [signal('spring', 4), signal('summer', 3)],
    categories: [signal('outerwear', 4), signal('tailoring', 3)],
    totalImages: 8,
    projectCount: 3,
  };
}

describe('computeTrendScore', () => {
  it('scores a strongly on-trend portfolio highly', () => {
    const result = computeTrendScore(onTrendSignals(), TREND_REFERENCE_V1);
    expect(result.deterministicScore).toBeGreaterThanOrEqual(75);
    expect(trendBand(result.deterministicScore)).toBe('strong');
  });

  it('scores an off-trend portfolio low', () => {
    const offTrend = emptySignals({
      styles: [signal('grunge', 5)],
      colors: [signal('neon green', 4), signal('hot pink', 3)],
      garmentTypes: [signal('cargo shorts', 4)],
      fabrics: [signal('pvc', 3)],
      patterns: [signal('camo', 3)],
      occasions: [signal('festival', 2)],
      seasons: [signal('winter', 4)],
      categories: [signal('activewear', 3)],
      totalImages: 5,
      projectCount: 2,
    });
    const result = computeTrendScore(offTrend, TREND_REFERENCE_V1);
    expect(result.deterministicScore).toBeLessThan(40);
  });

  it('is case-insensitive when matching portfolio elements to trends', () => {
    const upper = emptySignals({
      styles: [signal('MINIMALIST', 3)],
      colors: [signal('Ivory', 3)],
      fabrics: [signal('LINEN', 3)],
      totalImages: 3,
      projectCount: 1,
    });
    const result = computeTrendScore(upper, TREND_REFERENCE_V1);
    expect(result.breakdown.style).toBeGreaterThan(0);
    expect(result.breakdown.color).toBeGreaterThan(0);
    expect(result.breakdown.fabric).toBeGreaterThan(0);
  });

  it('weights prevalence: a fading element in every image drags the score more than a hot one in a single image', () => {
    const hotButRare = emptySignals({
      styles: [signal('minimalist', 1), signal('bohemian', 9)],
      totalImages: 10,
      projectCount: 1,
    });
    const hotAndCommon = emptySignals({
      styles: [signal('minimalist', 9), signal('bohemian', 1)],
      totalImages: 10,
      projectCount: 1,
    });
    const rare = computeTrendScore(hotButRare, TREND_REFERENCE_V1);
    const common = computeTrendScore(hotAndCommon, TREND_REFERENCE_V1);
    expect(common.breakdown.style).toBeGreaterThan(rare.breakdown.style);
  });

  it('lists on-trend elements as strengths sorted by trend weight', () => {
    const result = computeTrendScore(onTrendSignals(), TREND_REFERENCE_V1);
    expect(result.strengths.length).toBeGreaterThan(0);
    for (let i = 1; i < result.strengths.length; i++) {
      expect(result.strengths[i - 1].trendWeight).toBeGreaterThanOrEqual(
        result.strengths[i].trendWeight,
      );
    }
    expect(result.strengths.some((s) => s.label.toLowerCase() === 'minimalist')).toBe(true);
  });

  it('lists present-but-not-trending elements as weaknesses', () => {
    const mixed = emptySignals({
      styles: [signal('minimalist', 3), signal('grunge', 3)],
      totalImages: 6,
      projectCount: 1,
    });
    const result = computeTrendScore(mixed, TREND_REFERENCE_V1);
    expect(result.weaknesses.some((w) => w.label.toLowerCase() === 'grunge')).toBe(true);
  });

  it('surfaces high-weight missing trends for recommendations', () => {
    const sparse = emptySignals({
      styles: [signal('minimalist', 3)],
      fabrics: [signal('denim', 3)], // denim is present but linen/cashmere (high weight) are missing
      totalImages: 3,
      projectCount: 1,
    });
    const result = computeTrendScore(sparse, TREND_REFERENCE_V1);
    expect(result.missingTrends.some((m) => m.label.toLowerCase() === 'linen')).toBe(true);
  });

  it('builds distributions as percentages summing to ~100 for the dominant slices', () => {
    const result = computeTrendScore(onTrendSignals(), TREND_REFERENCE_V1);
    expect(result.colorDistribution.length).toBeGreaterThan(0);
    const totalPct = result.colorDistribution.reduce((sum, s) => sum + s.percentage, 0);
    expect(totalPct).toBeGreaterThan(90);
    expect(totalPct).toBeLessThanOrEqual(101); // rounding tolerance
  });

  it('rewards seasonal alignment with the current cycle', () => {
    const inSeason = emptySignals({
      seasons: [signal('spring', 5), signal('summer', 5)],
      totalImages: 10,
      projectCount: 1,
    });
    const outOfSeason = emptySignals({
      seasons: [signal('winter', 10)],
      totalImages: 10,
      projectCount: 1,
    });
    expect(computeTrendScore(inSeason, TREND_REFERENCE_V1).breakdown.season).toBeGreaterThan(
      computeTrendScore(outOfSeason, TREND_REFERENCE_V1).breakdown.season,
    );
  });

  it('gives a diverse portfolio more diversity credit than a one-note one', () => {
    const diverse = onTrendSignals();
    const oneNote = emptySignals({
      styles: [signal('minimalist', 10)],
      colors: [signal('ivory', 10)],
      totalImages: 10,
      projectCount: 1,
    });
    expect(computeTrendScore(diverse, TREND_REFERENCE_V1).breakdown.diversity).toBeGreaterThan(
      computeTrendScore(oneNote, TREND_REFERENCE_V1).breakdown.diversity,
    );
  });

  it('gives a focused portfolio more consistency credit than a scattered one', () => {
    const focused = emptySignals({
      styles: [signal('minimalist', 9), signal('coastal', 1)],
      colors: [signal('ivory', 9), signal('beige', 1)],
      totalImages: 10,
      projectCount: 1,
    });
    const scattered = emptySignals({
      styles: [signal('minimalist', 2), signal('coastal', 2), signal('utility', 2), signal('romantic', 2)],
      colors: [signal('ivory', 2), signal('sage', 2), signal('navy', 2), signal('black', 2)],
      totalImages: 8,
      projectCount: 1,
    });
    expect(computeTrendScore(focused, TREND_REFERENCE_V1).breakdown.consistency).toBeGreaterThan(
      computeTrendScore(scattered, TREND_REFERENCE_V1).breakdown.consistency,
    );
  });

  it('returns a very low dataCompleteness for an empty portfolio', () => {
    const result = computeTrendScore(emptySignals(), TREND_REFERENCE_V1);
    expect(result.dataCompleteness).toBe(0);
    expect(result.deterministicScore).toBe(0);
  });

  it('caps the score at 100 and never goes negative', () => {
    const result = computeTrendScore(onTrendSignals(), TREND_REFERENCE_V1);
    expect(result.deterministicScore).toBeLessThanOrEqual(100);
    expect(result.deterministicScore).toBeGreaterThanOrEqual(0);
  });

  it('is a pure function — identical input yields identical output', () => {
    const input = onTrendSignals();
    expect(computeTrendScore(input, TREND_REFERENCE_V1)).toEqual(
      computeTrendScore(input, TREND_REFERENCE_V1),
    );
  });
});

describe('trendBand', () => {
  it('classifies score bands', () => {
    expect(trendBand(80)).toBe('strong');
    expect(trendBand(75)).toBe('strong');
    expect(trendBand(74)).toBe('moderate');
    expect(trendBand(50)).toBe('moderate');
    expect(trendBand(49)).toBe('emerging');
    expect(trendBand(0)).toBe('emerging');
  });
});
