import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/**
 * Full schema per docs/BACKEND_SPEC.md § 1.2, defined now even though the
 * Authentication epic only populates userId/profileType/displayName on
 * registration — the richer fields (bio, skills, experience, ...) are edited
 * via Epic 2 (Profile) endpoints, not built in this sprint. Defining the whole
 * shape up front means Epic 2 adds behavior, not a schema migration.
 */
export type ProfileType = 'designer' | 'recruiter' | 'brand';

export interface IExperienceEntry {
  title: string;
  company: string;
  from: Date;
  to?: Date;
  description?: string;
}

export interface IEducationEntry {
  institute: string;
  degree: string;
  from: Date;
  to?: Date;
}

export interface ISocialLinks {
  website?: string;
  instagram?: string;
  linkedin?: string;
  behance?: string;
}

export interface ICompanyInfo {
  name?: string;
  industry?: string;
  website?: string;
}

export interface IProfile {
  userId: Types.ObjectId;
  profileType: ProfileType;
  displayName: string;
  headline: string | null;
  bio: string | null;
  photoUrl: string | null;
  photoPublicId: string | null;
  coverUrl: string | null;
  coverPublicId: string | null;
  skills: string[];
  experience: IExperienceEntry[];
  education: IEducationEntry[];
  socialLinks: ISocialLinks;
  location: { city?: string; country?: string } | null;
  company: ICompanyInfo | null;
  followersCount: number;
  followingCount: number;
  portfolioProjectsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const experienceEntrySchema = new Schema<IExperienceEntry>(
  {
    title: { type: String, required: true },
    company: { type: String, required: true },
    from: { type: Date, required: true },
    to: { type: Date },
    description: { type: String },
  },
  { _id: false },
);

const educationEntrySchema = new Schema<IEducationEntry>(
  {
    institute: { type: String, required: true },
    degree: { type: String, required: true },
    from: { type: Date, required: true },
    to: { type: Date },
  },
  { _id: false },
);

const profileSchema = new Schema<IProfile>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    profileType: {
      type: String,
      enum: ['designer', 'recruiter', 'brand'],
      required: true,
    },
    displayName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    headline: { type: String, default: null },
    bio: { type: String, maxlength: 1000, default: null },
    photoUrl: { type: String, default: null },
    photoPublicId: { type: String, default: null },
    coverUrl: { type: String, default: null },
    coverPublicId: { type: String, default: null },
    skills: {
      type: [String],
      default: [],
      validate: {
        validator: (value: string[]) => value.length <= 30,
        message: 'A profile may list at most 30 skills',
      },
    },
    experience: { type: [experienceEntrySchema], default: [] },
    education: { type: [educationEntrySchema], default: [] },
    socialLinks: {
      type: {
        website: String,
        instagram: String,
        linkedin: String,
        behance: String,
      },
      default: {},
    },
    location: {
      type: { city: String, country: String },
      default: null,
    },
    company: {
      type: { name: String, industry: String, website: String },
      default: null,
    },
    followersCount: { type: Number, default: 0, min: 0 },
    followingCount: { type: Number, default: 0, min: 0 },
    portfolioProjectsCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

profileSchema.index({ skills: 1 });
profileSchema.index({ profileType: 1 });
profileSchema.index(
  { displayName: 'text', bio: 'text', skills: 'text' },
  { name: 'profile_search_index' },
);

export type ProfileDocument = HydratedDocument<IProfile>;
export const ProfileModel = model<IProfile>('Profile', profileSchema);
