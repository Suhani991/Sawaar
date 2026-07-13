import { AIImageAnalysisModel, type AIImageAnalysisDocument } from '@models/ai-image-analysis.model';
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
}

export const aiAnalysisRepository = new AIImageAnalysisRepository();
