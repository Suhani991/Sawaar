import { ProfileModel, type ProfileDocument } from '@models/profile.model';
import type {
  CreateProfileInput,
  IProfileRepository,
} from '@interfaces/profile-repository.interface';

export class ProfileRepository implements IProfileRepository {
  async create(input: CreateProfileInput): Promise<ProfileDocument> {
    return ProfileModel.create(input);
  }

  async findByUserId(userId: string): Promise<ProfileDocument | null> {
    return ProfileModel.findOne({ userId });
  }
}

export const profileRepository = new ProfileRepository();
