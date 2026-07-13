import { describe, it, expect } from 'vitest';
import { parseTrendInsightResponse } from '@services/ai/trendpulse/response-parser';

const validPayload = {
  adjustedScore: 89,
  confidence: 96,
  summary: 'Your portfolio strongly aligns with current luxury minimalism trends.',
  strengths: ['Neutral color palette', 'Linen fabrics'],
  weaknesses: ['Limited structured tailoring'],
  recommendations: ['Include more structured tailoring.', 'Explore monochromatic collections.'],
  dimensionSummaries: {
    style: 'Minimalist styling is squarely on-trend.',
    color: 'Neutrals dominate, matching the current palette.',
    fabric: 'Linen usage aligns with the season.',
    season: 'Spring/summer coverage is strong.',
  },
};

describe('parseTrendInsightResponse', () => {
  it('parses a well-formed response', () => {
    const result = parseTrendInsightResponse(JSON.stringify(validPayload));
    expect(result.adjustedScore).toBe(89);
    expect(result.recommendations).toHaveLength(2);
    expect(result.dimensionSummaries.style).toContain('Minimalist');
  });

  it('normalizes a fractional confidence up to a percentage', () => {
    const result = parseTrendInsightResponse(
      JSON.stringify({ ...validPayload, confidence: 0.96 }),
    );
    expect(result.confidence).toBeCloseTo(96);
  });

  it('throws on invalid JSON', () => {
    expect(() => parseTrendInsightResponse('not json')).toThrow(
      'TrendPulse AI response was not valid JSON',
    );
  });

  it('throws when recommendations is empty', () => {
    expect(() =>
      parseTrendInsightResponse(JSON.stringify({ ...validPayload, recommendations: [] })),
    ).toThrow(/schema validation/);
  });

  it('throws when dimensionSummaries is missing a dimension', () => {
    const broken = {
      ...validPayload,
      dimensionSummaries: { style: 'a', color: 'b', fabric: 'c' },
    };
    expect(() => parseTrendInsightResponse(JSON.stringify(broken))).toThrow(/schema validation/);
  });

  it('throws when adjustedScore is out of range', () => {
    expect(() =>
      parseTrendInsightResponse(JSON.stringify({ ...validPayload, adjustedScore: 150 })),
    ).toThrow(/schema validation/);
  });
});
