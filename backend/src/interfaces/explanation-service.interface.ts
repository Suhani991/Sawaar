import type { ScoreBreakdown } from '@services/talentmatch/scoring';

/**
 * Structured input handed to the AI-assisted adjustment layer — deliberately
 * just the deterministic pre-score, its factor breakdown, and a few plain-
 * language facts, never raw profile documents. This keeps the AI call small,
 * fast, and focused on producing prose + a bounded adjustment, not on
 * re-deriving the score itself.
 */
export interface ExplanationInput {
  jobTitle: string;
  jobCategory: string;
  deterministicScore: number;
  breakdown: ScoreBreakdown;
  matchedSkills: string[];
  missingSkills: string[];
  portfolioStrength: number;
  designerHeadline: string | null;
  /** Short plain-language facts about the designer (e.g. "6 portfolio projects", "Trend score: 80/100"). */
  designerFacts: string[];
}

export interface ExplanationResult {
  /** The service's suggested score — the caller clamps this to deterministicScore ± a bounded delta before trusting it. */
  adjustedScore: number;
  confidence: number;
  summary: string;
  reasons: string[];
}

/**
 * Abstraction over whichever text-generation model produces the match
 * explanation — mirrors IVisionService/ICloudinaryService. Services depend
 * on this interface, never a concrete provider, so TalentMatchService is
 * unit-testable without real AI credentials.
 */
export interface IExplanationService {
  explainMatch(input: ExplanationInput): Promise<ExplanationResult>;
}
