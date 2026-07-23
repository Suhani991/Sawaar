import { Types } from 'mongoose';
import { PostModel, type PostDocument } from '@models/post.model';
import type {
  CreatePostInput,
  IPostRepository,
  PostCountField,
  UpdatePostInput,
} from '@interfaces/post-repository.interface';
import { cursorFilterDesc, type CursorPayload } from '@utils/cursor-pagination';
import { PUBLIC_MODERATION_FILTER, type ModerationStatus } from '@models/moderation-status';

const PUBLISHED = { status: 'published', ...PUBLIC_MODERATION_FILTER } as const;

export class PostRepository implements IPostRepository {
  async create(input: CreatePostInput): Promise<PostDocument> {
    return PostModel.create(input);
  }

  async findById(id: string): Promise<PostDocument | null> {
    return PostModel.findById(id);
  }

  async updateById(id: string, input: UpdatePostInput): Promise<PostDocument | null> {
    return PostModel.findByIdAndUpdate(id, { $set: input }, { new: true });
  }

  async deleteById(id: string): Promise<void> {
    await PostModel.deleteOne({ _id: id });
  }

  async listByAuthor(
    authorId: string,
    cursor: CursorPayload | null,
    fetchLimit: number,
  ): Promise<PostDocument[]> {
    const query = {
      authorId,
      ...cursorFilterDesc(cursor, 'createdAt', (v) => new Date(v)),
    };
    return PostModel.find(query).sort({ createdAt: -1, _id: -1 }).limit(fetchLimit);
  }

  async listLatest(cursor: CursorPayload | null, fetchLimit: number): Promise<PostDocument[]> {
    const query = { ...PUBLISHED, ...cursorFilterDesc(cursor, 'createdAt', (v) => new Date(v)) };
    return PostModel.find(query).sort({ createdAt: -1, _id: -1 }).limit(fetchLimit);
  }

  async listByAuthors(
    authorIds: string[],
    cursor: CursorPayload | null,
    fetchLimit: number,
  ): Promise<PostDocument[]> {
    if (authorIds.length === 0) {
      return [];
    }
    const query = {
      ...PUBLISHED,
      authorId: { $in: authorIds },
      ...cursorFilterDesc(cursor, 'createdAt', (v) => new Date(v)),
    };
    return PostModel.find(query).sort({ createdAt: -1, _id: -1 }).limit(fetchLimit);
  }

  async listTrending(cursor: CursorPayload | null, fetchLimit: number): Promise<PostDocument[]> {
    const query = { ...PUBLISHED, ...cursorFilterDesc(cursor, 'trendingScore') };
    return PostModel.find(query).sort({ trendingScore: -1, _id: -1 }).limit(fetchLimit);
  }

  async listByHashtagOverlap(
    interestTags: string[],
    cursor: CursorPayload | null,
    fetchLimit: number,
  ): Promise<PostDocument[]> {
    if (interestTags.length === 0) {
      return [];
    }
    const query = {
      ...PUBLISHED,
      hashtags: { $in: interestTags },
      ...cursorFilterDesc(cursor, 'trendingScore'),
    };
    return PostModel.find(query).sort({ trendingScore: -1, _id: -1 }).limit(fetchLimit);
  }

  async listEditorsPicks(cursor: CursorPayload | null, fetchLimit: number): Promise<PostDocument[]> {
    const query = {
      ...PUBLISHED,
      isEditorsPick: true,
      ...cursorFilterDesc(cursor, 'createdAt', (v) => new Date(v)),
    };
    return PostModel.find(query).sort({ createdAt: -1, _id: -1 }).limit(fetchLimit);
  }

  /**
   * Sorted chronologically (createdAt), not by $text relevance — keeping every
   * listing on the same cursor semantics (sortValue = createdAt) rather than
   * mixing a relevance-ranked sort with a time-based cursor, which would make
   * "next page" ill-defined (relevance order isn't monotonic in time).
   */
  async search(query: string, cursor: CursorPayload | null, fetchLimit: number): Promise<PostDocument[]> {
    const filter = {
      ...PUBLISHED,
      $text: { $search: query },
      ...cursorFilterDesc(cursor, 'createdAt', (v) => new Date(v)),
    };
    return PostModel.find(filter).sort({ createdAt: -1, _id: -1 }).limit(fetchLimit);
  }

  async incrementCount(id: string, field: PostCountField, delta: number): Promise<void> {
    await PostModel.updateOne({ _id: id }, { $inc: { [field]: delta } });
  }

  async setTrendingScore(id: string, score: number): Promise<void> {
    await PostModel.updateOne({ _id: id }, { $set: { trendingScore: score } });
  }

  async setEditorsPick(id: string, value: boolean): Promise<void> {
    await PostModel.updateOne({ _id: id }, { $set: { isEditorsPick: value } });
  }

  async getTopAuthors(limit: number, sinceDate?: Date): Promise<Array<{ authorId: string; count: number }>> {
    const match: Record<string, unknown> = { ...PUBLISHED };
    if (sinceDate) {
      match.createdAt = { $gte: sinceDate };
    }
    const rows = await PostModel.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: match },
      { $group: { _id: '$authorId', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: limit },
    ]);
    return rows.map((row) => ({ authorId: row._id.toString(), count: row.count }));
  }

  async sumEngagementByAuthor(
    authorId: string,
  ): Promise<{ views: number; likes: number; comments: number; bookmarks: number; shares: number }> {
    const rows = await PostModel.aggregate<{
      views: number;
      likes: number;
      comments: number;
      bookmarks: number;
      shares: number;
    }>([
      { $match: { authorId: new Types.ObjectId(authorId), ...PUBLISHED } },
      {
        $group: {
          _id: null,
          views: { $sum: '$viewsCount' },
          likes: { $sum: '$likesCount' },
          comments: { $sum: '$commentsCount' },
          bookmarks: { $sum: '$bookmarksCount' },
          shares: { $sum: '$sharesCount' },
        },
      },
    ]);
    return rows[0] ?? { views: 0, likes: 0, comments: 0, bookmarks: 0, shares: 0 };
  }

  async setModerationStatus(id: string, status: ModerationStatus): Promise<void> {
    await PostModel.updateOne({ _id: id }, { $set: { moderationStatus: status } });
  }

  async countAll(): Promise<number> {
    return PostModel.countDocuments({});
  }
}

export const postRepository = new PostRepository();
