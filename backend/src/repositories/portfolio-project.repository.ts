import { Types } from 'mongoose';
import {
  PortfolioProjectModel,
  type IAggregateAiTags,
  type ILatestTrendScore,
  type PortfolioProjectDocument,
} from '@models/portfolio-project.model';
import type {
  CreateProjectInput,
  IPortfolioProjectRepository,
  PortfolioSearchFilters,
  ProjectListResult,
  PublicProjectFilters,
  UpdateProjectInput,
} from '@interfaces/portfolio-project-repository.interface';
import type { NormalizedPagination } from '@utils/pagination';
import { cursorFilterDesc, type CursorPayload } from '@utils/cursor-pagination';
import { escapeRegex } from '@utils/text';
import { PUBLIC_MODERATION_FILTER, type ModerationStatus } from '@models/moderation-status';

function tagPattern(value: string): RegExp {
  return new RegExp(escapeRegex(value.trim()), 'i');
}

export class PortfolioProjectRepository implements IPortfolioProjectRepository {
  async create(input: CreateProjectInput): Promise<PortfolioProjectDocument> {
    return PortfolioProjectModel.create(input);
  }

  async findById(id: string): Promise<PortfolioProjectDocument | null> {
    return PortfolioProjectModel.findById(id);
  }

  async updateById(
    id: string,
    input: UpdateProjectInput,
  ): Promise<PortfolioProjectDocument | null> {
    return PortfolioProjectModel.findByIdAndUpdate(id, { $set: input }, { new: true });
  }

  async deleteById(id: string): Promise<void> {
    await PortfolioProjectModel.deleteOne({ _id: id });
  }

  async incrementMediaCount(id: string, delta: number): Promise<void> {
    await PortfolioProjectModel.updateOne({ _id: id }, { $inc: { mediaCount: delta } });
  }

  async incrementEngagementCount(
    id: string,
    field: 'likesCount' | 'commentsCount' | 'bookmarksCount',
    delta: number,
  ): Promise<void> {
    await PortfolioProjectModel.updateOne({ _id: id }, { $inc: { [field]: delta } });
  }

  async incrementViewsCount(id: string, delta: number): Promise<void> {
    await PortfolioProjectModel.updateOne({ _id: id }, { $inc: { viewsCount: delta } });
  }

  async setThumbnail(
    id: string,
    mediaId: string | null,
    thumbnailUrl: string | null,
  ): Promise<void> {
    await PortfolioProjectModel.updateOne(
      { _id: id },
      { $set: { thumbnailMediaId: mediaId, thumbnailUrl } },
    );
  }

  async updateAggregateAiTags(id: string, tags: IAggregateAiTags): Promise<void> {
    await PortfolioProjectModel.updateOne({ _id: id }, { $set: { aggregateAiTags: tags } });
  }

  async updateLatestTrendScore(id: string, snapshot: ILatestTrendScore): Promise<void> {
    await PortfolioProjectModel.updateOne({ _id: id }, { $set: { latestTrendScore: snapshot } });
  }

  async findAllByOwner(ownerId: string): Promise<PortfolioProjectDocument[]> {
    // A designer's own portfolio is inherently small; the cap is a defensive
    // ceiling, not an expected limit in practice.
    return PortfolioProjectModel.find({ ownerId }).limit(200);
  }

  async listByOwner(ownerId: string, pagination: NormalizedPagination): Promise<ProjectListResult> {
    const query = { ownerId };

    const [items, totalItems] = await Promise.all([
      PortfolioProjectModel.find(query)
        .sort({ createdAt: -1 })
        .skip(pagination.skip)
        .limit(pagination.limit),
      PortfolioProjectModel.countDocuments(query),
    ]);

    return { items, totalItems };
  }

  async listPublic(
    filters: PublicProjectFilters,
    pagination: NormalizedPagination,
  ): Promise<ProjectListResult> {
    const query: Record<string, unknown> = { visibility: 'public', ...PUBLIC_MODERATION_FILTER };

    if (filters.ownerId) {
      query.ownerId = filters.ownerId;
    }
    if (filters.category) {
      query.category = filters.category;
    }
    if (filters.subcategory) {
      query.subcategory = filters.subcategory;
    }
    if (filters.tags?.length) {
      query.tags = { $in: filters.tags };
    }
    if (filters.q) {
      query.$text = { $search: filters.q };
    }

    const [items, totalItems] = await Promise.all([
      PortfolioProjectModel.find(query)
        .sort(filters.q ? { score: { $meta: 'textScore' } } : { createdAt: -1 })
        .skip(pagination.skip)
        .limit(pagination.limit),
      PortfolioProjectModel.countDocuments(query),
    ]);

    return { items, totalItems };
  }

