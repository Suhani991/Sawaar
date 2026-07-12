import { describe, it, expect } from 'vitest';
import { parseVisionAnalysisResponse } from '@services/ai/response-parser';

const validPayload = {
  garmentType: 'oversized hoodie',
  style: 'streetwear',
  colorPalette: ['black', 'grey'],
  primaryColor: 'black',
  secondaryColors: ['grey'],
  fabric: 'cotton fleece',
  pattern: 'solid',
  fit: 'oversized',
  sleeveType: 'long',
  neckline: 'crew',
  occasion: 'casual',
  season: 'winter',
  genderCategory: 'unisex',
  fashionCategory: 'outerwear',
  keywords: ['streetwear', 'minimal', 'oversized', 'monochrome'],
  confidenceScore: 94,
  summary: 'A monochrome oversized streetwear hoodie in cotton fleece.',
};

describe('parseVisionAnalysisResponse', () => {
  it('parses a well-formed response matching the schema', () => {
    const result = parseVisionAnalysisResponse(JSON.stringify(validPayload));
    expect(result.garmentType).toBe('oversized hoodie');
    expect(result.confidenceScore).toBe(94);
    expect(result.keywords).toHaveLength(4);
  });

  it('normalizes a 0-1 fractional confidence score up to a percentage', () => {
    const result = parseVisionAnalysisResponse(
      JSON.stringify({ ...validPayload, confidenceScore: 0.94 }),
    );
    expect(result.confidenceScore).toBeCloseTo(94);
  });

  it('leaves a confidence score already expressed as a percentage untouched', () => {
    const result = parseVisionAnalysisResponse(JSON.stringify({ ...validPayload, confidenceScore: 62 }));
    expect(result.confidenceScore).toBe(62);
  });

  it('fills in defaults for omitted optional fields', () => {
    const { pattern: _pattern, secondaryColors: _secondaryColors, ...withoutOptionals } =
      validPayload;
    const result = parseVisionAnalysisResponse(JSON.stringify(withoutOptionals));
    expect(result.pattern).toBeNull();
    expect(result.secondaryColors).toEqual([]);
  });

  it('throws when the response is not valid JSON', () => {
    expect(() => parseVisionAnalysisResponse('not json at all')).toThrow(
      'AI vision response was not valid JSON',
    );
  });

  it('throws when a required field is missing', () => {
    const { garmentType: _garmentType, ...incomplete } = validPayload;
    expect(() => parseVisionAnalysisResponse(JSON.stringify(incomplete))).toThrow(
      /schema validation/,
    );
  });

  it('throws when confidenceScore is out of range', () => {
    expect(() =>
      parseVisionAnalysisResponse(JSON.stringify({ ...validPayload, confidenceScore: 150 })),
    ).toThrow(/schema validation/);
  });
});
