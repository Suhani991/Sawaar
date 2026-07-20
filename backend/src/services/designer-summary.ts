import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';

export interface DesignerSummary {
  userId: string;
  username: string;
  displayName: string;
  headline: string | null;
  photoUrl: string | null;
}

export const UNKNOWN_DESIGNER: DesignerSummary = {
  userId: '',
  username: '',
  displayName: 'Unknown designer',
  headline: null,
  photoUrl: null,
};

/**
 * Batch-builds designer display info for a page of results — one query per
 * repository regardless of how many designer ids are passed, avoiding the
 * N+1 a naive per-row lookup would cause. Shared by TalentMatchService
 * (candidate cards) and JobApplicationService (applicant list) so both
 * render designer identity the same way.
 */
export async function enrichDesigners(
  designerIds: string[],
  profileRepo: IProfileRepository,
  userRepo: IUserRepository,
): Promise<Map<string, DesignerSummary>> {
  const uniqueIds = Array.from(new Set(designerIds));
  const [profiles, users] = await Promise.all([
    profileRepo.findByUserIds(uniqueIds),
    userRepo.findByIds(uniqueIds),
  ]);

  const usernameById = new Map(users.map((user) => [user.id as string, user.username]));
  const result = new Map<string, DesignerSummary>();

  for (const profile of profiles) {
    const userId = profile.userId.toString();
    result.set(userId, {
      userId,
      username: usernameById.get(userId) ?? '',
      displayName: profile.displayName,
      headline: profile.headline,
      photoUrl: profile.photoUrl,
    });
  }

  return result;
}
