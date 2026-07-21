import { FollowModel } from '@models/follow.model';
import type { IFollowRepository } from '@interfaces/follow-repository.interface';

export class FollowRepository implements IFollowRepository {
  async create(followerId: string, followingId: string): Promise<boolean> {
    try {
      await FollowModel.create({ followerId, followingId });
      return true;
    } catch (error) {
      // Duplicate key (E11000) — the edge already existed; idempotent no-op.
      if (this.isDuplicateKeyError(error)) {
        return false;
      }
      throw error;
    }
  }

  async remove(followerId: string, followingId: string): Promise<boolean> {
    const result = await FollowModel.deleteOne({ followerId, followingId });
    return result.deletedCount > 0;
  }

  async exists(followerId: string, followingId: string): Promise<boolean> {
    const doc = await FollowModel.exists({ followerId, followingId });
    return doc !== null;
  }

  async listFollowingIds(followerId: string, limit: number): Promise<string[]> {
    const rows = await FollowModel.find({ followerId })
      .select('followingId')
      .limit(limit)
      .lean();
    return rows.map((row) => row.followingId.toString());
  }

  async listFollowerIds(followingId: string, limit: number): Promise<string[]> {
    const rows = await FollowModel.find({ followingId })
      .select('followerId')
      .limit(limit)
      .lean();
    return rows.map((row) => row.followerId.toString());
  }

  private isDuplicateKeyError(error: unknown): boolean {
    return typeof error === 'object' && error !== null && (error as { code?: number }).code === 11000;
  }
}

export const followRepository = new FollowRepository();
