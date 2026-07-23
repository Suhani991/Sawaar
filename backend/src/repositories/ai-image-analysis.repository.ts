import type { PipelineStage } from 'mongoose';
import { AIImageAnalysisModel, type AIImageAnalysisDocument, type AnalysisStatus } from '@models/ai-image-analysis.model';
import type {
  CreateAnalysisInput,
  IAIAnalysisRepository,
} from '@interfaces/ai-analysis-repository.interface';
import type { AnalysisResultFields } from '@interfaces/vision-service.interface';

export class AIImageAnalysisRepository implements IAIAnalysisRepository {
  async create(input: CreateAnalysisInput): Promise<AIImageAnalysisDocument> {
    return AIImageAnalysisModel.create({ ...input, status: 'pending' });
  }

  async findById(id: string): Promise<AIImageAnalysisDocument | null> {
    return AIImageAnalysisModel.findById(id);
  }

  async findByMediaId(mediaId: string): Promise<AIImageAnalysisDocument | null> {
    return AIImageAnalysisModel.findOne({ mediaId });
  }

  async findByMediaIds(mediaIds: string[]): Promise<AIImageAnalysisDocument[]> {
    if (mediaIds.length === 0) {
      return [];
    }
    return AIImageAnalysisModel.find({ mediaId: { $in: mediaIds } });
  }

  async markCompleted(
    id: string,
    result: AnalysisResultFields,
    isRetryAttempt: boolean,
  ): Promise<AIImageAnalysisDocument | null> {
    return AIImageAnalysisModel.findByIdAndUpdate(
      id,
      {
        $set: { ...result, status: 'completed', errorMessage: null, analyzedAt: new Date() },
        ...(isRetryAttempt ? { $inc: { retryCount: 1 } } : {}),
      },
      { new: true },
    );
  }

  async markFailed(
    id: string,
    errorMessage: string,
    isRetryAttempt: boolean,
  ): Promise<AIImageAnalysisDocument | null> {
    return AIImageAnalysisModel.findByIdAndUpdate(
      id,
      {
        $set: { status: 'failed', errorMessage },
        ...(isRetryAttempt ? { $inc: { retryCount: 1 } } : {}),
      },
      { new: true },
    );
  }

  async findCompletedByOwner(ownerId: string): Promise<AIImageAnalysisDocument[]> {
    return AIImageAnalysisModel.find({ ownerId, status: 'completed' }).limit(500);
  }

  async deleteByMediaId(mediaId: string): Promise<void> {
    await AIImageAnalysisModel.deleteOne({ mediaId });
  }

  async getFieldDistribution(
    field: 'style' | 'fabric' | 'colorPalette' | 'keywords',
    limit: number,
    sinceDate?: Date,
  ): Promise<Array<{ term: string; count: number }>> {
    const match: Record<string, unknown> = { status: 'completed' };
    if (sinceDate) {
      match.analyzedAt = { $gte: sinceDate };
    }
    const isArrayField = field === 'colorPalette' || field === 'keywords';
    const pipeline: PipelineStage[] = [{ $match: match }];
    if (isArrayField) {
      pipeline.push({ $unwind: `$${field}` });
    } else {
      // Scalar fields are nullable — never group a "no tag detected" null into the ranking.
      pipeline.push({ $match: { [field]: { $ne: null } } });
    }
    pipeline.push(
      { $group: { _id: `$${field}`, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: limit },
    );
    const rows = await AIImageAnalysisModel.aggregate<{ _id: string; count: number }>(pipeline);
    return rows.map((row) => ({ term: row._id, count: row.count }));
  }

  async countByStatus(status?: AnalysisStatus): Promise<number> {
    return AIImageAnalysisModel.countDocuments(status ? { status } : {});
  }

  async listRecentByStatus(status: AnalysisStatus, limit: number): Promise<AIImageAnalysisDocument[]> {
    return AIImageAnalysisModel.find({ status }).sort({ updatedAt: -1 }).limit(limit);
  }
}

export const aiAnalysisRepository = new AIImageAnalysisRepository();
