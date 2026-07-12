import type { IProfile, ProfileDocument, ProfileType } from '@models/profile.model';
import type { NormalizedPagination } from '@utils/pagination';

export type CreateProfileInput = Pick<IProfile, 'userId' | 'profileType' | 'displayName'>;

/**
 * Editable via PATCH /profiles/me. Deliberately excludes photo/cover URLs
 * (only set by the dedicated upload endpoints) and the denormalized counters
 * (followersCount, followingCount, portfolioProjectsCount — service-managed only).
 */
export type UpdateProfileInput = Partial<
  Pick<
    IProfile,
    | 'profileType'
    | 'displayName'
    | 'headline'
    | 'bio'
    | 'phone'
    | 'skills'
    | 'softwareSkills'
    | 'experience'
    | 'education'
    | 'socialLinks'
    | 'location'
    | 'company'
  >
>;

export interface ProfileSearchFilters {
  q?: string;
  profileType?: ProfileType;
  skills?: string[];
  city?: string;
  country?: string;
}

export interface ProfileSearchResult {
  items: ProfileDocument[];
  totalItems: number;
}

export interface IProfileRepository {
  create(input: CreateProfileInput): Promise<ProfileDocument>;
  findByUserId(userId: string): Promise<ProfileDocument | null>;
  updateByUserId(userId: string, input: UpdateProfileInput): Promise<ProfileDocument | null>;
  deleteByUserId(userId: string): Promise<void>;
  setPhoto(userId: string, url: string | null, publicId: string | null): Promise<void>;
  setCover(userId: string, url: string | null, publicId: string | null): Promise<void>;
  incrementPortfolioProjectsCount(userId: string, delta: number): Promise<void>;
  search(
    filters: ProfileSearchFilters,
    pagination: NormalizedPagination,
  ): Promise<ProfileSearchResult>;
}
