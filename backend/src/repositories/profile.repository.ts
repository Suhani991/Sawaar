import type { Types } from 'mongoose';
import { ProfileModel, type ProfileDocument } from '@models/profile.model';
import type { IExperienceEntry, IEducationEntry } from '@models/profile.model';
import type {
  CandidateProfile,
  CreateProfileInput,
  DesignerSearchFilters,
  IProfileRepository,
  ProfileSearchFilters,
  ProfileSearchResult,
  UpdateProfileInput,
} from '@interfaces/profile-repository.interface';
import type { NormalizedPagination } from '@utils/pagination';
import { computeExperienceYears } from '@utils/experience';
import { cursorFilterDesc, type CursorPayload } from '@utils/cursor-pagination';
import { escapeRegex } from '@utils/text';

/** MongoDB $expr equivalent of computeExperienceYears (utils/experience.ts) — kept in lockstep with that function's semantics (career span, not summed durations) so the DB filter and the API's own reported number never disagree. */
const EXPERIENCE_YEARS_EXPR = {
  $let: {
    vars: {
      starts: { $map: { input: '$experience', as: 'e', in: '$$e.from' } },
      ends: { $map: { input: '$experience', as: 'e', in: { $ifNull: ['$$e.to', '$$NOW'] } } },
    },
    in: {
      $cond: [
        { $eq: [{ $size: '$experience' }, 0] },
        0,
        { $divide: [{ $subtract: [{ $max: '$$ends' }, { $min: '$$starts' }] }, 31557600000] },
      ],
    },
  },
};

interface CandidateAggregationRow {
  userId: Types.ObjectId;
  displayName: string;
  headline: string | null;
  skills: string[];
  softwareSkills: string[];
  education: IEducationEntry[];
  experience: IExperienceEntry[];
  overlapCount: number;
}

export class ProfileRepository implements IProfileRepository {
  async create(input: CreateProfileInput): Promise<ProfileDocument> {
    return ProfileModel.create(input);
  }

  async findByUserId(userId: string): Promise<ProfileDocument | null> {
    return ProfileModel.findOne({ userId });
  }

  async findByUserIds(userIds: string[]): Promise<ProfileDocument[]> {
    if (userIds.length === 0) {
      return [];
    }
    return ProfileModel.find({ userId: { $in: userIds } });
  }

  async updateByUserId(userId: string, input: UpdateProfileInput): Promise<ProfileDocument | null> {
    return ProfileModel.findOneAndUpdate({ userId }, { $set: input }, { new: true });
  }

  async deleteByUserId(userId: string): Promise<void> {
    await ProfileModel.deleteOne({ userId });
  }

  async setPhoto(userId: string, url: string | null, publicId: string | null): Promise<void> {
    await ProfileModel.updateOne({ userId }, { $set: { photoUrl: url, photoPublicId: publicId } });
  }

  async setCover(userId: string, url: string | null, publicId: string | null): Promise<void> {
    await ProfileModel.updateOne({ userId }, { $set: { coverUrl: url, coverPublicId: publicId } });
  }

  async incrementPortfolioProjectsCount(userId: string, delta: number): Promise<void> {
    await ProfileModel.updateOne({ userId }, { $inc: { portfolioProjectsCount: delta } });
  }

  async incrementFollowersCount(userId: string, delta: number): Promise<void> {
    await ProfileModel.updateOne({ userId }, { $inc: { followersCount: delta } });
  }

  async incrementViewsCount(userId: string, delta: number): Promise<void> {
    await ProfileModel.updateOne({ userId }, { $inc: { viewsCount: delta } });
  }

  async incrementFollowingCount(userId: string, delta: number): Promise<void> {
    await ProfileModel.updateOne({ userId }, { $inc: { followingCount: delta } });
  }

