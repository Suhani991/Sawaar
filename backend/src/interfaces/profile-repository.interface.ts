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
    | 'careerGoals'
    | 'jobInterests'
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

/**
 * A lean projection for TalentMatch's candidate prefilter — deliberately not
 * a full ProfileDocument, since aggregation-pipeline results are plain
 * objects, not hydrated Mongoose documents, and the scoring engine only
 * needs these fields anyway.
 */
export interface CandidateProfile {
  userId: string;
  displayName: string;
  headline: string | null;
  skills: string[];
  softwareSkills: string[];
  hasEducation: boolean;
  experienceYears: number;
  overlapCount: number;
}

export interface IProfileRepository {
  create(input: CreateProfileInput): Promise<ProfileDocument>;
  findByUserId(userId: string): Promise<ProfileDocument | null>;
  updateByUserId(userId: string, input: UpdateProfileInput): Promise<ProfileDocument | null>;
  deleteByUserId(userId: string): Promise<void>;
  setPhoto(userId: string, url: string | null, publicId: string | null): Promise<void>;
  setCover(userId: string, url: string | null, publicId: string | null): Promise<void>;
  incrementPortfolioProjectsCount(userId: string, delta: number): Promise<void>;
  incrementFollowersCount(userId: string, delta: number): Promise<void>;
  incrementFollowingCount(userId: string, delta: number): Promise<void>;
  search(
    filters: ProfileSearchFilters,
    pagination: NormalizedPagination,
  ): Promise<ProfileSearchResult>;
  /**
   * TalentMatch's candidate prefilter (docs/BACKEND_SPEC.md § 4.3): a cheap,
   * indexed query on the `skills` multikey index — never a full designer
   * scan — capped at `limit` and pre-ranked by raw skill-overlap count so
   * the expensive AI-scoring step only ever runs against a bounded pool.
   */
  findCandidatesBySkills(skills: string[], limit: number): Promise<CandidateProfile[]>;
  /** Batch lookup by owning userId — avoids N+1 when enriching a list of recommendations with designer display info. */
  findByUserIds(userIds: string[]): Promise<ProfileDocument[]>;
}
