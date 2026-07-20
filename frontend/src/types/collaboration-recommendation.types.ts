import type { DesignerSummary } from '@/types/talentmatch.types';

export interface CollaborationScoreBreakdown {
  requiredSkills: number;
  styleSenseTags: number;
  portfolioCategory: number;
  trendScore: number;
  portfolioQuality: number;
  softwareSkills: number;
  education: number;
}

export interface RecommendedCollaborator {
  designer: DesignerSummary;
  score: number;
  breakdown: CollaborationScoreBreakdown;
  matchedSkills: string[];
  missingSkills: string[];
  portfolioStrength: number;
  reasons: string[];
}

export interface SkillSuggestion {
  skill: string;
  count: number;
}
