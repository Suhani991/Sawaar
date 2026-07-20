/**
 * Collaborator-compatibility deterministic pre-score — a pure function, zero
 * I/O, fully reproducible. Structurally mirrors `talentmatch/scoring.ts`
 * (weighted breakdown summing to exactly 100, explainable, no AI call) but
 * scores designer-vs-designer skill/portfolio compatibility for a
 * collaboration project rather than designer-vs-job-requirements. Weights:
 *
 *   Required Skills overlap     35  — the collaboration's declared needs
 *   StyleSense AI Tags overlap  20  — fit from the candidate's actual
 *                                     analyzed work, not just self-reported skills
 *   Portfolio Category match    15  — candidate's project categories vs the
 *                                     collaboration's fashion category
 *   Trend Score                 10  — neutral half-credit if TrendPulse hasn't
 *                                     run yet (documented deferral, same as TalentMatch)
 *   Portfolio Quality/Activity  10  — project/media count + engagement, normalized
 *   Software Skills overlap      5  — tool/software proficiency alignment
 *   Education presence           5  — conservative presence-only signal
 */
import { clamp } from '@utils/math';
import { normalizeTag as normalize, normalizeTagSet, computeTagOverlap } from '@utils/text';
import type { ScoringDesignerInput } from '@services/talentmatch/scoring';

export interface CollaborationRequirementInput {
  requiredSkills: string[];
  category: string;
}

export interface CollaborationScoringInput {
  requirement: CollaborationRequirementInput;
  candidate: ScoringDesignerInput;
}

export interface CollaborationScoreBreakdown {
  requiredSkills: number;
  styleSenseTags: number;
  portfolioCategory: number;
  trendScore: number;
  portfolioQuality: number;
  softwareSkills: number;
  education: number;
}

export interface CollaborationScoringResult {
  deterministicScore: number;
  breakdown: CollaborationScoreBreakdown;
  matchedSkills: string[];
  missingSkills: string[];
  portfolioStrength: number;
  dataCompleteness: number;
}

const WEIGHTS = {
  requiredSkills: 35,
  styleSenseTags: 20,
  portfolioCategory: 15,
  trendScore: 10,
  portfolioQuality: 10,
  softwareSkills: 5,
  education: 5,
} as const;

function trendScoreFactor(avgTrendScore: number | null): number {
  if (avgTrendScore === null) {
    return Math.round(WEIGHTS.trendScore / 2);
  }
  return Math.round((clamp(avgTrendScore, 0, 100) / 100) * WEIGHTS.trendScore);
}

function portfolioQualityRatio(candidate: ScoringDesignerInput): number {
  const projectComponent = Math.min(1, candidate.projectCount / 5) * 0.5;
  const mediaComponent = Math.min(1, candidate.mediaCount / 20) * 0.3;
  const engagementComponent = Math.min(1, candidate.engagementScore / 50) * 0.2;
  return projectComponent + mediaComponent + engagementComponent;
}

function computeDataCompleteness(candidate: ScoringDesignerInput): number {
  const signals = [
    candidate.skills.length > 0,
    candidate.projectCount > 0,
    candidate.avgTrendScore !== null,
    candidate.hasEducation,
    candidate.softwareSkills.length > 0,
  ];
  const present = signals.filter(Boolean).length;
  return Math.round((present / signals.length) * 100);
}

export function computeCollaborationScore(input: CollaborationScoringInput): CollaborationScoringResult {
  const { requirement, candidate } = input;

  const broadSkillPool = normalizeTagSet([...candidate.skills, ...candidate.softwareSkills, ...candidate.aggregateKeywords]);
  const requiredOverlap = computeTagOverlap(requirement.requiredSkills, broadSkillPool);

  const styleSensePool = normalizeTagSet(candidate.aggregateKeywords);
  const styleSenseRequirement = [...requirement.requiredSkills, requirement.category];
  const styleSenseOverlap = computeTagOverlap(styleSenseRequirement, styleSensePool);

  const portfolioCategoryPool = normalizeTagSet(candidate.portfolioCategories);
  const portfolioCategoryScore = portfolioCategoryPool.has(normalize(requirement.category))
    ? WEIGHTS.portfolioCategory
    : 0;

  const softwarePool = normalizeTagSet(candidate.softwareSkills);
  const softwareOverlap = computeTagOverlap(requirement.requiredSkills, softwarePool);

  const qualityRatio = portfolioQualityRatio(candidate);

  const breakdown: CollaborationScoreBreakdown = {
    requiredSkills: Math.round(requiredOverlap.ratio * WEIGHTS.requiredSkills),
    styleSenseTags: Math.round(styleSenseOverlap.ratio * WEIGHTS.styleSenseTags),
    portfolioCategory: portfolioCategoryScore,
    trendScore: trendScoreFactor(candidate.avgTrendScore),
    portfolioQuality: Math.round(qualityRatio * WEIGHTS.portfolioQuality),
    softwareSkills: Math.round(softwareOverlap.ratio * WEIGHTS.softwareSkills),
    education: candidate.hasEducation ? WEIGHTS.education : 0,
  };

  const deterministicScore = clamp(
    Object.values(breakdown).reduce((sum, value) => sum + value, 0),
    0,
    100,
  );

  return {
    deterministicScore,
    breakdown,
    matchedSkills: requiredOverlap.matched,
    missingSkills: requiredOverlap.missing,
    portfolioStrength: Math.round(qualityRatio * 100),
    dataCompleteness: computeDataCompleteness(candidate),
  };
}
