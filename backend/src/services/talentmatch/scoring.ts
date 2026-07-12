/**
 * TalentMatch AI's deterministic pre-score — a pure function, zero I/O, fully
 * reproducible. Per docs/BACKEND_SPEC.md § 4.3, this is the auditable half of
 * the hybrid scoring model: the AI layer (services/ai/talentmatch/) only
 * ever *adjusts* this number within a bounded range and adds prose — it can
 * never silently replace it. Weights (sum to exactly 100):
 *
 *   Required Skills overlap     30  — the single most decisive factor
 *   StyleSense AI Tags overlap  15  — fit from the designer's actual
 *                                     analyzed work, not just self-reported skills
 *   Preferred Skills overlap    10  — bonus-only, no "missing" penalty
 *   Portfolio Category match    10  — designer's project categories vs Job.category
 *   Experience Level fit        10  — job's band vs designer's computed years
 *   Trend Score                 10  — neutral half-credit if TrendPulse hasn't
 *                                     run yet (documented deferral, not a bug)
 *   Software Skills overlap      5  — tool/software proficiency alignment
 *   Portfolio Quality/Activity   5  — project/media count + engagement, normalized
 *   Education presence           5  — conservative presence-only signal
 */
export type ExperienceLevel = 'entry' | 'mid' | 'senior';

export interface ScoringJobInput {
  requiredSkills: string[];
  preferredSkills: string[];
  category: string;
  experienceLevel: ExperienceLevel | null;
}

export interface ScoringDesignerInput {
  skills: string[];
  softwareSkills: string[];
  hasEducation: boolean;
  experienceYears: number;
  portfolioCategories: string[];
  /** Union of aggregateAiTags.keywords/garmentTypes/styles/fabrics across the designer's portfolio. */
  aggregateKeywords: string[];
  /** Average of PortfolioProject.latestTrendScore.score across the designer's projects, or null if none computed yet. */
  avgTrendScore: number | null;
  projectCount: number;
  mediaCount: number;
  /** Normalized composite of likes+comments+bookmarks across the designer's portfolio. */
  engagementScore: number;
}

export interface ScoringInput {
  job: ScoringJobInput;
  designer: ScoringDesignerInput;
}

export interface ScoreBreakdown {
  requiredSkills: number;
  preferredSkills: number;
  portfolioCategory: number;
  styleSenseTags: number;
  trendScore: number;
  experienceLevel: number;
  softwareSkills: number;
  portfolioQuality: number;
  education: number;
}

export interface ScoringResult {
  deterministicScore: number;
  breakdown: ScoreBreakdown;
  matchedSkills: string[];
  missingSkills: string[];
  portfolioStrength: number;
  /** 0-100 — how much signal was actually available (empty portfolio/skills lowers this), used to temper confidence. */
  dataCompleteness: number;
}

const WEIGHTS = {
  requiredSkills: 30,
  styleSenseTags: 15,
  preferredSkills: 10,
  portfolioCategory: 10,
  experienceLevel: 10,
  trendScore: 10,
  softwareSkills: 5,
  portfolioQuality: 5,
  education: 5,
} as const;

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

function normalizeSet(values: string[]): Set<string> {
  const set = new Set<string>();
  for (const value of values) {
    const key = normalize(value);
    if (key) {
      set.add(key);
    }
  }
  return set;
}

interface OverlapResult {
  matched: string[];
  missing: string[];
  /** 1.0 when `requirement` is empty (no requirement = full credit, not a penalty). */
  ratio: number;
}

