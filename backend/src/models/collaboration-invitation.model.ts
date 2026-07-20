import { Schema, model, type HydratedDocument, type Types } from 'mongoose';
import type { CollaborationRole } from '@models/collaboration-member.model';

/** Per Sprint 11's Peers & Collaboration Hub — replaces the original spec's embedded `requests[]` array (see collaboration.model.ts header). */
export type InvitationStatus = 'pending' | 'accepted' | 'rejected' | 'withdrawn';

export interface ICollaborationInvitation {
  collaborationId: Types.ObjectId;
  inviterId: Types.ObjectId;
  inviteeId: Types.ObjectId;
  role: CollaborationRole;
  customRoleLabel: string | null;
  message: string | null;
  status: InvitationStatus;
  createdAt: Date;
  updatedAt: Date;
}

const collaborationInvitationSchema = new Schema<ICollaborationInvitation>(
  {
    collaborationId: { type: Schema.Types.ObjectId, ref: 'Collaboration', required: true },
    inviterId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    inviteeId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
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
    message: { type: String, maxlength: 1000, default: null },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'withdrawn'],
      default: 'pending',
    },
  },
  { timestamps: true },
);

// "Does this invitee already have a decision-pending invite to this project" — checked at the
// service layer (not a DB-unique constraint, since a rejected/withdrawn invite may be re-sent).
collaborationInvitationSchema.index({ collaborationId: 1, inviteeId: 1, status: 1 });
collaborationInvitationSchema.index({ inviteeId: 1, status: 1, createdAt: -1 }); // "my pending invitations"
collaborationInvitationSchema.index({ collaborationId: 1, status: 1 }); // owner's invitation panel

export type CollaborationInvitationDocument = HydratedDocument<ICollaborationInvitation>;
export const CollaborationInvitationModel = model<ICollaborationInvitation>(
  'CollaborationInvitation',
  collaborationInvitationSchema,
);
