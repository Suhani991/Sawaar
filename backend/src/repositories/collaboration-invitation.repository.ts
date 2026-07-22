import {
  CollaborationInvitationModel,
  type CollaborationInvitationDocument,
  type InvitationStatus,
} from '@models/collaboration-invitation.model';
import type {
  CreateInvitationInput,
  ICollaborationInvitationRepository,
} from '@interfaces/collaboration-invitation-repository.interface';
import { cursorFilterDesc, type CursorPayload } from '@utils/cursor-pagination';

const MAX_INVITATIONS_PER_PANEL = 500;

export class CollaborationInvitationRepository implements ICollaborationInvitationRepository {
  async create(input: CreateInvitationInput): Promise<CollaborationInvitationDocument> {
    return CollaborationInvitationModel.create(input);
  }

  async findById(id: string): Promise<CollaborationInvitationDocument | null> {
    return CollaborationInvitationModel.findById(id);
  }

  async existsPending(collaborationId: string, inviteeId: string): Promise<boolean> {
    const doc = await CollaborationInvitationModel.exists({
      collaborationId,
      inviteeId,
      status: 'pending',
    });
    return doc !== null;
  }

  async setStatus(id: string, status: InvitationStatus): Promise<CollaborationInvitationDocument | null> {
    return CollaborationInvitationModel.findByIdAndUpdate(id, { $set: { status } }, { new: true });
  }

  async listByCollaboration(
    collaborationId: string,
    status: InvitationStatus | undefined,
  ): Promise<CollaborationInvitationDocument[]> {
    const query: Record<string, unknown> = { collaborationId };
    if (status) {
      query.status = status;
    }
    return CollaborationInvitationModel.find(query).sort({ createdAt: -1 }).limit(MAX_INVITATIONS_PER_PANEL);
  }

  async listByInvitee(
    inviteeId: string,
    status: InvitationStatus | undefined,
    cursor: CursorPayload | null,
    fetchLimit: number,
  ): Promise<CollaborationInvitationDocument[]> {
    const query: Record<string, unknown> = {
      inviteeId,
      ...cursorFilterDesc(cursor, 'createdAt', (v) => new Date(v)),
    };
    if (status) {
      query.status = status;
    }
    return CollaborationInvitationModel.find(query).sort({ createdAt: -1, _id: -1 }).limit(fetchLimit);
  }

  async countByInvitee(inviteeId: string, status?: InvitationStatus): Promise<number> {
    const query: Record<string, unknown> = { inviteeId };
    if (status) {
      query.status = status;
    }
    return CollaborationInvitationModel.countDocuments(query);
  }
}

export const collaborationInvitationRepository = new CollaborationInvitationRepository();
