import {
  PortfolioProjectModel,
  type IAggregateAiTags,
  type ILatestTrendScore,
  type PortfolioProjectDocument,
} from '@models/portfolio-project.model';
import type {
  CreateProjectInput,
  IPortfolioProjectRepository,
  ProjectListResult,
  PublicProjectFilters,
  UpdateProjectInput,
} from '@interfaces/portfolio-project-repository.interface';
import type { NormalizedPagination } from '@utils/pagination';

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
    const query: Record<string, unknown> = { visibility: 'public' };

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
}

export const portfolioProjectRepository = new PortfolioProjectRepository();
