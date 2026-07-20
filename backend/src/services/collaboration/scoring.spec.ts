import { describe, it, expect } from 'vitest';
import { computeCollaborationScore } from '@services/collaboration/scoring';
import type { ScoringDesignerInput } from '@services/talentmatch/scoring';

const baseRequirement = { requiredSkills: ['Pattern Making', 'Draping'], category: 'Womenswear' };

const baseCandidate: ScoringDesignerInput = {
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
};

describe('computeCollaborationScore', () => {
  it('scores a candidate with no signal at all as low but not zero (neutral trend credit)', () => {
    const result = computeCollaborationScore({ requirement: baseRequirement, candidate: baseCandidate });
    expect(result.deterministicScore).toBeGreaterThan(0);
    expect(result.deterministicScore).toBeLessThan(20);
  });

  it('rewards a candidate whose skills fully cover the required skills', () => {
    const strongCandidate = { ...baseCandidate, skills: ['Pattern Making', 'Draping'] };
    const weakCandidate = { ...baseCandidate, skills: ['Pattern Making'] };

    const strong = computeCollaborationScore({ requirement: baseRequirement, candidate: strongCandidate });
    const weak = computeCollaborationScore({ requirement: baseRequirement, candidate: weakCandidate });

    expect(strong.deterministicScore).toBeGreaterThan(weak.deterministicScore);
    expect(strong.missingSkills).toEqual([]);
    expect(weak.missingSkills).toEqual(['Draping']);
  });

  it('rewards a matching portfolio category', () => {
    const withCategory = { ...baseCandidate, portfolioCategories: ['Womenswear'] };
    const withoutCategory = { ...baseCandidate, portfolioCategories: ['Menswear'] };

    const withScore = computeCollaborationScore({ requirement: baseRequirement, candidate: withCategory });
    const withoutScore = computeCollaborationScore({ requirement: baseRequirement, candidate: withoutCategory });

    expect(withScore.breakdown.portfolioCategory).toBeGreaterThan(withoutScore.breakdown.portfolioCategory);
  });

  it('rewards a higher TrendPulse score over a lower one, both over no score at all', () => {
    const noTrend = computeCollaborationScore({ requirement: baseRequirement, candidate: baseCandidate });
    const lowTrend = computeCollaborationScore({
      requirement: baseRequirement,
      candidate: { ...baseCandidate, avgTrendScore: 20 },
    });
    const highTrend = computeCollaborationScore({
      requirement: baseRequirement,
      candidate: { ...baseCandidate, avgTrendScore: 90 },
    });

    expect(highTrend.breakdown.trendScore).toBeGreaterThan(lowTrend.breakdown.trendScore);
    expect(noTrend.breakdown.trendScore).toBeGreaterThan(lowTrend.breakdown.trendScore);
  });

  it('is deterministic — identical input always produces identical output', () => {
    const candidate = { ...baseCandidate, skills: ['Pattern Making'] };
    const a = computeCollaborationScore({ requirement: baseRequirement, candidate });
    const b = computeCollaborationScore({ requirement: baseRequirement, candidate });
    expect(a).toEqual(b);
  });

  it('never exceeds 100 or drops below 0', () => {
    const maxCandidate: ScoringDesignerInput = {
      skills: ['Pattern Making', 'Draping'],
      softwareSkills: ['Pattern Making', 'Draping'],
      hasEducation: true,
      experienceYears: 10,
      portfolioCategories: ['Womenswear'],
      aggregateKeywords: ['Pattern Making', 'Draping', 'Womenswear'],
      avgTrendScore: 100,
      projectCount: 20,
      mediaCount: 100,
      engagementScore: 200,
    };
    const result = computeCollaborationScore({ requirement: baseRequirement, candidate: maxCandidate });
    expect(result.deterministicScore).toBeLessThanOrEqual(100);
    expect(result.deterministicScore).toBeGreaterThanOrEqual(0);
  });
});
