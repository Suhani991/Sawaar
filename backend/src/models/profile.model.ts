import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/**
 * Full schema per docs/BACKEND_SPEC.md § 1.2, extended in Sprint 4 (Epic 2 —
 * Profile & Portfolio) with fields that sprint's requirements call for but the
 * original spec table didn't enumerate: `phone` and `softwareSkills` for
 * designers, and a richer `company` shape (logo, description) for recruiters.
 * Additive only — nothing already-speced was renamed or removed.
 */
export type ProfileType = 'designer' | 'recruiter' | 'brand';

/** Sprint 14 (Smart Search) — designer-search "Availability" filter. Additive, null until the designer sets it. */
export type ProfileAvailability = 'available' | 'busy' | 'not_available';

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
  description?: string;
  logoUrl?: string;
  logoPublicId?: string;
}

export interface IProfile {
  userId: Types.ObjectId;
  profileType: ProfileType;
  displayName: string;
  headline: string | null;
  bio: string | null;
  phone: string | null;
  photoUrl: string | null;
  photoPublicId: string | null;
  coverUrl: string | null;
  coverPublicId: string | null;
  /** Domain/craft skills (e.g. "Pattern Making", "Sustainable Design"). */
  skills: string[];
  /** Tools/software proficiency (e.g. "Adobe Illustrator", "CLO3D") — kept distinct from `skills`. */
  softwareSkills: string[];
  experience: IExperienceEntry[];
  education: IEducationEntry[];
  socialLinks: ISocialLinks;
  location: { city?: string; country?: string } | null;
  company: ICompanyInfo | null;
  /** Free-text career ambition — grounds Style Mentor's roadmap/interview advice (Epic 9). Additive. */
  careerGoals: string | null;
  /** Roles/areas the designer is targeting (e.g. "Luxury Womenswear", "Sustainable Design"). Additive. */
  jobInterests: string[];
  /** Sprint 14: self-reported work availability — null until the designer sets it. Additive. */
  availability: ProfileAvailability | null;
  followersCount: number;
  followingCount: number;
  portfolioProjectsCount: number;
  /** Sprint 15 (Analytics) — denormalized total, incremented on each non-owner profile read. Mirrors Post.viewsCount/Job.viewsCount. */
  viewsCount: number;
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

function maxArrayLength(max: number) {
  return {
    validator: (value: string[]) => value.length <= max,
    message: `Exceeds the maximum of ${max} entries`,
  };
}

// Proper Schema instances (not the `type: {...}` shorthand) so `_id: false`
// is honored — Mongoose gives single-nested objects an auto _id by default,
// which the shorthand's TS typings don't let you disable.
const socialLinksSchema = new Schema<ISocialLinks>(
  {
    website: String,
    instagram: String,
    linkedin: String,
    behance: String,
  },
  { _id: false },
);

const locationSchema = new Schema<{ city?: string; country?: string }>(
  {
    city: String,
    country: String,
  },
  { _id: false },
);

const companyInfoSchema = new Schema<ICompanyInfo>(
  {
    name: String,
    industry: String,
    website: String,
    description: String,
    logoUrl: String,
    logoPublicId: String,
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
    phone: { type: String, default: null },
    photoUrl: { type: String, default: null },
    photoPublicId: { type: String, default: null },
    coverUrl: { type: String, default: null },
    coverPublicId: { type: String, default: null },
    skills: {
      type: [String],
      default: [],
      validate: maxArrayLength(30),
    },
    softwareSkills: {
      type: [String],
      default: [],
      validate: maxArrayLength(30),
    },
    experience: { type: [experienceEntrySchema], default: [] },
    education: { type: [educationEntrySchema], default: [] },
    socialLinks: { type: socialLinksSchema, default: {} },
    location: { type: locationSchema, default: null },
    company: { type: companyInfoSchema, default: null },
    careerGoals: { type: String, maxlength: 1000, default: null },
    jobInterests: {
      type: [String],
      default: [],
      validate: maxArrayLength(10),
    },
    availability: {
      type: String,
      enum: ['available', 'busy', 'not_available'],
      default: null,
    },
    followersCount: { type: Number, default: 0, min: 0 },
    followingCount: { type: Number, default: 0, min: 0 },
    portfolioProjectsCount: { type: Number, default: 0, min: 0 },
    viewsCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

profileSchema.index({ skills: 1 });
profileSchema.index({ softwareSkills: 1 });
profileSchema.index({ profileType: 1 });
profileSchema.index({ availability: 1 });
profileSchema.index({ 'location.city': 1, 'location.country': 1 });
profileSchema.index(
  { displayName: 'text', bio: 'text', skills: 'text', softwareSkills: 'text' },
  { name: 'profile_search_index' },
);

export type ProfileDocument = HydratedDocument<IProfile>;
export const ProfileModel = model<IProfile>('Profile', profileSchema);
