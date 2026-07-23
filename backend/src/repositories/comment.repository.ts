import { CommentModel, type CommentDocument } from '@models/comment.model';
import type { CommentTargetType } from '@models/comment.model';
import type { ModerationStatus } from '@models/moderation-status';
import type { CreateCommentInput, ICommentRepository } from '@interfaces/comment-repository.interface';
import { cursorFilterAsc, cursorFilterDesc, type CursorPayload } from '@utils/cursor-pagination';
import { PUBLIC_MODERATION_FILTER } from '@models/moderation-status';

export class CommentRepository implements ICommentRepository {
  async create(input: CreateCommentInput): Promise<CommentDocument> {
    return CommentModel.create(input);
  }

  async findById(id: string): Promise<CommentDocument | null> {
    return CommentModel.findById(id);
  }

  async updateText(
    id: string,
    text: string,
    mentionedUserIds: CreateCommentInput['mentionedUserIds'],
  ): Promise<CommentDocument | null> {
    return CommentModel.findByIdAndUpdate(
      id,
      { $set: { text, mentionedUserIds, isEdited: true } },
      { new: true },
    );
  }

  async deleteById(id: string): Promise<void> {
    await CommentModel.deleteOne({ _id: id });
  }

  async listTopLevel(
    targetType: CommentTargetType,
    targetId: string,
    cursor: CursorPayload | null,
    fetchLimit: number,
  ): Promise<CommentDocument[]> {
    const query = {
      targetType,
      targetId,
      parentCommentId: null,
      ...PUBLIC_MODERATION_FILTER,
      ...cursorFilterDesc(cursor, 'createdAt', (v) => new Date(v)),
    };
    return CommentModel.find(query).sort({ createdAt: -1, _id: -1 }).limit(fetchLimit);
  }

  async listReplies(
    parentCommentId: string,
    cursor: CursorPayload | null,
    fetchLimit: number,
  ): Promise<CommentDocument[]> {
    const query = {
      parentCommentId,
      ...PUBLIC_MODERATION_FILTER,
      ...cursorFilterAsc(cursor, 'createdAt', (v) => new Date(v)),
    };
    return CommentModel.find(query).sort({ createdAt: 1, _id: 1 }).limit(fetchLimit);
  }

  async incrementLikesCount(id: string, delta: number): Promise<void> {
    await CommentModel.updateOne({ _id: id }, { $inc: { likesCount: delta } });
  }

  async incrementRepliesCount(id: string, delta: number): Promise<void> {
    await CommentModel.updateOne({ _id: id }, { $inc: { repliesCount: delta } });
  }

  async setModerationStatus(id: string, status: ModerationStatus): Promise<void> {
    await CommentModel.updateOne({ _id: id }, { $set: { moderationStatus: status } });
  }
}

export const commentRepository = new CommentRepository();
