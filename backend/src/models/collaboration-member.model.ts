import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/**
 * Per Sprint 11's Peers & Collaboration Hub. Referenced (not embedded in
 * `Collaboration`) since a team can grow and each member carries their own
 * role/permissions — the same "referenced when it has independent identity"
 * reasoning as `PortfolioMedia` vs. `Post.media`.
 */
export type CollaborationRole =
  | 'owner'
  | 'co_owner'
  | 'designer'
  | 'illustrator'
  | 'pattern_maker'
  | 'textile_specialist'
  | 'photographer'
  | 'stylist'
  | 'other';

export const MANAGER_ROLES: CollaborationRole[] = ['owner', 'co_owner'];

export interface ICollaborationMember {
  collaborationId: Types.ObjectId;
  userId: Types.ObjectId;
  role: CollaborationRole;
  /** Free-text label when role === 'other' — the sprint's "Other custom roles" requirement. */
  customRoleLabel: string | null;
  joinedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const collaborationMemberSchema = new Schema<ICollaborationMember>(
  {
    collaborationId: { type: Schema.Types.ObjectId, ref: 'Collaboration', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    role: {
      type: String,
      enum: [
        'owner',
        'co_owner',
        'designer',
        'illustrator',
        'pattern_maker',
        'textile_specialist',
        'photographer',
        'stylist',
        'other',
      ],
      default: 'designer',
    },
    customRoleLabel: { type: String, maxlength: 60, default: null },
    joinedAt: { type: Date, default: () => new Date() },
  },
  { timestamps: true },
);

// One membership row per user per collaboration — join is idempotent-unique.
collaborationMemberSchema.index({ collaborationId: 1, userId: 1 }, { unique: true });
collaborationMemberSchema.index({ userId: 1, createdAt: -1 }); // "my collaborations" listing

export type CollaborationMemberDocument = HydratedDocument<ICollaborationMember>;
export const CollaborationMemberModel = model<ICollaborationMember>(
  'CollaborationMember',
  collaborationMemberSchema,
);
