export type ProjectVisibility = 'public' | 'private' | 'draft';
export type MediaType = 'image' | 'video';
export type MediaAiStatus = 'pending' | 'analyzed' | 'failed' | 'not_applicable';

export interface AggregateAiTags {
  garmentTypes: string[];
  styles: string[];
  colorPalette: string[];
  fabrics: string[];
  keywords: string[];
  seasons: string[];
  occasions: string[];
  patterns: string[];
  fashionCategories: string[];
}

export interface LatestTrendScore {
  score: number;
  confidence: number;
  computedAt: string;
}

export interface PortfolioProject {
  id: string;
  ownerId: string;
  title: string;
  description: string | null;
  category: string;
  subcategory: string | null;
  tags: string[];
  designProcess: string | null;
  materialsUsed: string[];
  projectDate: string | null;
  visibility: ProjectVisibility;
  thumbnailMediaId: string | null;
  thumbnailUrl: string | null;
  mediaCount: number;
  aggregateAiTags: AggregateAiTags;
  latestTrendScore: LatestTrendScore | null;
  likesCount: number;
  commentsCount: number;
  bookmarksCount: number;
  viewsCount: number;
  createdAt: string;
  updatedAt: string;
}

export type AiAnalysisStatus = 'pending' | 'completed' | 'failed';

export interface AiAnalysis {
  id: string;
  mediaId: string;
  status: AiAnalysisStatus;
  provider: string;
  garmentType: string | null;
  style: string | null;
  colorPalette: string[];
  primaryColor: string | null;
  secondaryColors: string[];
  fabric: string | null;
  pattern: string | null;
  fit: string | null;
  sleeveType: string | null;
  neckline: string | null;
  occasion: string | null;
  season: string | null;
  genderCategory: string | null;
  fashionCategory: string | null;
  keywords: string[];
  confidenceScore: number | null;
  summary: string | null;
  errorMessage: string | null;
  retryCount: number;
  analyzedAt: string | null;
}

export interface PortfolioMedia {
  id: string;
  projectId: string;
  type: MediaType;
  url: string;
  thumbnailUrl: string | null;
  order: number;
  width: number | null;
  height: number | null;
  duration: number | null;
  aiStatus: MediaAiStatus;
  analysis: AiAnalysis | null;
  createdAt: string;
}

export interface ProjectWithMedia {
  project: PortfolioProject;
  media: PortfolioMedia[];
}

export interface CreateProjectPayload {
  title: string;
  description?: string;
  category: string;
  subcategory?: string;
  tags?: string[];
  designProcess?: string;
  materialsUsed?: string[];
  projectDate?: string;
  visibility?: ProjectVisibility;
}

export type UpdateProjectPayload = Partial<CreateProjectPayload>;

export interface ListPublicProjectsQuery {
  q?: string;
  category?: string;
  subcategory?: string;
  tags?: string;
  ownerUsername?: string;
  page?: number;
  limit?: number;
}
