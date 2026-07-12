export type InterviewPriority = 'high' | 'medium' | 'low';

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

export interface DesignerSummary {
  userId: string;
  username: string;
  displayName: string;
  headline: string | null;
  photoUrl: string | null;
}

export interface TopProjectSummary {
  id: string;
  title: string;
  thumbnailUrl: string | null;
}

export interface JobRecommendation {
  id: string;
  jobId: string;
  designer: DesignerSummary;
  score: number;
  deterministicScore: number;
  confidence: number;
  matchedSkills: string[];
  missingSkills: string[];
  portfolioStrength: number;
  breakdown: ScoreBreakdown;
  summary: string;
  reasons: string[];
  interviewPriority: InterviewPriority;
  rank: number | null;
  topProject: TopProjectSummary | null;
  computedAt: string;
  expiresAt: string;
}

export interface RecommendationExplanation {
  summary: string;
  reasons: string[];
  breakdown: ScoreBreakdown;
  confidence: number;
  interviewPriority: InterviewPriority;
}

export interface GenerateRecommendationsResult {
  generated: number;
  skipped: boolean;
}

export interface ListRecommendationsQuery {
  minScore?: number;
  interviewPriority?: InterviewPriority;
  sort?: 'score' | 'rank' | 'computedAt';
  page?: number;
  limit?: number;
}
