import type { AggregateAiTags, LatestTrendScore } from '@/types/portfolio.types';

export const POST_TYPES = [
  'fashion_showcase',
  'behind_the_scenes',
  'mood_board',
  'sketches',
  'collection_launch',
  'competition_entry',
  'design_process',
  'achievement',
  'collaboration_request',
] as const;

export type PostType = (typeof POST_TYPES)[number];
export type PostMediaType = 'image' | 'video';
export type PostVisibility = 'public' | 'followers';
export type PostStatus = 'draft' | 'published';

export interface PostMedia {
  url: string;
  publicId: string;
  type: PostMediaType;
  width: number | null;
  height: number | null;
  duration: number | null;
  order: number;
}

export interface LinkedProjectSummary {
  id: string;
  title: string;
  aggregateAiTags: AggregateAiTags;
  latestTrendScore: LatestTrendScore | null;
}

export interface Post {
  id: string;
  authorId: string;
  postType: PostType;
  text: string | null;
  media: PostMedia[];
  hashtags: string[];
  mentionedUserIds: string[];
  linkedPortfolioProjectId: string | null;
  linkedProject: LinkedProjectSummary | null;
  visibility: PostVisibility;
  status: PostStatus;
  likesCount: number;
  commentsCount: number;
  bookmarksCount: number;
  viewsCount: number;
  sharesCount: number;
  isEditorsPick: boolean;
  trendingScore: number;
  likedByMe: boolean;
  bookmarkedByMe: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePostPayload {
  postType: PostType;
  text?: string;
  hashtags?: string[];
  linkedPortfolioProjectId?: string;
  visibility?: PostVisibility;
  status?: PostStatus;
}

export type UpdatePostPayload = Partial<Omit<CreatePostPayload, 'status'>>;

export type CommentTargetType = 'post' | 'portfolioProject';

export interface Comment {
  id: string;
  authorId: string;
  targetType: CommentTargetType;
  targetId: string;
  text: string;
  parentCommentId: string | null;
  mentionedUserIds: string[];
  likesCount: number;
  repliesCount: number;
  isEdited: boolean;
  createdAt: string;
}

export interface FeedQuery {
  cursor?: string;
  limit?: number;
}

export const POST_TYPE_LABELS: Record<PostType, string> = {
  fashion_showcase: 'Fashion Showcase',
  behind_the_scenes: 'Behind the Scenes',
  mood_board: 'Mood Board',
  sketches: 'Sketches',
  collection_launch: 'Collection Launch',
  competition_entry: 'Competition Entry',
  design_process: 'Design Process',
  achievement: 'Achievement',
  collaboration_request: 'Collaboration Request',
};
