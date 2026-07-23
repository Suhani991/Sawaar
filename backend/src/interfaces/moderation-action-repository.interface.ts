import type { Types } from 'mongoose';
import type {
  ModerationActionDocument,
  ModerationActionType,
  ModerationTargetType,
} from '@models/moderation-action.model';
import type { CursorPayload } from '@utils/cursor-pagination';

export interface CreateModerationActionInput {
  moderatorId: Types.ObjectId;
  targetType: ModerationTargetType;
  targetId: Types.ObjectId;
  action: ModerationActionType;
  reportId?: Types.ObjectId;
  note?: string;
}

export interface IModerationActionRepository {
  create(input: CreateModerationActionInput): Promise<ModerationActionDocument>;
  /** Moderation history for a single entity, newest first. */
  listByTarget(targetType: ModerationTargetType, targetId: string): Promise<ModerationActionDocument[]>;
  /** The moderation queue's own action log, across every target type, newest first. */
  listRecent(cursor: CursorPayload | null, fetchLimit: number): Promise<ModerationActionDocument[]>;
}
