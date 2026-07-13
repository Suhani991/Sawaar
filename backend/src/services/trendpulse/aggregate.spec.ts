import { describe, it, expect } from 'vitest';
import {
  aggregatePortfolioSignals,
  groupByProject,
  type AnalysisSignalSource,
} from '@services/trendpulse/aggregate';

function analysis(overrides: Partial<AnalysisSignalSource> = {}): AnalysisSignalSource {
  return {
    projectId: 'project-1',
    style: 'minimalist',
    garmentType: 'oversized blazer',
    fabric: 'linen',
    pattern: 'solid',
    occasion: 'workwear',
    season: 'spring',
    fashionCategory: 'tailoring',
    colorPalette: ['ivory', 'beige'],
    ...overrides,
  };
}

describe('aggregatePortfolioSignals', () => {
  it('counts each element once per analyzed image', () => {
    const signals = aggregatePortfolioSignals([analysis(), analysis(), analysis()], 1);
    expect(signals.totalImages).toBe(3);
    expect(signals.styles).toEqual([{ label: 'minimalist', count: 3 }]);
    expect(signals.fabrics).toEqual([{ label: 'linen', count: 3 }]);
  });

  it('counts every entry of a colorPalette, not just the first', () => {
    const signals = aggregatePortfolioSignals([analysis({ colorPalette: ['ivory', 'beige', 'sage'] })], 1);
    const labels = signals.colors.map((c) => c.label);
    expect(labels).toContain('ivory');
    expect(labels).toContain('beige');
    expect(labels).toContain('sage');
  });

  it('merges case variants of the same element into one count', () => {
    const signals = aggregatePortfolioSignals(
      [analysis({ style: 'Minimalist' }), analysis({ style: 'MINIMALIST' })],
      1,
    );
    expect(signals.styles).toHaveLength(1);
    expect(signals.styles[0].count).toBe(2);
  });

  it('ignores null and blank elements rather than counting them', () => {
    const signals = aggregatePortfolioSignals(
      [analysis({ pattern: null, occasion: '   ', fabric: null })],
      1,
    );
    expect(signals.patterns).toEqual([]);
    expect(signals.occasions).toEqual([]);
    expect(signals.fabrics).toEqual([]);
  });

  it('sorts each dimension by prevalence, most common first', () => {
    const signals = aggregatePortfolioSignals(
      [
        analysis({ style: 'streetwear' }),
        analysis({ style: 'minimalist' }),
        analysis({ style: 'minimalist' }),
      ],
      1,
    );
    expect(signals.styles[0]).toEqual({ label: 'minimalist', count: 2 });
    expect(signals.styles[1]).toEqual({ label: 'streetwear', count: 1 });
  });

  it('carries the project count through and handles an empty portfolio', () => {
    const signals = aggregatePortfolioSignals([], 0);
    expect(signals.totalImages).toBe(0);
    expect(signals.projectCount).toBe(0);
    expect(signals.styles).toEqual([]);
  });
});

describe('groupByProject', () => {
  it('groups analyses by their owning project', () => {
    const grouped = groupByProject([
      analysis({ projectId: 'a' }),
      analysis({ projectId: 'b' }),
      analysis({ projectId: 'a' }),
    ]);
    expect(grouped.size).toBe(2);
    expect(grouped.get('a')).toHaveLength(2);
    expect(grouped.get('b')).toHaveLength(1);
  });

  it('returns an empty map for no analyses', () => {
    expect(groupByProject([]).size).toBe(0);
  });
});
