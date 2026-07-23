import { Schema, model, type HydratedDocument, type Types } from 'mongoose';
import { MODERATION_STATUS_VALUES, type ModerationStatus } from '@models/moderation-status';

/**
 * Per docs/BACKEND_SPEC.md § 1.12, built in Sprint 11. The original spec was a
 * lightweight "peer collaboration request board" (embedded `requests[]`,
 * open/closed only). Sprint 11's Peers & Collaboration Hub is a substantially
 * larger feature — real teams with roles, invitations, and Kanban tasks — so
 * `requests[]` is replaced by the referenced `CollaborationMember` /
 * `CollaborationInvitation` collections instead of growing an embedded array
 * unboundedly. The collection name and core identity fields (owner, title,
 * description, skill tags, deadline/timeline) are kept from the original
 * spec; everything else is additive, same "extend not redesign" pattern
 * `job-application.model.ts` used for its own Epic 8 spec gap.
 */
export type CollaborationStatus = 'active' | 'completed' | 'archived';
export type CollaborationVisibility = 'public' | 'private';
export type ProjectType = 'personal' | 'commercial' | 'competition' | 'student' | 'other';

export interface ITimeline {
  startDate: Date | null;
  endDate: Date | null;
}

export interface IReferenceImage {
  url: string;
  publicId: string;
}

export interface ICollaboration {
  ownerId: Types.ObjectId;
  title: string;
  description: string;
  moodBoardUrl: string | null;
  moodBoardPublicId: string | null;
  referenceImages: IReferenceImage[];
  requiredSkills: string[];
  category: string;
  projectType: ProjectType;
  timeline: ITimeline;
  expectedDeliverables: string[];
  visibility: CollaborationVisibility;
  maxTeamSize: number;
  membersCount: number;
  status: CollaborationStatus;
  /** Sprint 16 (Admin Panel) — moderation state; see models/moderation-status.ts. */
  moderationStatus: ModerationStatus;
  createdAt: Date;
  updatedAt: Date;
}

const timelineSchema = new Schema<ITimeline>(
  { startDate: { type: Date, default: null }, endDate: { type: Date, default: null } },
  { _id: false },
);

const referenceImageSchema = new Schema<IReferenceImage>(
  { url: { type: String, required: true }, publicId: { type: String, required: true } },
  { _id: false },
);

function maxArrayLength(max: number) {
  return {
    validator: (value: unknown[]) => value.length <= max,
    message: `Exceeds the maximum of ${max} entries`,
  };
}

const collaborationSchema = new Schema<ICollaboration>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, required: true, maxlength: 3000 },
    moodBoardUrl: { type: String, default: null },
    moodBoardPublicId: { type: String, default: null },
    referenceImages: {
      type: [referenceImageSchema],
      default: [],
      validate: maxArrayLength(10),
    },
    requiredSkills: {
      type: [String],
      default: [],
      validate: maxArrayLength(30),
    },
    category: { type: String, required: true, trim: true, maxlength: 100 },
    projectType: {
      type: String,
      enum: ['personal', 'commercial', 'competition', 'student', 'other'],
      default: 'personal',
    },
    timeline: { type: timelineSchema, default: () => ({ startDate: null, endDate: null }) },
    expectedDeliverables: {
      type: [String],
      default: [],
      validate: maxArrayLength(20),
    },
    visibility: { type: String, enum: ['public', 'private'], default: 'public' },
    maxTeamSize: { type: Number, default: 6, min: 1, max: 50 },
    membersCount: { type: Number, default: 1, min: 0 },
    status: { type: String, enum: ['active', 'completed', 'archived'], default: 'active' },
    moderationStatus: { type: String, enum: MODERATION_STATUS_VALUES, default: 'visible' },
  },
  { timestamps: true },
);

collaborationSchema.index({ ownerId: 1 });
collaborationSchema.index({ requiredSkills: 1 }); // multikey — skill-based discovery/recommendation prefilter
collaborationSchema.index({ category: 1 });
collaborationSchema.index({ visibility: 1, status: 1, createdAt: -1 }); // public discovery feed
collaborationSchema.index({ visibility: 1, status: 1, membersCount: -1 }); // "popular" discovery sort
collaborationSchema.index(
  { title: 'text', description: 'text', requiredSkills: 'text' },
  { name: 'collaboration_search_index' },
);

export type CollaborationDocument = HydratedDocument<ICollaboration>;
export const CollaborationModel = model<ICollaboration>('Collaboration', collaborationSchema);
