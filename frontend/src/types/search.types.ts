import type { PublicProfile, ProfileAvailability } from '@/types/profile.types';
import type { PortfolioProject } from '@/types/portfolio.types';
import type { Job } from '@/types/job.types';
import type { Post } from '@/types/feed.types';
import type { Collaboration } from '@/types/collaboration.types';

export type SearchCategory = 'all' | 'designers' | 'portfolios' | 'jobs' | 'posts' | 'collaborations';

export interface MatchedTerm {
  term: string;
  field: string;
}

export interface GlobalSearchResult {
  designers: PublicProfile[];
  portfolios: PortfolioProject[];
  jobs: Job[];
  posts: Post[];
  collaborations: Collaboration[];
  matchedTerms: MatchedTerm[];
  suggestedCategory: SearchCategory | null;
}

export interface DesignerSearchFilters {
  q?: string;
  skills?: string[];
  softwareSkills?: string[];
  city?: string;
  country?: string;
  educationQuery?: string;
  availability?: ProfileAvailability;
  minExperienceYears?: number;
}

export interface PortfolioSearchFilters {
  q?: string;
  category?: string;
  garmentType?: string;
  style?: string;
  fabric?: string;
  color?: string;
  season?: string;
  occasion?: string;
  pattern?: string;
  styleSenseTag?: string;
  minTrendScore?: number;
}

export interface JobSearchFilters {
  q?: string;
  skill?: string;
  category?: string;
  type?: 'full-time' | 'part-time' | 'freelance' | 'internship';
  experienceLevel?: 'entry' | 'mid' | 'senior';
  city?: string;
  remote?: boolean;
  minSalary?: number;
  maxSalary?: number;
}

export interface CollaborationSearchFilters {
  q?: string;
  skill?: string;
  category?: string;
  projectType?: 'personal' | 'commercial' | 'competition' | 'student' | 'other';
  sort?: 'newest' | 'popular';
  hasOpenPositions?: boolean;
}

export interface AutocompleteSuggestion {
  text: string;
  count: number;
}

export interface RecommendedJob {
  job: Job;
  score: number;
  matchedSkills: string[];
  missingSkills: string[];
  summary: string;
}

export interface SearchHistoryEntry {
  id: string;
  type: 'search' | 'view';
  query: string | null;
  category: SearchCategory | null;
  entityType: string | null;
  entityId: string | null;
  resultCount: number | null;
  createdAt: string;
}

export interface SavedSearch {
  id: string;
  name: string | null;
  category: SearchCategory;
  query: string | null;
  filters: Record<string, unknown>;
  createdAt: string;
}
