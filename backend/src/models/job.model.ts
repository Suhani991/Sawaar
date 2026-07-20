import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/**
 * Per docs/BACKEND_SPEC.md § 1.10, extended in Sprint 6 (Epic 8 — TalentMatch)
 * with fields that sprint's requirements call for but the original spec table
 * didn't enumerate: `preferredSkills`, `category`, and a denormalized
 * `companyName` (sourced from the recruiter's Profile.company.name at
 * creation time, editable per-posting) so job cards never need to join back
 * through Profile just to render a company name. Additive only — nothing
 * already-speced was renamed or removed.
 */
export type JobExperienceLevel = 'entry' | 'mid' | 'senior';
export type JobEmploymentType = 'full-time' | 'part-time' | 'freelance' | 'internship';
/**
 * `archived` added in Sprint 10 (Job Board) to give Publish/Unpublish/Archive
 * a real state machine: draft --publish--> open --unpublish--> draft;
 * open|closed|draft --archive--> archived (terminal, excluded from every
 * listing). Additive only — `open`/`closed`/`draft` keep their prior meaning.
 */
export type JobStatus = 'open' | 'closed' | 'draft' | 'archived';

export interface IJobLocation {
  city?: string;
  country?: string;
  remote?: boolean;
}

export interface ISalaryRange {
  min?: number;
  max?: number;
  currency?: string;
}

export interface IJob {
  recruiterId: Types.ObjectId;
  title: string;
  companyName: string | null;
  description: string;
  category: string;
  requiredSkills: string[];
  preferredSkills: string[];
  experienceLevel: JobExperienceLevel | null;
  location: IJobLocation | null;
  type: JobEmploymentType;
  salaryRange: ISalaryRange | null;
  deadline: Date | null;
  status: JobStatus;
  applicationsCount: number;
  /** Denormalized, incremented on each non-owner `getJob` read — same pattern as Post.viewsCount. */
  viewsCount: number;
  /** Sprint 10: closes the gap where InteractionService.toggleBookmark used to skip `targetType==='job'` counting for lack of a field to increment. */
  bookmarksCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const locationSchema = new Schema<IJobLocation>(
  { city: String, country: String, remote: Boolean },
  { _id: false },
);

const salaryRangeSchema = new Schema<ISalaryRange>(
  { min: Number, max: Number, currency: String },
  { _id: false },
);

function maxArrayLength(max: number) {
  return {
    validator: (value: string[]) => value.length <= max,
    message: `Exceeds the maximum of ${max} entries`,
  };
}

const jobSchema = new Schema<IJob>(
  {
    recruiterId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    companyName: { type: String, trim: true, maxlength: 150, default: null },
    description: { type: String, required: true, maxlength: 5000 },
    category: { type: String, required: true, trim: true, maxlength: 100 },
    requiredSkills: {
      type: [String],
      default: [],
      validate: maxArrayLength(30),
    },
    preferredSkills: {
      type: [String],
      default: [],
      validate: maxArrayLength(30),
    },
    experienceLevel: {
      type: String,
      enum: ['entry', 'mid', 'senior'],
      default: null,
    },
    location: { type: locationSchema, default: null },
    type: {
      type: String,
      enum: ['full-time', 'part-time', 'freelance', 'internship'],
      required: true,
    },
    salaryRange: { type: salaryRangeSchema, default: null },
    deadline: { type: Date, default: null },
    status: {
      type: String,
      enum: ['open', 'closed', 'draft', 'archived'],
      default: 'open',
    },
    applicationsCount: { type: Number, default: 0, min: 0 },
    viewsCount: { type: Number, default: 0, min: 0 },
    bookmarksCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

jobSchema.index({ recruiterId: 1 });
jobSchema.index({ requiredSkills: 1 });
jobSchema.index({ preferredSkills: 1 });
jobSchema.index({ category: 1 });
jobSchema.index({ status: 1 });
jobSchema.index({ status: 1, createdAt: -1 });
jobSchema.index(
  { title: 'text', description: 'text', requiredSkills: 'text' },
  { name: 'job_search_index' },
);

export type JobDocument = HydratedDocument<IJob>;
export const JobModel = model<IJob>('Job', jobSchema);
