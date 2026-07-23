import { ModerationActionModel, type ModerationActionDocument, type ModerationTargetType } from '@models/moderation-action.model';
import type {
  CreateModerationActionInput,
  IModerationActionRepository,
} from '@interfaces/moderation-action-repository.interface';
import { cursorFilterDesc, type CursorPayload } from '@utils/cursor-pagination';

export class ModerationActionRepository implements IModerationActionRepository {
  async create(input: CreateModerationActionInput): Promise<ModerationActionDocument> {
    return ModerationActionModel.create(input);
  }

  async listByTarget(targetType: ModerationTargetType, targetId: string): Promise<ModerationActionDocument[]> {
    return ModerationActionModel.find({ targetType, targetId }).sort({ createdAt: -1 });
  }

  async listRecent(cursor: CursorPayload | null, fetchLimit: number): Promise<ModerationActionDocument[]> {
    const query = { ...cursorFilterDesc(cursor, 'createdAt', (v) => new Date(v)) };
    return ModerationActionModel.find(query).sort({ createdAt: -1, _id: -1 }).limit(fetchLimit);
  }
}

export const moderationActionRepository = new ModerationActionRepository();
