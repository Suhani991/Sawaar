import { LikeModel } from '@models/like.model';
import type { LikeTargetType } from '@models/like.model';
import type { ILikeRepository } from '@interfaces/like-repository.interface';

export class LikeRepository implements ILikeRepository {
  async create(userId: string, targetType: LikeTargetType, targetId: string): Promise<boolean> {
    try {
      await LikeModel.create({ userId, targetType, targetId });
      return true;
    } catch (error) {
      if (this.isDuplicateKeyError(error)) {
        return false;
      }
      throw error;
    }
  }

  async remove(userId: string, targetType: LikeTargetType, targetId: string): Promise<boolean> {
    const result = await LikeModel.deleteOne({ userId, targetType, targetId });
    return result.deletedCount > 0;
  }

  async exists(userId: string, targetType: LikeTargetType, targetId: string): Promise<boolean> {
    const doc = await LikeModel.exists({ userId, targetType, targetId });
    return doc !== null;
  }

  async findLikedTargetIds(
    userId: string,
    targetType: LikeTargetType,
    targetIds: string[],
  ): Promise<Set<string>> {
    if (targetIds.length === 0) {
      return new Set();
    }
    const rows = await LikeModel.find({ userId, targetType, targetId: { $in: targetIds } })
      .select('targetId')
      .lean();
    return new Set(rows.map((row) => row.targetId.toString()));
  }

  private isDuplicateKeyError(error: unknown): boolean {
    return typeof error === 'object' && error !== null && (error as { code?: number }).code === 11000;
  }
}

export const likeRepository = new LikeRepository();
