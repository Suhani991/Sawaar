import type { Types } from 'mongoose';
import type { AIImageAnalysisDocument } from '@models/ai-image-analysis.model';
import type { AnalysisResultFields } from '@interfaces/vision-service.interface';

export interface CreateAnalysisInput {
  mediaId: Types.ObjectId;
  projectId: Types.ObjectId;
  ownerId: Types.ObjectId;
  provider: string;
}

export interface IAIAnalysisRepository {
  create(input: CreateAnalysisInput): Promise<AIImageAnalysisDocument>;
  findById(id: string): Promise<AIImageAnalysisDocument | null>;
  findByMediaId(mediaId: string): Promise<AIImageAnalysisDocument | null>;
  findByMediaIds(mediaIds: string[]): Promise<AIImageAnalysisDocument[]>;
  markCompleted(
    id: string,
    result: AnalysisResultFields,
    isRetryAttempt: boolean,
  ): Promise<AIImageAnalysisDocument | null>;
  markFailed(
    id: string,
    errorMessage: string,
    isRetryAttempt: boolean,
  ): Promise<AIImageAnalysisDocument | null>;
  deleteByMediaId(mediaId: string): Promise<void>;
}
