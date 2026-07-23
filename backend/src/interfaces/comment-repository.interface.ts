import type { Types } from 'mongoose';
import type { CommentDocument, CommentTargetType } from '@models/comment.model';
import type { ModerationStatus } from '@models/moderation-status';
import type { CursorPayload } from '@utils/cursor-pagination';

export interface CreateCommentInput {
  authorId: Types.ObjectId;
  targetType: CommentTargetType;
  targetId: Types.ObjectId;
  text: string;
  parentCommentId: Types.ObjectId | null;
  mentionedUserIds: Types.ObjectId[];
}

export interface ICommentRepository {
  create(input: CreateCommentInput): Promise<CommentDocument>;
  findById(id: string): Promise<CommentDocument | null>;
  updateText(id: string, text: string, mentionedUserIds: Types.ObjectId[]): Promise<CommentDocument | null>;
  deleteById(id: string): Promise<void>;
  /** Top-level comments on a target, newest first (over-fetches by one — see cursor-pagination.ts). */
  listTopLevel(
    targetType: CommentTargetType,
    targetId: string,
    cursor: CursorPayload | null,
    fetchLimit: number,
  ): Promise<CommentDocument[]>;
  /** Replies to one comment, oldest first (a reply thread reads chronologically). */
  listReplies(parentCommentId: string, cursor: CursorPayload | null, fetchLimit: number): Promise<CommentDocument[]>;
  incrementLikesCount(id: string, delta: number): Promise<void>;
  incrementRepliesCount(id: string, delta: number): Promise<void>;
  /** Sprint 16 (Admin Panel) — ModerationService's hide/remove/restore action. */
  setModerationStatus(id: string, status: ModerationStatus): Promise<void>;
}
