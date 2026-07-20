import type { Types } from 'mongoose';
import type { CollaborationMemberDocument, CollaborationRole } from '@models/collaboration-member.model';

export interface CreateCollaborationMemberInput {
  collaborationId: Types.ObjectId;
  userId: Types.ObjectId;
  role: CollaborationRole;
  customRoleLabel?: string;
}

export interface ICollaborationMemberRepository {
  create(input: CreateCollaborationMemberInput): Promise<CollaborationMemberDocument>;
  findById(id: string): Promise<CollaborationMemberDocument | null>;
  findByCollaborationAndUser(collaborationId: string, userId: string): Promise<CollaborationMemberDocument | null>;
  updateRole(id: string, role: CollaborationRole, customRoleLabel?: string): Promise<CollaborationMemberDocument | null>;
  deleteById(id: string): Promise<void>;
  /** All members of one collaboration — capped, a project's team is naturally small. */
  listByCollaboration(collaborationId: string): Promise<CollaborationMemberDocument[]>;
  /** Every collaboration a user belongs to (owner or teammate) — feeds "my collaborations". */
  listCollaborationIdsByUser(userId: string): Promise<string[]>;
  countByCollaboration(collaborationId: string): Promise<number>;
}
