import type { PortfolioProjectDocument } from '@models/portfolio-project.model';
import type { ScoringDesignerInput } from '@services/talentmatch/scoring';

/**
 * The subset of a designer's profile the deterministic scorer needs — kept
 * narrower than `CandidateProfile` so this also works for a single applying
 * designer looked up directly by id (job-application.service.ts), not just
 * the skill-prefiltered candidate list TalentMatch's batch generation uses.
 */
export interface DesignerProfileInput {
  skills: string[];
  softwareSkills: string[];
  hasEducation: boolean;
  experienceYears: number;
}

/**
 * Builds the deterministic scorer's designer-side input from a profile plus
 * their portfolio projects. Shared by TalentMatchService (batch candidate
 * ranking) and JobApplicationService (reactive per-application match score)
 * so the two paths can never drift on how a designer's signal is assembled.
 */
export function buildScoringDesignerInput(
  profile: DesignerProfileInput,
  projects: PortfolioProjectDocument[],
): ScoringDesignerInput {
  const categories = new Set<string>();
  const keywords = new Set<string>();
  let trendSum = 0;
  let trendCount = 0;
  let mediaCount = 0;
  let engagementScore = 0;

  for (const project of projects) {
    if (project.category) {
      categories.add(project.category);
    }
    for (const keyword of project.aggregateAiTags.keywords) keywords.add(keyword);
    for (const keyword of project.aggregateAiTags.garmentTypes) keywords.add(keyword);
    for (const keyword of project.aggregateAiTags.styles) keywords.add(keyword);
    for (const keyword of project.aggregateAiTags.fabrics) keywords.add(keyword);

    if (project.latestTrendScore) {
      trendSum += project.latestTrendScore.score;
      trendCount += 1;
    }
    mediaCount += project.mediaCount;
    engagementScore += project.likesCount + project.commentsCount + project.bookmarksCount;
  }

  return {
    skills: profile.skills,
    softwareSkills: profile.softwareSkills,
    hasEducation: profile.hasEducation,
    experienceYears: profile.experienceYears,
    portfolioCategories: Array.from(categories),
    aggregateKeywords: Array.from(keywords),
    avgTrendScore: trendCount > 0 ? trendSum / trendCount : null,
    projectCount: projects.length,
    mediaCount,
    engagementScore,
  };
}
