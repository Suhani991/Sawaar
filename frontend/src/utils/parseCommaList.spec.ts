import { describe, it, expect } from 'vitest';
import { parseCommaList } from '@utils/parseCommaList';

describe('parseCommaList', () => {
  it('splits and trims a comma-separated string', () => {
    expect(parseCommaList('Pattern Making, Draping ,  Knitwear')).toEqual([
      'Pattern Making',
      'Draping',
      'Knitwear',
    ]);
  });

  it('filters out empty entries from trailing/double commas', () => {
    expect(parseCommaList('a,, b,')).toEqual(['a', 'b']);
  });

  it('returns an empty array for an empty string', () => {
    expect(parseCommaList('')).toEqual([]);
  });
});
