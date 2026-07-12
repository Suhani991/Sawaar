import type { UserDocument } from '@models/user.model';
import type { ProfileDocument } from '@models/profile.model';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import { userRepository } from '@repositories/user.repository';
import { profileRepository } from '@repositories/profile.repository';
import { ApiError } from '@utils/ApiError';
import { getPermissionsForRole } from '@utils/permissions';
import type { UserRole } from '@sawaar/shared';

export interface PublicUserDto {
  id: string;
  name: string;
  username: string;
  email: string;
  role: UserRole;
  isVerified: boolean;
  isSuspended: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
}

export function toPublicUserDto(user: UserDocument): PublicUserDto {
  return {
    id: user.id as string,
    name: user.name,
    username: user.username,
    email: user.email,
    role: user.role,
    isVerified: user.isVerified,
    isSuspended: user.isSuspended,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
  };
}

export interface PublicProfileDto {
  id: string;
  profileType: string;
  displayName: string;
  headline: string | null;
  bio: string | null;
  photoUrl: string | null;
  coverUrl: string | null;
  skills: string[];
}

export function toPublicProfileDto(profile: ProfileDocument): PublicProfileDto {
  return {
    id: profile.id as string,
    profileType: profile.profileType,
    displayName: profile.displayName,
    headline: profile.headline,
    bio: profile.bio,
    photoUrl: profile.photoUrl,
    coverUrl: profile.coverUrl,
    skills: profile.skills,
  };
}

export interface CurrentUserResult {
  user: PublicUserDto;
  profile: PublicProfileDto | null;
  permissions: string[];
}

export class UserService {
  constructor(
    private readonly userRepo: IUserRepository = userRepository,
    private readonly profileRepo: IProfileRepository = profileRepository,
  ) {}

  /**
   * Backs GET /auth/me — see docs/BACKEND_SPEC.md § 3.1. Assembles identity
   * (User), display data (Profile — may not exist yet for edge cases), and the
   * role's granted capabilities in one response so the frontend never has to
   * hardcode role-based UI logic itself.
   */
  async getCurrentUser(userId: string): Promise<CurrentUserResult> {
    const user = await this.userRepo.findById(userId);
    if (!user) {
      throw ApiError.notFound('User not found');
    }

    const profile = await this.profileRepo.findByUserId(userId);

    return {
      user: toPublicUserDto(user),
      profile: profile ? toPublicProfileDto(profile) : null,
      permissions: getPermissionsForRole(user.role),
    };
  }
}

export const userService = new UserService();
