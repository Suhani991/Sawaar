import type { Types } from 'mongoose';
import type {
  CollaborationInvitationDocument,
  InvitationStatus,
} from '@models/collaboration-invitation.model';
import type { CollaborationRole } from '@models/collaboration-member.model';
import type { CursorPayload } from '@utils/cursor-pagination';

export interface CreateInvitationInput {
  collaborationId: Types.ObjectId;
  inviterId: Types.ObjectId;
  inviteeId: Types.ObjectId;
  role: CollaborationRole;
  customRoleLabel?: string;
  message?: string;
}

export interface ICollaborationInvitationRepository {
  create(input: CreateInvitationInput): Promise<CollaborationInvitationDocument>;
  findById(id: string): Promise<CollaborationInvitationDocument | null>;
  existsPending(collaborationId: string, inviteeId: string): Promise<boolean>;
  setStatus(id: string, status: InvitationStatus): Promise<CollaborationInvitationDocument | null>;
  /** A collaboration's invitation panel — everyone ever invited, optionally filtered by stage. */
  listByCollaboration(
    collaborationId: string,
    status: InvitationStatus | undefined,
  ): Promise<CollaborationInvitationDocument[]>;
  /** "My pending invitations" — a designer's own, across every project, newest first. */
  listByInvitee(
    inviteeId: string,
    status: InvitationStatus | undefined,
    cursor: CursorPayload | null,
    fetchLimit: number,
  ): Promise<CollaborationInvitationDocument[]>;
  /** Sprint 15 (Analytics) — "Collaboration Requests"/"Accepted Collaborations" counts for a designer. */
  countByInvitee(inviteeId: string, status?: InvitationStatus): Promise<number>;
}