  async search(
    filters: ProfileSearchFilters,
    pagination: NormalizedPagination,
  ): Promise<ProfileSearchResult> {
    const query: Record<string, unknown> = {};

    if (filters.profileType) {
      query.profileType = filters.profileType;
    }
    if (filters.skills?.length) {
      query.skills = { $in: filters.skills };
    }
    if (filters.city) {
      query['location.city'] = filters.city;
    }
    if (filters.country) {
      query['location.country'] = filters.country;
    }
    if (filters.q) {
      query.$text = { $search: filters.q };
    }

    const [items, totalItems] = await Promise.all([
      ProfileModel.find(query)
        .sort(filters.q ? { score: { $meta: 'textScore' } } : { createdAt: -1 })
        .skip(pagination.skip)
        .limit(pagination.limit),
      ProfileModel.countDocuments(query),
    ]);

    return { items, totalItems };
  }

  async findCandidatesBySkills(skills: string[], limit: number): Promise<CandidateProfile[]> {
    if (skills.length === 0) {
      return [];
    }

    const rows = await ProfileModel.aggregate<CandidateAggregationRow>([
      { $match: { profileType: 'designer', skills: { $in: skills } } },
      { $addFields: { overlapCount: { $size: { $setIntersection: ['$skills', skills] } } } },
      { $sort: { overlapCount: -1 } },
      { $limit: limit },
      {
        $project: {
          _id: 0,
          userId: 1,
          displayName: 1,
          headline: 1,
          skills: 1,
          softwareSkills: 1,
          education: 1,
          experience: 1,
          overlapCount: 1,
        },
      },
    ]);

    return rows.map((row) => ({
      userId: row.userId.toString(),
      displayName: row.displayName,
      headline: row.headline,
      skills: row.skills,
      softwareSkills: row.softwareSkills,
      hasEducation: row.education.length > 0,
      experienceYears: computeExperienceYears(row.experience),
      overlapCount: row.overlapCount,
    }));
  }

  async searchDesignersAdvanced(
    filters: DesignerSearchFilters,
    cursor: CursorPayload | null,
    fetchLimit: number,
  ): Promise<ProfileDocument[]> {
    const query: Record<string, unknown> = {
      profileType: 'designer',
      ...cursorFilterDesc(cursor, 'createdAt', (v) => new Date(v)),
    };

    if (filters.skills?.length) {
      query.skills = { $in: filters.skills };
    }
    if (filters.softwareSkills?.length) {
      query.softwareSkills = { $in: filters.softwareSkills };
    }
    if (filters.city) {
      query['location.city'] = filters.city;
    }
    if (filters.country) {
      query['location.country'] = filters.country;
    }
    if (filters.availability) {
      query.availability = filters.availability;
    }
    if (filters.educationQuery) {
      const pattern = new RegExp(escapeRegex(filters.educationQuery), 'i');
      query.$or = [{ 'education.institute': pattern }, { 'education.degree': pattern }];
    }
    if (filters.minExperienceYears !== undefined) {
      query.$expr = { $gte: [EXPERIENCE_YEARS_EXPR, filters.minExperienceYears] };
    }
    if (filters.q) {
      query.$text = { $search: filters.q };
    }

    // Sorted chronologically, not by $text relevance — same reasoning as
    // PostRepository.search(): a relevance-ranked sort isn't monotonic, so it
    // can't drive a stable cursor (see utils/cursor-pagination.ts).
    return ProfileModel.find(query).sort({ createdAt: -1, _id: -1 }).limit(fetchLimit);
  }

  async getSkillDistribution(limit: number): Promise<Array<{ term: string; count: number }>> {
    const rows = await ProfileModel.aggregate<{ _id: string; count: number }>([
      { $match: { profileType: 'designer' } },
      { $unwind: '$skills' },
      { $group: { _id: '$skills', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: limit },
    ]);
    return rows.map((row) => ({ term: row._id, count: row.count }));
  }
}

export const profileRepository = new ProfileRepository();
