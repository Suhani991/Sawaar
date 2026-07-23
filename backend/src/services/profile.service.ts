import { UserRole } from '@sawaar/shared';
import type { UserDocument } from '@models/user.model';
import type {
  ICompanyInfo,
  IEducationEntry,
  IExperienceEntry,
  ISocialLinks,
  ProfileAvailability,
  ProfileDocument,
  ProfileType,
} from '@models/profile.model';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type {
  IProfileRepository,
  ProfileSearchFilters,
  UpdateProfileInput,
} from '@interfaces/profile-repository.interface';
import type { ICloudinaryService } from '@interfaces/cloudinary-service.interface';
import { userRepository } from '@repositories/user.repository';
import { profileRepository } from '@repositories/profile.repository';
import { cloudinaryService } from '@services/cloudinary.service';
import { ApiError } from '@utils/ApiError';
import { assertValidImageFile } from '@utils/media-validation';
import { normalizePagination } from '@utils/pagination';
import { env } from '@config/env';
import type { PaginatedResult, PaginationQuery } from '@sawaar/shared';

export interface OwnerProfileDto {
  userId: string;
  username: string;
  name: string;
  email: string;
  role: UserRole;
  profileType: ProfileType;
  displayName: string;
  headline: string | null;
  bio: string | null;
  phone: string | null;
  photoUrl: string | null;
  coverUrl: string | null;
  skills: string[];
  softwareSkills: string[];
  experience: IExperienceEntry[];
  education: IEducationEntry[];
  socialLinks: ISocialLinks;
  location: { city?: string; country?: string } | null;
  company: ICompanyInfo | null;
  careerGoals: string | null;
  jobInterests: string[];
  availability: ProfileAvailability | null;
  followersCount: number;
  followingCount: number;
  portfolioProjectsCount: number;
  viewsCount: number;
  createdAt: Date;
}

/** Excludes phone and email — never shown to anyone but the profile's owner. */
export type PublicProfileDto = Omit<OwnerProfileDto, 'phone' | 'email'>;

function toOwnerProfileDto(user: UserDocument, profile: ProfileDocument): OwnerProfileDto {
  return {
    userId: user.id as string,
    username: user.username,
    name: user.name,
    email: user.email,
    role: user.role,
    profileType: profile.profileType,
    displayName: profile.displayName,
    headline: profile.headline,
    bio: profile.bio,
    phone: profile.phone,
    photoUrl: profile.photoUrl,
    coverUrl: profile.coverUrl,
    skills: profile.skills,
    softwareSkills: profile.softwareSkills,
    experience: profile.experience,
    education: profile.education,
    socialLinks: profile.socialLinks,
    location: profile.location,
    company: profile.company,
    careerGoals: profile.careerGoals,
    jobInterests: profile.jobInterests,
    availability: profile.availability,
    followersCount: profile.followersCount,
    followingCount: profile.followingCount,
    portfolioProjectsCount: profile.portfolioProjectsCount,
    viewsCount: profile.viewsCount,
    createdAt: profile.createdAt,
  };
}

/** Exported for reuse by the Search module (Designer Search results reuse this exact shape). */
export function toPublicProfileDto(user: UserDocument, profile: ProfileDocument): PublicProfileDto {
  const { phone: _phone, email: _email, ...rest } = toOwnerProfileDto(user, profile);
  return rest;
}

/**
 * Prevents profileType from drifting away from the account's actual role —
 * without this, a designer could PATCH profileType to 'recruiter', leaving
 * User.role and Profile.profileType inconsistent (permissions still key off
 * User.role, so this isn't a privilege escalation, but it corrupts the data
 * every profileType-driven UI decision relies on). 'brand' is the one
 * legitimate upgrade path for a recruiter, per docs/ARCHITECTURE.md § 4.
 */
function assertProfileTypeMatchesRole(profileType: ProfileType, role: UserRole): void {
  const allowed: Record<UserRole, ProfileType[]> = {
    [UserRole.DESIGNER]: ['designer'],
    [UserRole.RECRUITER]: ['recruiter', 'brand'],
    [UserRole.ADMIN]: ['designer', 'recruiter', 'brand'],
    [UserRole.SUPER_ADMIN]: ['designer', 'recruiter', 'brand'],
  };

  if (!allowed[role].includes(profileType)) {
    throw ApiError.badRequest(`profileType "${profileType}" is not valid for role "${role}"`);
  }
}

export interface CreateProfileDto {
  profileType: ProfileType;
  displayName: string;
}

export interface PublicProfileLookup {
  userId?: string;
  username?: string;
}

export interface ProfileSearchQuery {
  q?: string;
  profileType?: ProfileType;
  skills?: string[];
  city?: string;
  country?: string;
}

export class ProfileService {
  constructor(
    private readonly userRepo: IUserRepository = userRepository,
    private readonly profileRepo: IProfileRepository = profileRepository,
    private readonly cloudinary: ICloudinaryService = cloudinaryService,
  ) {}

