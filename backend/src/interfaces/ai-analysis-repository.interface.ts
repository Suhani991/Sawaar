import type { Types } from 'mongoose';
import type { AIImageAnalysisDocument, AnalysisStatus } from '@models/ai-image-analysis.model';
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
  /**
   * Every *completed* StyleSense analysis a designer owns — TrendPulse's raw
   * input. Uses the denormalized `ownerId` (no join through media/projects) and
   * only returns completed records, since pending/failed ones carry no tags to
   * score against. Capped defensively; a designer's own portfolio is small.
   */
  findCompletedByOwner(ownerId: string): Promise<AIImageAnalysisDocument[]>;
  deleteByMediaId(mediaId: string): Promise<void>;
  /**
   * Sprint 15 (Analytics) — "Trending Colors/Fabrics/Styles"/"Most Used AI
   * Tags" (Community Analytics). One generic method for all four since
   * they're the same shape query against a different field; `colorPalette`
   * and `keywords` are arrays (unwound), the others are scalars.
   */
  getFieldDistribution(
    field: 'style' | 'fabric' | 'colorPalette' | 'keywords',
    limit: number,
    sinceDate?: Date,
  ): Promise<Array<{ term: string; count: number }>>;
  /** Sprint 16 (Admin Panel/AI Monitoring) — StyleSense queue depth: total, or scoped by status. */
  countByStatus(status?: AnalysisStatus): Promise<number>;
  /** Sprint 16 (Admin Panel/AI Monitoring) — "Failed AI Requests" list, newest first. */
  listRecentByStatus(status: AnalysisStatus, limit: number): Promise<AIImageAnalysisDocument[]>;
}
