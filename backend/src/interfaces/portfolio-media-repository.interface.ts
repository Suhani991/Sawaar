import type { Types } from 'mongoose';
import type {
  MediaAiStatus,
  MediaType,
  PortfolioMediaDocument,
} from '@models/portfolio-media.model';

export interface CreateMediaInput {
  projectId: Types.ObjectId;
  ownerId: Types.ObjectId;
  type: MediaType;
  url: string;
  publicId: string;
  thumbnailUrl?: string;
  order: number;
  width?: number;
  height?: number;
  duration?: number;
  bytes?: number;
  format?: string;
  /** Caller must set this explicitly — the schema's own default ('pending') doesn't know the media type. */
  aiStatus: MediaAiStatus;
}

export interface ReplaceMediaInput {
  type: MediaType;
  url: string;
  publicId: string;
  thumbnailUrl?: string;
  width?: number;
  height?: number;
  duration?: number;
  bytes?: number;
  format?: string;
}

export interface IPortfolioMediaRepository {
  create(input: CreateMediaInput): Promise<PortfolioMediaDocument>;
  findById(id: string): Promise<PortfolioMediaDocument | null>;
  listByProject(projectId: string): Promise<PortfolioMediaDocument[]>;
  countByProject(projectId: string): Promise<number>;
  replaceById(id: string, input: ReplaceMediaInput): Promise<PortfolioMediaDocument | null>;
  setOrder(id: string, order: number): Promise<void>;
  updateAiStatus(
    id: string,
    aiStatus: MediaAiStatus,
    aiAnalysisId: string | null,
  ): Promise<void>;
  deleteById(id: string): Promise<void>;
  deleteByProjectId(projectId: string): Promise<void>;
}