  async createProfile(userId: string, dto: CreateProfileDto): Promise<OwnerProfileDto> {
    const existing = await this.profileRepo.findByUserId(userId);
    if (existing) {
      throw ApiError.conflict('A profile already exists for this account');
    }

    const user = await this.requireUser(userId);
    const profile = await this.profileRepo.create({
      userId: user._id,
      profileType: dto.profileType,
      displayName: dto.displayName,
    });

    return toOwnerProfileDto(user, profile);
  }

  async getMyProfile(userId: string): Promise<OwnerProfileDto> {
    const user = await this.requireUser(userId);
    const profile = await this.requireProfile(userId);
    return toOwnerProfileDto(user, profile);
  }

  async getPublicProfile(lookup: PublicProfileLookup, requestingUserId?: string): Promise<PublicProfileDto> {
    const user = lookup.username
      ? await this.userRepo.findByUsername(lookup.username)
      : lookup.userId
        ? await this.userRepo.findById(lookup.userId)
        : null;

    if (!user || user.isSuspended) {
      throw ApiError.notFound('Profile not found');
    }

    const profile = await this.profileRepo.findByUserId(user.id as string);
    if (!profile) {
      throw ApiError.notFound('Profile not found');
    }

    if (requestingUserId && requestingUserId !== (user.id as string)) {
      await this.profileRepo.incrementViewsCount(user.id as string, 1);
      profile.viewsCount += 1;
    }

    return toPublicProfileDto(user, profile);
  }

  async updateProfile(userId: string, input: UpdateProfileInput): Promise<OwnerProfileDto> {
    const user = await this.requireUser(userId);

    if (input.profileType) {
      assertProfileTypeMatchesRole(input.profileType, user.role);
    }

    const profile = await this.profileRepo.updateByUserId(userId, input);
    if (!profile) {
      throw ApiError.notFound('Profile not found');
    }

    return toOwnerProfileDto(user, profile);
  }

  async deleteProfile(userId: string): Promise<void> {
    await this.requireProfile(userId);
    await this.profileRepo.deleteByUserId(userId);
  }

  async uploadPhoto(userId: string, file: Express.Multer.File): Promise<{ photoUrl: string }> {
    assertValidImageFile(file);
    const profile = await this.requireProfile(userId);

    const result = await this.cloudinary.uploadImage(
      file.buffer,
      `sawaar/${env.NODE_ENV}/profiles/${userId}/photo`,
    );

    if (profile.photoPublicId) {
      await this.cloudinary.deleteAsset(profile.photoPublicId, 'image');
    }

    await this.profileRepo.setPhoto(userId, result.url, result.publicId);
    return { photoUrl: result.url };
  }

  async uploadCover(userId: string, file: Express.Multer.File): Promise<{ coverUrl: string }> {
    assertValidImageFile(file);
    const profile = await this.requireProfile(userId);

    const result = await this.cloudinary.uploadImage(
      file.buffer,
      `sawaar/${env.NODE_ENV}/profiles/${userId}/cover`,
    );

    if (profile.coverPublicId) {
      await this.cloudinary.deleteAsset(profile.coverPublicId, 'image');
    }

    await this.profileRepo.setCover(userId, result.url, result.publicId);
    return { coverUrl: result.url };
  }

  /**
   * Serves both "Search Profiles" and "Filter Profiles" from the sprint brief —
   * a free-text query and structured filters answer the same underlying
   * question (which profiles match?), so one method/endpoint handles both
   * instead of two near-duplicate implementations.
   */
  async searchProfiles(
    query: ProfileSearchQuery,
    pagination: PaginationQuery,
  ): Promise<PaginatedResult<PublicProfileDto>> {
    const filters: ProfileSearchFilters = {
      q: query.q,
      profileType: query.profileType,
      skills: query.skills,
      city: query.city,
      country: query.country,
    };
    const normalized = normalizePagination(pagination);

    const { items, totalItems } = await this.profileRepo.search(filters, normalized);

    const userIds = items.map((profile) => profile.userId.toString());
    const users = await this.userRepo.findByIds(userIds);
    const usersById = new Map(users.map((user) => [user.id as string, user]));

    const dtoItems: PublicProfileDto[] = [];
    for (const profile of items) {
      const user = usersById.get(profile.userId.toString());
      if (user && !user.isSuspended) {
        dtoItems.push(toPublicProfileDto(user, profile));
      }
    }

    return {
      items: dtoItems,
      page: normalized.page,
      limit: normalized.limit,
      totalItems,
      totalPages: Math.ceil(totalItems / normalized.limit),
    };
  }

  private async requireUser(userId: string): Promise<UserDocument> {
    const user = await this.userRepo.findById(userId);
    if (!user) {
      throw ApiError.notFound('User not found');
    }
    return user;
  }

  private async requireProfile(userId: string): Promise<ProfileDocument> {
    const profile = await this.profileRepo.findByUserId(userId);
    if (!profile) {
      throw ApiError.notFound('Profile not found');
    }
    return profile;
  }
}

export const profileService = new ProfileService();
