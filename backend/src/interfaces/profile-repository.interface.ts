import type { IProfile, ProfileAvailability, ProfileDocument, ProfileType } from '@models/profile.model';
import type { NormalizedPagination } from '@utils/pagination';
import type { CursorPayload } from '@utils/cursor-pagination';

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
    | 'availability'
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
 * Sprint 14 (Smart Search) — the Designer Search feature's full filter set.
 * Deliberately a separate shape from `ProfileSearchFilters` (used by the
 * existing `/profiles/search` endpoint) rather than extending it, so that
 * endpoint's behavior/tests are untouched — this is new surface, not a
 * redesign of the existing one.
 */
export interface DesignerSearchFilters {
  q?: string;
  skills?: string[];
  softwareSkills?: string[];
  city?: string;
  country?: string;
  /** Substring match against any experience/education institute or degree — approximates "Specialization"/"Education" filters without a dedicated schema field. */
  educationQuery?: string;
  availability?: ProfileAvailability;
  minExperienceYears?: number;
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
  /** Sprint 15 (Analytics) — mirrors Post/Job's own viewsCount increment, same reasoning: a cheap denormalized total for non-owner reads. */
  incrementViewsCount(userId: string, delta: number): Promise<void>;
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
  /** Sprint 14 (Smart Search) — Designer Search's cursor-paginated advanced filter query. */
  searchDesignersAdvanced(
    filters: DesignerSearchFilters,
    cursor: CursorPayload | null,
    fetchLimit: number,
  ): Promise<ProfileDocument[]>;
  /** Sprint 15 (Analytics) — "Popular Skills" (Community Analytics), designer profiles only. */
  getSkillDistribution(limit: number): Promise<Array<{ term: string; count: number }>>;
}
