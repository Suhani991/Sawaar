import type { IFollowRepository } from '@interfaces/follow-repository.interface';
import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import { followRepository } from '@repositories/follow.repository';
import { profileRepository } from '@repositories/profile.repository';
import { userRepository } from '@repositories/user.repository';
import { ApiError } from '@utils/ApiError';
import { emitAppEvent } from '@events/app-events';

const MAX_FOLLOWING_IDS = 2000;

export class FollowService {
  constructor(
    private readonly followRepo: IFollowRepository = followRepository,
    private readonly profileRepo: IProfileRepository = profileRepository,
    private readonly userRepo: IUserRepository = userRepository,
  ) {}

  async toggleFollow(followerId: string, followingId: string): Promise<{ following: boolean }> {
    if (followerId === followingId) {
      throw ApiError.badRequest('You cannot follow yourself');
    }

    const targetUser = await this.userRepo.findById(followingId);
    if (!targetUser) {
      throw ApiError.notFound('Designer not found');
    }

    const alreadyFollowing = await this.followRepo.exists(followerId, followingId);
    if (alreadyFollowing) {
      const removed = await this.followRepo.remove(followerId, followingId);
      if (removed) {
        await Promise.all([
          this.profileRepo.incrementFollowingCount(followerId, -1),
          this.profileRepo.incrementFollowersCount(followingId, -1),
        ]);
      }
      return { following: false };
    }

    const created = await this.followRepo.create(followerId, followingId);
    if (created) {
      await Promise.all([
        this.profileRepo.incrementFollowingCount(followerId, 1),
        this.profileRepo.incrementFollowersCount(followingId, 1),
      ]);
      emitAppEvent('feed.new_follower', { recipientId: followingId, actorId: followerId });
    }
    return { following: created };
  }

  async isFollowing(followerId: string, followingId: string): Promise<boolean> {
    return this.followRepo.exists(followerId, followingId);
  }

  /** Every user this follower follows — feeds PostService's Following feed. */
  async listFollowingIds(followerId: string): Promise<string[]> {
    return this.followRepo.listFollowingIds(followerId, MAX_FOLLOWING_IDS);
  }
}

export const followService = new FollowService();