  async searchAdvanced(
    filters: PortfolioSearchFilters,
    cursor: CursorPayload | null,
    fetchLimit: number,
  ): Promise<PortfolioProjectDocument[]> {
    const query: Record<string, unknown> = {
      visibility: 'public',
      ...PUBLIC_MODERATION_FILTER,
      ...cursorFilterDesc(cursor, 'createdAt', (v) => new Date(v)),
    };

    if (filters.category) {
      query.category = filters.category;
    }
    // Case-insensitive substring match, not exact equality — StyleSense's AI
    // tags are free-form model output (see visionAnalysisSchema), never a
    // fixed enum, so "Gown"/"gown"/"evening gown" all need to match a
    // `garmentType: 'gown'` filter rather than only an exact-cased literal.
    if (filters.garmentType) {
      query['aggregateAiTags.garmentTypes'] = tagPattern(filters.garmentType);
    }
    if (filters.style) {
      query['aggregateAiTags.styles'] = tagPattern(filters.style);
    }
    if (filters.fabric) {
      query['aggregateAiTags.fabrics'] = tagPattern(filters.fabric);
    }
    if (filters.color) {
      query['aggregateAiTags.colorPalette'] = tagPattern(filters.color);
    }
    if (filters.season) {
      query['aggregateAiTags.seasons'] = tagPattern(filters.season);
    }
    if (filters.occasion) {
      query['aggregateAiTags.occasions'] = tagPattern(filters.occasion);
    }
    if (filters.pattern) {
      query['aggregateAiTags.patterns'] = tagPattern(filters.pattern);
    }
    if (filters.styleSenseTag) {
      query['aggregateAiTags.keywords'] = tagPattern(filters.styleSenseTag);
    }
    if (filters.minTrendScore !== undefined) {
      query['latestTrendScore.score'] = { $gte: filters.minTrendScore };
    }
    if (filters.q) {
      query.$text = { $search: filters.q };
    }

    // Chronological cursor, not textScore — same reasoning as PostRepository.search().
    return PortfolioProjectModel.find(query).sort({ createdAt: -1, _id: -1 }).limit(fetchLimit);
  }

  async listTrending(limit: number): Promise<PortfolioProjectDocument[]> {
    // Small, bounded collection relative to Messages/Notifications — a
    // query-time aggregation is cheap enough that this doesn't need a
    // persisted denormalized score the way Post.trendingScore does.
    // Aggregation results are plain objects (no hydrated Mongoose methods),
    // so this only uses `.aggregate()` to rank ids, then re-fetches real
    // documents via `.find()` — same two-step shape as
    // CollaborationRepository.recommendForSkills.
    const ranked = await PortfolioProjectModel.aggregate<{ _id: Types.ObjectId }>([
      { $match: { visibility: 'public', ...PUBLIC_MODERATION_FILTER } },
      {
        $addFields: {
          _trendRank: {
            $add: [
              { $multiply: ['$likesCount', 2] },
              { $multiply: ['$commentsCount', 3] },
              { $multiply: ['$bookmarksCount', 2] },
            ],
          },
        },
      },
      { $sort: { _trendRank: -1, createdAt: -1 } },
      { $limit: limit },
      { $project: { _id: 1 } },
    ]);
    const ids = ranked.map((row) => row._id);
    const docs = await PortfolioProjectModel.find({ _id: { $in: ids } });
    const byId = new Map(docs.map((doc) => [doc.id as string, doc]));
    return ids.map((id) => byId.get(id.toString())).filter((doc): doc is PortfolioProjectDocument => Boolean(doc));
  }

  async getCategoryDistribution(limit: number): Promise<Array<{ term: string; count: number }>> {
    const rows = await PortfolioProjectModel.aggregate<{ _id: string; count: number }>([
      { $match: { visibility: 'public', ...PUBLIC_MODERATION_FILTER } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: limit },
    ]);
    return rows.map((row) => ({ term: row._id, count: row.count }));
  }

  async getTopOwners(limit: number, sinceDate?: Date): Promise<Array<{ ownerId: string; count: number }>> {
    const match: Record<string, unknown> = { visibility: 'public', ...PUBLIC_MODERATION_FILTER };
    if (sinceDate) {
      match.createdAt = { $gte: sinceDate };
    }
    const rows = await PortfolioProjectModel.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: match },
      { $group: { _id: '$ownerId', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: limit },
    ]);
    return rows.map((row) => ({ ownerId: row._id.toString(), count: row.count }));
  }

  async sumEngagementByOwner(
    ownerId: string,
  ): Promise<{ views: number; likes: number; comments: number; bookmarks: number }> {
    const rows = await PortfolioProjectModel.aggregate<{
      views: number;
      likes: number;
      comments: number;
      bookmarks: number;
    }>([
      { $match: { ownerId: new Types.ObjectId(ownerId) } },
      {
        $group: {
          _id: null,
          views: { $sum: '$viewsCount' },
          likes: { $sum: '$likesCount' },
          comments: { $sum: '$commentsCount' },
          bookmarks: { $sum: '$bookmarksCount' },
        },
      },
    ]);
    return rows[0] ?? { views: 0, likes: 0, comments: 0, bookmarks: 0 };
  }

  async setModerationStatus(id: string, status: ModerationStatus): Promise<void> {
    await PortfolioProjectModel.updateOne({ _id: id }, { $set: { moderationStatus: status } });
  }

  async countAll(): Promise<number> {
    return PortfolioProjectModel.countDocuments({});
  }
}

export const portfolioProjectRepository = new PortfolioProjectRepository();
