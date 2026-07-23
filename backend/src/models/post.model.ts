import { Schema, model, type HydratedDocument, type Types } from 'mongoose';
import { MODERATION_STATUS_VALUES, type ModerationStatus } from '@models/moderation-status';

/**
 * Per docs/BACKEND_SPEC.md § 1.5 — a separate, lightweight, chronological
 * collection from PortfolioProject (curated, permanent work). Extended
 * additively with this sprint's explicit requirements: `postType` (the 9
 * editorial categories), `hashtags`/`mentionedUserIds`, `status` (drafts),
 * `viewsCount`/`sharesCount`, `isEditorsPick`, and `trendingScore`.
 *
 * `media` stays embedded exactly per § 1.5's own reasoning — small, bounded
 * (≤10), no independent AI-analysis or moderation lifecycle of its own. This
 * IS the sprint's requested "PostMedia model": a well-defined, reusable
 * sub-document type, not a 6th top-level collection (there is nothing that
 * needs to reference a post's media independently of the post itself, unlike
 * PortfolioMedia which StyleSense analyzes and moderates on its own timeline).
 */
export type PostVisibility = 'public' | 'followers';
export type PostStatus = 'draft' | 'published';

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

export interface IPostMedia {
  url: string;
  publicId: string;
  type: PostMediaType;
  width: number | null;
  height: number | null;
  duration: number | null;
  order: number;
}

export interface IPost {
  authorId: Types.ObjectId;
  postType: PostType;
  text: string | null;
  media: IPostMedia[];
  hashtags: string[];
  mentionedUserIds: Types.ObjectId[];
  linkedPortfolioProjectId: Types.ObjectId | null;
  visibility: PostVisibility;
  status: PostStatus;
  likesCount: number;
  commentsCount: number;
  bookmarksCount: number;
  viewsCount: number;
  sharesCount: number;
  isEditorsPick: boolean;
  /** Denormalized, recomputed on every engagement write — see services/feed/trending.ts. Never live-aggregated at read time. */
  trendingScore: number;
  /** Sprint 16 (Admin Panel) — moderation state; see models/moderation-status.ts. */
  moderationStatus: ModerationStatus;
  createdAt: Date;
  updatedAt: Date;
}

const MAX_MEDIA_ITEMS = 10;

const postMediaSchema = new Schema<IPostMedia>(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    type: { type: String, enum: ['image', 'video'], required: true },
    width: { type: Number, default: null },
    height: { type: Number, default: null },
    duration: { type: Number, default: null },
    order: { type: Number, default: 0, min: 0 },
  },
  { _id: false },
);

const postSchema = new Schema<IPost>(
  {
    authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    postType: { type: String, enum: POST_TYPES, required: true, default: 'fashion_showcase' },
    text: { type: String, maxlength: 3000, default: null },
    media: {
      type: [postMediaSchema],
      default: [],
      validate: {
        validator: (value: IPostMedia[]) => value.length <= MAX_MEDIA_ITEMS,
        message: `A post may have at most ${MAX_MEDIA_ITEMS} media items`,
      },
    },
    hashtags: { type: [String], default: [] },
    mentionedUserIds: { type: [Schema.Types.ObjectId], ref: 'User', default: [] },
    linkedPortfolioProjectId: {
      type: Schema.Types.ObjectId,
      ref: 'PortfolioProject',
      default: null,
    },
    visibility: { type: String, enum: ['public', 'followers'], default: 'public' },
    status: { type: String, enum: ['draft', 'published'], default: 'published' },
    likesCount: { type: Number, default: 0, min: 0 },
    commentsCount: { type: Number, default: 0, min: 0 },
    bookmarksCount: { type: Number, default: 0, min: 0 },
    viewsCount: { type: Number, default: 0, min: 0 },
    sharesCount: { type: Number, default: 0, min: 0 },
    isEditorsPick: { type: Boolean, default: false },
    trendingScore: { type: Number, default: 0 },
    moderationStatus: { type: String, enum: MODERATION_STATUS_VALUES, default: 'visible' },
  },
  { timestamps: true },
);

// "at least one of text/media" — not expressible via `required` alone.
postSchema.path('text').validate(function validateHasContent(this: { media?: IPostMedia[] }, text: string | null) {
  return Boolean(text?.trim()) || (this.media?.length ?? 0) > 0;
}, 'A post must have text or at least one media item');

postSchema.index({ authorId: 1, createdAt: -1 });
postSchema.index({ status: 1, createdAt: -1 }); // Latest feed
postSchema.index({ status: 1, trendingScore: -1 }); // Trending feed
postSchema.index({ status: 1, isEditorsPick: 1, createdAt: -1 }); // Editor's picks
postSchema.index({ hashtags: 1 }); // multikey — hashtag filter/search
postSchema.index({ linkedPortfolioProjectId: 1 });
postSchema.index({ text: 'text' }, { name: 'post_text_search_index' });

export type PostDocument = HydratedDocument<IPost>;
export const PostModel = model<IPost>('Post', postSchema);
