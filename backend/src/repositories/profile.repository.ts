import { ProfileModel, type ProfileDocument } from '@models/profile.model';
import type {
  CreateProfileInput,
  IProfileRepository,
  ProfileSearchFilters,
  ProfileSearchResult,
  UpdateProfileInput,
} from '@interfaces/profile-repository.interface';
import type { NormalizedPagination } from '@utils/pagination';

export class ProfileRepository implements IProfileRepository {
  async create(input: CreateProfileInput): Promise<ProfileDocument> {
    return ProfileModel.create(input);
  }

  async findByUserId(userId: string): Promise<ProfileDocument | null> {
    return ProfileModel.findOne({ userId });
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
}

export const profileRepository = new ProfileRepository();
