import { describe, it, expect } from 'vitest';
import { computeExperienceYears } from '@utils/experience';

describe('computeExperienceYears', () => {
  it('returns 0 for no experience entries', () => {
    expect(computeExperienceYears([])).toBe(0);
  });

  it('computes the span of a single completed role', () => {
    const years = computeExperienceYears([
      { title: 'Designer', company: 'Acme', from: new Date('2020-01-01'), to: new Date('2022-01-01') },
    ]);
    expect(years).toBeCloseTo(2, 0);
  });

  it('treats an ongoing role (no `to`) as running until now', () => {
    const twoYearsAgo = new Date();
    twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);
    const years = computeExperienceYears([
      { title: 'Designer', company: 'Acme', from: twoYearsAgo },
    ]);
    expect(years).toBeCloseTo(2, 0);
  });

  it('does not double-count overlapping/concurrent roles', () => {
    const years = computeExperienceYears([
      { title: 'Designer', company: 'Acme', from: new Date('2020-01-01'), to: new Date('2022-01-01') },
      { title: 'Freelance', company: 'Self', from: new Date('2021-01-01'), to: new Date('2021-06-01') },
    ]);
    // Overlapping — span is still ~2 years, not 2.4 (sum of both durations).
    expect(years).toBeCloseTo(2, 0);
  });

  it('spans from the earliest start to the latest end across non-overlapping roles', () => {
    const years = computeExperienceYears([
      { title: 'Junior Designer', company: 'Acme', from: new Date('2018-01-01'), to: new Date('2019-01-01') },
      { title: 'Senior Designer', company: 'Beta', from: new Date('2020-01-01'), to: new Date('2023-01-01') },
    ]);
    expect(years).toBeCloseTo(5, 0);
  });
});
