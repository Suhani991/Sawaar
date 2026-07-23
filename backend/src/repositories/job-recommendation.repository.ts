import {
  JobRecommendationModel,
  type JobRecommendationDocument,
} from '@models/job-recommendation.model';
import type {
  IJobRecommendationRepository,
  RecommendationListFilters,
  RecommendationListResult,
  RecommendationSort,
  UpsertRecommendationInput,
} from '@interfaces/job-recommendation-repository.interface';
import type { NormalizedPagination } from '@utils/pagination';

const SORT_FIELD: Record<RecommendationSort, string> = {
  score: 'score',
  rank: 'rank',
  computedAt: 'computedAt',
};

export class JobRecommendationRepository implements IJobRecommendationRepository {
  async upsert(input: UpsertRecommendationInput): Promise<JobRecommendationDocument> {
    const updated = await JobRecommendationModel.findOneAndUpdate(
      { jobId: input.jobId, designerId: input.designerId },
      { $set: input },
      { new: true, upsert: true },
    );
    // findOneAndUpdate with upsert always returns a document; the null case
    // is unreachable but TypeScript's return type doesn't know that.
    if (!updated) {
      throw new Error('Upsert unexpectedly returned no document');
    }
    return updated;
  }

  async findById(id: string): Promise<JobRecommendationDocument | null> {
    return JobRecommendationModel.findById(id);
  }

  async existsFreshByJob(jobId: string): Promise<boolean> {
    const count = await JobRecommendationModel.countDocuments({
      jobId,
      expiresAt: { $gt: new Date() },
    });
    return count > 0;
  }

  async countFreshByJobs(jobIds: string[]): Promise<number> {
    if (jobIds.length === 0) {
      return 0;
    }
    const rows = await JobRecommendationModel.distinct('designerId', {
      jobId: { $in: jobIds },
      expiresAt: { $gt: new Date() },
    });
    return rows.length;
  }

  async listByJob(
    jobId: string,
    filters: RecommendationListFilters,
    sort: RecommendationSort,
    pagination: NormalizedPagination,
  ): Promise<RecommendationListResult> {
    const query: Record<string, unknown> = { jobId };

    if (filters.minScore !== undefined) {
      query.score = { $gte: filters.minScore };
    }
    if (filters.interviewPriority) {
      query.interviewPriority = filters.interviewPriority;
    }

    const sortField = SORT_FIELD[sort];
    const sortDirection = sort === 'rank' ? 1 : -1;

    const [items, totalItems] = await Promise.all([
      JobRecommendationModel.find(query)
        .sort({ [sortField]: sortDirection })
        .skip(pagination.skip)
        .limit(pagination.limit),
      JobRecommendationModel.countDocuments(query),
    ]);

    return { items, totalItems };
  }

  async listByDesigner(designerId: string, limit: number): Promise<JobRecommendationDocument[]> {
    return JobRecommendationModel.find({ designerId, expiresAt: { $gt: new Date() } })
      .sort({ score: -1 })
      .limit(limit);
  }

  async countAll(): Promise<number> {
    return JobRecommendationModel.countDocuments({});
  }
}

export const jobRecommendationRepository = new JobRecommendationRepository();
