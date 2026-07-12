import type { IProfile, ProfileDocument } from '@models/profile.model';

export type CreateProfileInput = Pick<IProfile, 'userId' | 'profileType' | 'displayName'>;

export interface IProfileRepository {
  create(input: CreateProfileInput): Promise<ProfileDocument>;
  findByUserId(userId: string): Promise<ProfileDocument | null>;
}
