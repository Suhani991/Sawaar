import { describe, it, expect } from 'vitest';
import { interpretQuery } from '@services/search/query-interpreter';

describe('interpretQuery', () => {
  it('parses "minimalist beige bridal gowns" into style/color/occasion/garmentType', () => {
    const result = interpretQuery('minimalist beige bridal gowns');
    expect(result.filters).toEqual({
      style: 'minimalist',
      color: 'beige',
      occasion: 'bridal',
      garmentType: 'gowns',
    });
    expect(result.matchedTerms).toHaveLength(4);
    expect(result.remainingQuery).toBe('');
    expect(result.suggestedCategory).toBeNull();
  });

  it('parses "streetwear denim collections" into style/fabric, leaving "collections" as free text', () => {
    const result = interpretQuery('streetwear denim collections');
    expect(result.filters.style).toBe('streetwear');
    expect(result.filters.fabric).toBe('denim');
    expect(result.remainingQuery).toBe('collections');
  });

  it('parses "sustainable linen designers" into style/fabric and routes to the Designers category', () => {
    const result = interpretQuery('sustainable linen designers');
    expect(result.filters.style).toBe('sustainable');
    expect(result.filters.fabric).toBe('linen');
    expect(result.suggestedCategory).toBe('designers');
    expect(result.remainingQuery).toBe('');
  });

  it('parses "fashion illustrators in Delhi" into a city + designer-category hint', () => {
    const result = interpretQuery('fashion illustrators in Delhi');
    expect(result.filters.city).toBe('delhi');
    expect(result.suggestedCategory).toBe('designers');
    expect(result.remainingQuery).toBe('fashion');
  });

  it('parses "luxury embroidery projects" into style/pattern, leaving "projects" as free text', () => {
    const result = interpretQuery('luxury embroidery projects');
    expect(result.filters.style).toBe('luxury');
    expect(result.filters.pattern).toBe('embroidery');
    expect(result.remainingQuery).toBe('projects');
  });

  it('matches multi-word vocab phrases over their component words', () => {
    const result = interpretQuery('red carpet gown');
    expect(result.filters.occasion).toBe('red carpet');
    expect(result.filters.garmentType).toBe('gown');
  });

  it('falls through entirely to remainingQuery when nothing is recognized', () => {
    const result = interpretQuery('Aria Voss atelier');
    expect(result.filters).toEqual({});
    expect(result.matchedTerms).toEqual([]);
    expect(result.remainingQuery).toBe('aria voss atelier');
  });
});
