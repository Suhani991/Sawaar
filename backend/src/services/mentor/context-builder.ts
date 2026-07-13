import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import type { IPortfolioProjectRepository } from '@interfaces/portfolio-project-repository.interface';
import type { IAIAnalysisRepository } from '@interfaces/ai-analysis-repository.interface';
import type { ITrendScoreRepository } from '@interfaces/trend-score-repository.interface';
import { profileRepository } from '@repositories/profile.repository';
import { portfolioProjectRepository } from '@repositories/portfolio-project.repository';
import { aiAnalysisRepository } from '@repositories/ai-image-analysis.repository';
import { trendScoreRepository } from '@repositories/trend-score.repository';
import { computeExperienceYears } from '@utils/experience';
import { stableHash } from '@utils/stable-hash';
import { ApiError } from '@utils/ApiError';

/**
 * Caps. Every prompt Style Mentor builds is bounded by these, so a designer with
 * 200 projects and 500 analyzed images produces the same ~1.2k-token prompt as one
 * with five. This is the token-optimization contract: cost is O(1) in portfolio
 * size, not O(n).
 */
const MAX_PROJECTS = 8;
const MAX_TAGS = 15;
const MAX_SKILLS = 20;
const MAX_EXPERIENCE = 5;
const MAX_EDUCATION = 3;

export interface MentorProjectContext {
  id: string;
  title: string;
  category: string;
  hasDescription: boolean;
  mediaCount: number;
  tags: string[];
  trendScore: number | null;
}

/**
 * The compact snapshot handed to the AI — never raw Mongoose documents. It is
 * also the *cache key source*: `contextHash` fingerprints exactly these fields, so
 * advice is regenerated when (and only when) something it depends on changed.
 */
export interface MentorContext {
  displayName: string;
  headline: string | null;
  bio: string | null;
  skills: string[];
  softwareSkills: string[];
  experienceYears: number;
  experience: { title: string; company: string }[];
  education: { institute: string; degree: string }[];
  careerGoals: string | null;
  jobInterests: string[];
  projectCount: number;
  analyzedImageCount: number;
  projects: MentorProjectContext[];
  /** Most common StyleSense signals across the portfolio. */
  styleTags: string[];
  fabricTags: string[];
  colorTags: string[];
  trend: {
    score: number;
    band: string;
    datasetSeason: string;
    strengths: string[];
    recommendations: string[];
  } | null;
  /**
   * Recruiter feedback is a documented gap: job applications are Epic 7 and not
   * built yet, so there is nothing real to read. The slot exists so the day that
   * collection lands, only this builder changes — the prompts already reference it.
   */
  recruiterFeedback: string[];
}

/** Counts occurrences and returns the most common labels, capped. */
function topLabels(values: (string | null)[], limit: number): string[] {
  const counts = new Map<string, { label: string; count: number }>();
  for (const value of values) {
    const label = value?.trim();
    if (!label) {
      continue;
    }
    const key = label.toLowerCase();
    const existing = counts.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      counts.set(key, { label, count: 1 });
    }
  }
  return [...counts.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
    .map((entry) => entry.label);
}

/**
 * Assembles the grounding context for Style Mentor from data the platform has
 * already computed — profile, portfolio, StyleSense tags, TrendPulse report. It
 * *reads* prior AI output rather than recomputing it, so the mentor rides on work
 * already paid for.
 */
export class MentorContextBuilder {
  constructor(
    private readonly profileRepo: IProfileRepository = profileRepository,
    private readonly projectRepo: IPortfolioProjectRepository = portfolioProjectRepository,
    private readonly analysisRepo: IAIAnalysisRepository = aiAnalysisRepository,
    private readonly trendRepo: ITrendScoreRepository = trendScoreRepository,
  ) {}

  async build(ownerId: string): Promise<MentorContext> {
    const [profile, projects, analyses, trend] = await Promise.all([
      this.profileRepo.findByUserId(ownerId),
      this.projectRepo.findAllByOwner(ownerId),
      this.analysisRepo.findCompletedByOwner(ownerId),
      this.trendRepo.findByOwner(ownerId),
    ]);

    if (!profile) {
      throw ApiError.badRequest('Create your profile before using Style Mentor');
    }

    // Newest projects first — the ones a designer most likely wants advice on.
    const recentProjects = [...projects]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, MAX_PROJECTS);

    return {
      displayName: profile.displayName,
      headline: profile.headline,
      bio: profile.bio,
      skills: profile.skills.slice(0, MAX_SKILLS),
      softwareSkills: profile.softwareSkills.slice(0, MAX_SKILLS),
      experienceYears: computeExperienceYears(profile.experience),
      experience: profile.experience
        .slice(0, MAX_EXPERIENCE)
        .map((entry) => ({ title: entry.title, company: entry.company })),
      education: profile.education
        .slice(0, MAX_EDUCATION)
        .map((entry) => ({ institute: entry.institute, degree: entry.degree })),
      careerGoals: profile.careerGoals,
      jobInterests: profile.jobInterests,
      projectCount: projects.length,
      analyzedImageCount: analyses.length,
      projects: recentProjects.map((project) => ({
        id: project.id as string,
        title: project.title,
        category: project.category,
        // The mentor advises on *presentation*, so "is there a description at all"
        // matters more than its contents — and costs a boolean instead of 3k chars.
        hasDescription: Boolean(project.description?.trim()),
        mediaCount: project.mediaCount,
        tags: project.aggregateAiTags.keywords.slice(0, 5),
        trendScore: project.latestTrendScore?.score ?? null,
      })),
      styleTags: topLabels(
        analyses.map((a) => a.style),
        MAX_TAGS,
      ),
      fabricTags: topLabels(
        analyses.map((a) => a.fabric),
        MAX_TAGS,
      ),
      colorTags: topLabels(
        analyses.flatMap((a) => a.colorPalette),
        MAX_TAGS,
      ),
      trend: trend
        ? {
            score: trend.overallScore,
            band: trend.overallScore >= 75 ? 'strong' : trend.overallScore >= 50 ? 'moderate' : 'emerging',
            datasetSeason: trend.datasetSeason,
            strengths: trend.strengths.slice(0, 5).map((s) => s.label),
            recommendations: trend.recommendations.slice(0, 5),
          }
        : null,
      recruiterFeedback: [],
    };
  }
}

/** The cache key: identical context ⇒ identical hash ⇒ zero-token cache hit. */
export function hashContext(context: MentorContext): string {
  return stableHash(context);
}

export const mentorContextBuilder = new MentorContextBuilder();
