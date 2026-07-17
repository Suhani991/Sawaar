import type { LikeTargetType } from '@models/like.model';

export interface ILikeRepository {
  /** Idempotent — returns false if already liked (no duplicate). */
  create(userId: string, targetType: LikeTargetType, targetId: string): Promise<boolean>;
  /** Idempotent — returns false if it wasn't liked. */
  remove(userId: string, targetType: LikeTargetType, targetId: string): Promise<boolean>;
  exists(userId: string, targetType: LikeTargetType, targetId: string): Promise<boolean>;
  /** Batch "which of these targets has this user liked" — avoids one query per card in a feed page. */
  findLikedTargetIds(
    userId: string,
    targetType: LikeTargetType,
    targetIds: string[],
  ): Promise<Set<string>>;
}