function computeOverlap(requirement: string[], pool: Set<string>): OverlapResult {
  const seen = new Set<string>();
  const matched: string[] = [];
  const missing: string[] = [];

  for (const item of requirement) {
    const key = normalize(item);
    if (!key || seen.has(key)) {
      continue;
    }
    seen.add(key);
    if (pool.has(key)) {
      matched.push(item);
    } else {
      missing.push(item);
    }
  }

  const total = matched.length + missing.length;
  const ratio = total === 0 ? 1 : matched.length / total;
  return { matched, missing, ratio };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

const EXPERIENCE_BAND_ORDER: ExperienceLevel[] = ['entry', 'mid', 'senior'];

function bandForYears(years: number): ExperienceLevel {
  if (years < 2) {
    return 'entry';
  }
  if (years < 6) {
    return 'mid';
  }
  return 'senior';
}

/** Full credit in-band, half credit one band off, zero two bands off (entry vs senior). */
function experienceLevelScore(required: ExperienceLevel | null, years: number): number {
  if (!required) {
    return WEIGHTS.experienceLevel;
  }
  const designerBand = bandForYears(years);
  const distance = Math.abs(
    EXPERIENCE_BAND_ORDER.indexOf(designerBand) - EXPERIENCE_BAND_ORDER.indexOf(required),
  );
  if (distance === 0) {
    return WEIGHTS.experienceLevel;
  }
  if (distance === 1) {
    return Math.round(WEIGHTS.experienceLevel / 2);
  }
  return 0;
}

function trendScoreFactor(avgTrendScore: number | null): number {
  if (avgTrendScore === null) {
    return Math.round(WEIGHTS.trendScore / 2);
  }
  return Math.round((clamp(avgTrendScore, 0, 100) / 100) * WEIGHTS.trendScore);
}

function portfolioQualityRatio(designer: ScoringDesignerInput): number {
  const projectComponent = Math.min(1, designer.projectCount / 5) * 0.5;
  const mediaComponent = Math.min(1, designer.mediaCount / 20) * 0.3;
  const engagementComponent = Math.min(1, designer.engagementScore / 50) * 0.2;
  return projectComponent + mediaComponent + engagementComponent;
}

function computeDataCompleteness(designer: ScoringDesignerInput): number {
  const signals = [
    designer.skills.length > 0,
    designer.projectCount > 0,
    designer.avgTrendScore !== null,
    designer.hasEducation,
    designer.experienceYears > 0,
    designer.softwareSkills.length > 0,
  ];
  const present = signals.filter(Boolean).length;
  return Math.round((present / signals.length) * 100);
}

export function computeDeterministicScore(input: ScoringInput): ScoringResult {
  const { job, designer } = input;

  const broadSkillPool = normalizeSet([
    ...designer.skills,
    ...designer.softwareSkills,
    ...designer.aggregateKeywords,
  ]);
  const requiredOverlap = computeOverlap(job.requiredSkills, broadSkillPool);
  const preferredOverlap = computeOverlap(job.preferredSkills, broadSkillPool);

  const styleSensePool = normalizeSet(designer.aggregateKeywords);
  const styleSenseRequirement = [...job.requiredSkills, ...job.preferredSkills, job.category];
  const styleSenseOverlap = computeOverlap(styleSenseRequirement, styleSensePool);

  const portfolioCategoryPool = normalizeSet(designer.portfolioCategories);
  const portfolioCategoryScore = portfolioCategoryPool.has(normalize(job.category))
    ? WEIGHTS.portfolioCategory
    : 0;

  const softwarePool = normalizeSet(designer.softwareSkills);
  const softwareOverlap = computeOverlap(
    [...job.requiredSkills, ...job.preferredSkills],
    softwarePool,
  );

  const qualityRatio = portfolioQualityRatio(designer);

  const breakdown: ScoreBreakdown = {
    requiredSkills: Math.round(requiredOverlap.ratio * WEIGHTS.requiredSkills),
    preferredSkills: Math.round(preferredOverlap.ratio * WEIGHTS.preferredSkills),
    portfolioCategory: portfolioCategoryScore,
    styleSenseTags: Math.round(styleSenseOverlap.ratio * WEIGHTS.styleSenseTags),
    trendScore: trendScoreFactor(designer.avgTrendScore),
    experienceLevel: experienceLevelScore(job.experienceLevel, designer.experienceYears),
    softwareSkills: Math.round(softwareOverlap.ratio * WEIGHTS.softwareSkills),
    portfolioQuality: Math.round(qualityRatio * WEIGHTS.portfolioQuality),
    education: designer.hasEducation ? WEIGHTS.education : 0,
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
    dataCompleteness: computeDataCompleteness(designer),
  };
}

export function interviewPriorityFromScore(score: number): 'high' | 'medium' | 'low' {
  if (score >= 85) {
    return 'high';
  }
  if (score >= 60) {
    return 'medium';
  }
  return 'low';
}
