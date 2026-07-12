import { describe, it, expect } from 'vitest';
import {
  computeDeterministicScore,
  interviewPriorityFromScore,
  type ScoringDesignerInput,
  type ScoringInput,
  type ScoringJobInput,
} from '@services/talentmatch/scoring';

function fakeJob(overrides: Partial<ScoringJobInput> = {}): ScoringJobInput {
  return {
    requiredSkills: ['Pattern Making', 'Draping', 'Illustrator'],
    preferredSkills: ['Sustainable Design'],
    category: 'Luxury Fashion',
    experienceLevel: 'mid',
    ...overrides,
  };
}

function fakeDesigner(overrides: Partial<ScoringDesignerInput> = {}): ScoringDesignerInput {
  return {
    skills: ['Pattern Making', 'Draping', 'Illustrator'],
    softwareSkills: ['Illustrator', 'CLO3D'],
    hasEducation: true,
    experienceYears: 3,
    portfolioCategories: ['Luxury Fashion', 'Streetwear'],
    aggregateKeywords: ['streetwear', 'monochrome', 'luxury fashion'],
    avgTrendScore: 80,
    projectCount: 6,
    mediaCount: 25,
    engagementScore: 60,
    ...overrides,
  };
}

describe('computeDeterministicScore', () => {
  it('scores a near-perfect match highly with no missing required skills', () => {
    // A genuinely strong match needs the preferred skill and StyleSense tags
    // to line up too, not just the required skills — this fixture reflects that.
    const designer = fakeDesigner({
      skills: ['Pattern Making', 'Draping', 'Illustrator', 'Sustainable Design'],
      aggregateKeywords: ['pattern making', 'draping', 'illustrator', 'sustainable design', 'luxury fashion'],
      avgTrendScore: 100,
    });
    const result = computeDeterministicScore({ job: fakeJob(), designer });

    expect(result.missingSkills).toEqual([]);
    expect(result.matchedSkills).toHaveLength(3);
    expect(result.deterministicScore).toBeGreaterThanOrEqual(85);
  });

  it('lists missing required skills the designer does not have', () => {
    const designer = fakeDesigner({ skills: ['Pattern Making'], softwareSkills: [], aggregateKeywords: [] });
    const result = computeDeterministicScore({ job: fakeJob(), designer });

    expect(result.matchedSkills).toEqual(['Pattern Making']);
    expect(result.missingSkills).toEqual(['Draping', 'Illustrator']);
    expect(result.breakdown.requiredSkills).toBeCloseTo(10, 0); // 1/3 of 30
  });

  it('is case-insensitive and de-duplicates when matching skills', () => {
    const designer = fakeDesigner({ skills: ['pattern making', 'DRAPING', 'illustrator'] });
    const result = computeDeterministicScore({ job: fakeJob(), designer });
    expect(result.missingSkills).toEqual([]);
  });

  it('gives full required-skills credit when the job has no required skills at all', () => {
    const job = fakeJob({ requiredSkills: [] });
    const designer = fakeDesigner();
    const result = computeDeterministicScore({ job, designer });
    expect(result.breakdown.requiredSkills).toBe(30);
    expect(result.missingSkills).toEqual([]);
  });

  it('scores zero on required skills when the designer has none of the matching signals', () => {
    const designer = fakeDesigner({ skills: [], softwareSkills: [], aggregateKeywords: [] });
    const result = computeDeterministicScore({ job: fakeJob(), designer });
    expect(result.breakdown.requiredSkills).toBe(0);
  });

  it('rewards portfolio category match with full credit and mismatch with zero', () => {
    const matching = computeDeterministicScore({
      job: fakeJob({ category: 'Luxury Fashion' }),
      designer: fakeDesigner({ portfolioCategories: ['Luxury Fashion'] }),
    });
    expect(matching.breakdown.portfolioCategory).toBe(10);

    const mismatched = computeDeterministicScore({
      job: fakeJob({ category: 'Menswear' }),
      designer: fakeDesigner({ portfolioCategories: ['Luxury Fashion', 'Streetwear'] }),
    });
    expect(mismatched.breakdown.portfolioCategory).toBe(0);
  });

  it('gives a neutral half-credit trend score when no TrendPulse score exists yet', () => {
    const result = computeDeterministicScore({
      job: fakeJob(),
      designer: fakeDesigner({ avgTrendScore: null }),
    });
    expect(result.breakdown.trendScore).toBe(5);
  });

  it('scales the trend score factor proportionally to the average trend score', () => {
    const high = computeDeterministicScore({ job: fakeJob(), designer: fakeDesigner({ avgTrendScore: 100 }) });
    const low = computeDeterministicScore({ job: fakeJob(), designer: fakeDesigner({ avgTrendScore: 20 }) });
    expect(high.breakdown.trendScore).toBe(10);
    expect(low.breakdown.trendScore).toBe(2);
  });

  it('gives full experience-level credit when the designer is exactly in-band', () => {
    const result = computeDeterministicScore({
      job: fakeJob({ experienceLevel: 'mid' }),
      designer: fakeDesigner({ experienceYears: 4 }),
    });
    expect(result.breakdown.experienceLevel).toBe(10);
  });

  it('gives partial credit for an adjacent experience band and zero for a distant one', () => {
    const adjacent = computeDeterministicScore({
      job: fakeJob({ experienceLevel: 'senior' }),
      designer: fakeDesigner({ experienceYears: 4 }), // mid, one band from senior
    });
    expect(adjacent.breakdown.experienceLevel).toBe(5);

    const distant = computeDeterministicScore({
      job: fakeJob({ experienceLevel: 'senior' }),
      designer: fakeDesigner({ experienceYears: 0 }), // entry, two bands from senior
    });
    expect(distant.breakdown.experienceLevel).toBe(0);
  });

  it('gives full experience credit when the job has no experience level requirement', () => {
    const result = computeDeterministicScore({
      job: fakeJob({ experienceLevel: null }),
      designer: fakeDesigner({ experienceYears: 0 }),
    });
    expect(result.breakdown.experienceLevel).toBe(10);
  });

  it('scores education presence-only: any entry is full credit, none is zero', () => {
    const withEducation = computeDeterministicScore({
      job: fakeJob(),
      designer: fakeDesigner({ hasEducation: true }),
    });
    const withoutEducation = computeDeterministicScore({
      job: fakeJob(),
      designer: fakeDesigner({ hasEducation: false }),
    });
    expect(withEducation.breakdown.education).toBe(5);
    expect(withoutEducation.breakdown.education).toBe(0);
  });

  it('produces a low portfolioStrength and quality score for an empty portfolio', () => {
    const result = computeDeterministicScore({
      job: fakeJob(),
      designer: fakeDesigner({ projectCount: 0, mediaCount: 0, engagementScore: 0 }),
    });
    expect(result.portfolioStrength).toBe(0);
    expect(result.breakdown.portfolioQuality).toBe(0);
  });

  it('caps the deterministic score at 100 even in a maxed-out scenario', () => {
    const result = computeDeterministicScore({
      job: fakeJob({ requiredSkills: ['a'], preferredSkills: ['b'], experienceLevel: null }),
      designer: fakeDesigner({
        skills: ['a', 'b'],
        softwareSkills: ['a', 'b'],
        aggregateKeywords: ['a', 'b', 'luxury fashion'],
        avgTrendScore: 100,
        projectCount: 100,
        mediaCount: 100,
        engagementScore: 100,
      }),
    });
    expect(result.deterministicScore).toBeLessThanOrEqual(100);
  });

  it('produces a low dataCompleteness for a near-empty profile', () => {
    const result = computeDeterministicScore({
      job: fakeJob(),
      designer: {
        skills: [],
        softwareSkills: [],
        hasEducation: false,
        experienceYears: 0,
        portfolioCategories: [],
        aggregateKeywords: [],
        avgTrendScore: null,
        projectCount: 0,
        mediaCount: 0,
        engagementScore: 0,
      },
    });
    expect(result.dataCompleteness).toBe(0);
  });

  it('is a pure function — identical input always produces identical output', () => {
    const input: ScoringInput = { job: fakeJob(), designer: fakeDesigner() };
    const first = computeDeterministicScore(input);
    const second = computeDeterministicScore(input);
    expect(first).toEqual(second);
  });
});

describe('interviewPriorityFromScore', () => {
  it('classifies score bands correctly', () => {
    expect(interviewPriorityFromScore(93)).toBe('high');
    expect(interviewPriorityFromScore(85)).toBe('high');
    expect(interviewPriorityFromScore(84)).toBe('medium');
    expect(interviewPriorityFromScore(60)).toBe('medium');
    expect(interviewPriorityFromScore(59)).toBe('low');
    expect(interviewPriorityFromScore(0)).toBe('low');
  });
});
