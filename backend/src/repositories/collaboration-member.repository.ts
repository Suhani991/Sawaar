import {
  CollaborationMemberModel,
  type CollaborationMemberDocument,
  type CollaborationRole,
} from '@models/collaboration-member.model';
import type {
  CreateCollaborationMemberInput,
  ICollaborationMemberRepository,
} from '@interfaces/collaboration-member-repository.interface';

const MAX_MEMBERS_PER_COLLABORATION = 200;
const MAX_COLLABORATIONS_PER_USER = 500;

export class CollaborationMemberRepository implements ICollaborationMemberRepository {
  async create(input: CreateCollaborationMemberInput): Promise<CollaborationMemberDocument> {
    return CollaborationMemberModel.create(input);
  }

  async findById(id: string): Promise<CollaborationMemberDocument | null> {
    return CollaborationMemberModel.findById(id);
  }

  async findByCollaborationAndUser(
    collaborationId: string,
    userId: string,
  ): Promise<CollaborationMemberDocument | null> {
    return CollaborationMemberModel.findOne({ collaborationId, userId });
  }

  async updateRole(
    id: string,
    role: CollaborationRole,
    customRoleLabel?: string,
  ): Promise<CollaborationMemberDocument | null> {
    return CollaborationMemberModel.findByIdAndUpdate(
      id,
      { $set: { role, customRoleLabel: customRoleLabel ?? null } },
      { new: true },
    );
  }

  async deleteById(id: string): Promise<void> {
    await CollaborationMemberModel.deleteOne({ _id: id });
  }

  async listByCollaboration(collaborationId: string): Promise<CollaborationMemberDocument[]> {
    return CollaborationMemberModel.find({ collaborationId })
      .sort({ createdAt: 1 })
      .limit(MAX_MEMBERS_PER_COLLABORATION);
  }

  async listCollaborationIdsByUser(userId: string): Promise<string[]> {
    const rows = await CollaborationMemberModel.find({ userId })
      .select('collaborationId')
      .limit(MAX_COLLABORATIONS_PER_USER)
      .lean();
    return rows.map((row) => row.collaborationId.toString());
  }

  async countByCollaboration(collaborationId: string): Promise<number> {
    return CollaborationMemberModel.countDocuments({ collaborationId });
  }
}

export const collaborationMemberRepository = new CollaborationMemberRepository();
