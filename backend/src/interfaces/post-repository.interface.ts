import type { Types } from 'mongoose';
import type { IPostMedia, PostDocument, PostStatus, PostType, PostVisibility } from '@models/post.model';
import type { ModerationStatus } from '@models/moderation-status';
import type { CursorPayload } from '@utils/cursor-pagination';

export interface CreatePostInput {
  authorId: Types.ObjectId;
  postType: PostType;
  text?: string;
  media?: IPostMedia[];
  hashtags?: string[];
  mentionedUserIds?: Types.ObjectId[];
  linkedPortfolioProjectId?: Types.ObjectId;
  visibility?: PostVisibility;
  status?: PostStatus;
}

export type UpdatePostInput = Partial<Omit<CreatePostInput, 'authorId'>>;

export type PostCountField =
  | 'likesCount'
  | 'commentsCount'
  | 'bookmarksCount'
  | 'viewsCount'
  | 'sharesCount';

export interface IPostRepository {
  create(input: CreatePostInput): Promise<PostDocument>;
  findById(id: string): Promise<PostDocument | null>;
  updateById(id: string, input: UpdatePostInput): Promise<PostDocument | null>;
  deleteById(id: string): Promise<void>;

  /** "My posts" — includes drafts, since only the author ever sees this listing. */
  listByAuthor(authorId: string, cursor: CursorPayload | null, fetchLimit: number): Promise<PostDocument[]>;

  /** Latest feed — published + public/followers-visible-to-viewer, newest first. */
  listLatest(cursor: CursorPayload | null, fetchLimit: number): Promise<PostDocument[]>;

  /** Following feed — published posts by the given authors, newest first. */
  listByAuthors(
    authorIds: string[],
    cursor: CursorPayload | null,
    fetchLimit: number,
  ): Promise<PostDocument[]>;

  /** Trending feed — published, sorted by the denormalized trendingScore. */
  listTrending(cursor: CursorPayload | null, fetchLimit: number): Promise<PostDocument[]>;

  /** Recommended feed — published posts whose hashtags overlap the viewer's interest tags. */
  listByHashtagOverlap(
    interestTags: string[],
    cursor: CursorPayload | null,
    fetchLimit: number,
  ): Promise<PostDocument[]>;

  /** Editor's Picks — published + isEditorsPick, newest first. */
  listEditorsPicks(cursor: CursorPayload | null, fetchLimit: number): Promise<PostDocument[]>;

  /** Free-text search over published posts. */
  search(query: string, cursor: CursorPayload | null, fetchLimit: number): Promise<PostDocument[]>;

  incrementCount(id: string, field: PostCountField, delta: number): Promise<void>;
  setTrendingScore(id: string, score: number): Promise<void>;
  setEditorsPick(id: string, value: boolean): Promise<void>;
  /** Sprint 15 (Analytics) — "Most Active Designers": ranked by recent published-post volume. */
  getTopAuthors(limit: number, sinceDate?: Date): Promise<Array<{ authorId: string; count: number }>>;
  /** Sprint 15 (Analytics) — one round trip for an author's post-wide totals, feeding PortfolioMetrics. */
  sumEngagementByAuthor(
    authorId: string,
  ): Promise<{ views: number; likes: number; comments: number; bookmarks: number; shares: number }>;
  /** Sprint 16 (Admin Panel) — ModerationService's hide/remove/restore action. */
  setModerationStatus(id: string, status: ModerationStatus): Promise<void>;
  /** Sprint 16 (Admin Panel) — dashboard KPI: total posts platform-wide (published + draft). */
  countAll(): Promise<number>;
}
