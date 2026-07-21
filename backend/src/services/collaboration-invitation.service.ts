import { Types } from 'mongoose';
import type { CollaborationInvitationDocument, InvitationStatus } from '@models/collaboration-invitation.model';
import type { CollaborationRole } from '@models/collaboration-member.model';
import type {
  CreateInvitationInput,
  ICollaborationInvitationRepository,
} from '@interfaces/collaboration-invitation-repository.interface';
import type { ICollaborationRepository } from '@interfaces/collaboration-repository.interface';
import type { ICollaborationMemberRepository } from '@interfaces/collaboration-member-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import { collaborationInvitationRepository } from '@repositories/collaboration-invitation.repository';
import { collaborationRepository } from '@repositories/collaboration.repository';
import { collaborationMemberRepository } from '@repositories/collaboration-member.repository';
import { userRepository } from '@repositories/user.repository';
import { profileRepository } from '@repositories/profile.repository';
import { enrichDesigners, UNKNOWN_DESIGNER, type DesignerSummary } from '@services/designer-summary';
import { assertCanManageCollaboration } from '@services/collaboration/permissions';
import { normalizeCursorPagination, buildCursorPage } from '@utils/cursor-pagination';
import { ApiError } from '@utils/ApiError';
import type { CursorPaginatedResult } from '@sawaar/shared';
import { emitAppEvent } from '@events/app-events';

export interface InvitationDto {
  id: string;
  collaborationId: string;
  collaborationTitle: string;
  inviterId: string;
  invitee: DesignerSummary;
  role: CollaborationRole;
  customRoleLabel: string | null;
  message: string | null;
  status: InvitationStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface SendInvitationDto {
  inviteeId: string;
  role: CollaborationRole;
  customRoleLabel?: string;
  message?: string;
}

export interface InvitationFeedQuery {
  cursor?: string;
  limit?: number;
}

function toDto(
  invitation: CollaborationInvitationDocument,
  collaborationTitle: string,
  invitee: DesignerSummary,
): InvitationDto {
  return {
    id: invitation.id as string,
    collaborationId: invitation.collaborationId.toString(),
    collaborationTitle,
    inviterId: invitation.inviterId.toString(),
    invitee,
    role: invitation.role,
    customRoleLabel: invitation.customRoleLabel,
    message: invitation.message,
    status: invitation.status,
    createdAt: invitation.createdAt,
    updatedAt: invitation.updatedAt,
  };
}

/**
 * Invitations replace the original spec's embedded `requests[]` array (see
 * collaboration.model.ts header) — accepting one creates a real
 * `CollaborationMember` row rather than just flipping an embedded status.
 */
export class CollaborationInvitationService {
  constructor(
    private readonly invitationRepo: ICollaborationInvitationRepository = collaborationInvitationRepository,
    private readonly collaborationRepo: ICollaborationRepository = collaborationRepository,
    private readonly memberRepo: ICollaborationMemberRepository = collaborationMemberRepository,
    private readonly userRepo: IUserRepository = userRepository,
    private readonly profileRepo: IProfileRepository = profileRepository,
  ) {}

  async sendInvitation(inviterId: string, collaborationId: string, dto: SendInvitationDto): Promise<InvitationDto> {
    const collaboration = await this.requireCollaboration(collaborationId);
    await this.assertCanManage(collaborationId, collaboration.ownerId.toString(), inviterId);

    if (dto.inviteeId === inviterId) {
      throw ApiError.badRequest('You cannot invite yourself');
    }

    const invitee = await this.userRepo.findById(dto.inviteeId);
    if (!invitee) {
      throw ApiError.notFound('Designer not found');
    }

    const existingMembership = await this.memberRepo.findByCollaborationAndUser(collaborationId, dto.inviteeId);
    if (existingMembership) {
      throw ApiError.conflict('This designer is already a member of the project');
    }

    if (collaboration.membersCount >= collaboration.maxTeamSize) {
      throw ApiError.badRequest('This project has already reached its maximum team size');
    }

    const alreadyPending = await this.invitationRepo.existsPending(collaborationId, dto.inviteeId);
    if (alreadyPending) {
      throw ApiError.conflict('This designer already has a pending invitation to this project');
    }

    const input: CreateInvitationInput = {
      collaborationId: collaboration._id,
      inviterId: new Types.ObjectId(inviterId),
      inviteeId: new Types.ObjectId(dto.inviteeId),
      role: dto.role,
      customRoleLabel: dto.customRoleLabel,
      message: dto.message,
    };
    const invitation = await this.invitationRepo.create(input);

    emitAppEvent('peers.invitation_sent', {
      inviteeId: dto.inviteeId,
      inviterId,
      collaborationId,
      collaborationTitle: collaboration.title,
    });

    const designers = await enrichDesigners([dto.inviteeId], this.profileRepo, this.userRepo);
    return toDto(invitation, collaboration.title, designers.get(dto.inviteeId) ?? UNKNOWN_DESIGNER);
  }

  async acceptInvitation(userId: string, invitationId: string): Promise<InvitationDto> {
    const invitation = await this.requirePendingInvitation(invitationId, userId, 'accept');
    const collaboration = await this.requireCollaboration(invitation.collaborationId.toString());

    if (collaboration.membersCount >= collaboration.maxTeamSize) {
      throw ApiError.badRequest('This project has already reached its maximum team size');
    }

    await this.memberRepo.create({
      collaborationId: invitation.collaborationId,
      userId: invitation.inviteeId,
      role: invitation.role,
      customRoleLabel: invitation.customRoleLabel ?? undefined,
    });
    await this.collaborationRepo.incrementCount(invitation.collaborationId.toString(), 'membersCount', 1);

    const updated = await this.invitationRepo.setStatus(invitationId, 'accepted');
    if (!updated) {
      throw ApiError.notFound('Invitation not found');
    }

    emitAppEvent('peers.invitation_accepted', {
      inviterId: invitation.inviterId.toString(),
      inviteeId: userId,
      collaborationId: invitation.collaborationId.toString(),
      collaborationTitle: collaboration.title,
    });

    const designers = await enrichDesigners([userId], this.profileRepo, this.userRepo);
    return toDto(updated, collaboration.title, designers.get(userId) ?? UNKNOWN_DESIGNER);
  }

  async rejectInvitation(userId: string, invitationId: string): Promise<InvitationDto> {
    const invitation = await this.requirePendingInvitation(invitationId, userId, 'reject');
    const collaboration = await this.requireCollaboration(invitation.collaborationId.toString());

    const updated = await this.invitationRepo.setStatus(invitationId, 'rejected');
    if (!updated) {
      throw ApiError.notFound('Invitation not found');
    }

    const designers = await enrichDesigners([userId], this.profileRepo, this.userRepo);
    return toDto(updated, collaboration.title, designers.get(userId) ?? UNKNOWN_DESIGNER);
  }

  async withdrawInvitation(userId: string, invitationId: string): Promise<void> {
    const invitation = await this.requireInvitation(invitationId);
    if (invitation.status !== 'pending') {
      throw ApiError.badRequest('Only a pending invitation can be withdrawn');
    }

    const collaboration = await this.requireCollaboration(invitation.collaborationId.toString());
    await this.assertCanManage(invitation.collaborationId.toString(), collaboration.ownerId.toString(), userId);

    await this.invitationRepo.setStatus(invitationId, 'withdrawn');
  }

  async listMyInvitations(
    userId: string,
    status: InvitationStatus | undefined,
    query: InvitationFeedQuery,
  ): Promise<CursorPaginatedResult<InvitationDto>> {
    const { cursor, limit } = normalizeCursorPagination(query);
    const rows = await this.invitationRepo.listByInvitee(userId, status, cursor, limit + 1);
    const page = buildCursorPage(
      rows,
      limit,
      (row) => row.createdAt.getTime(),
      (row) => row.id as string,
    );

    const collaborationIds = Array.from(new Set(page.items.map((row) => row.collaborationId.toString())));
    const collaborations = await Promise.all(collaborationIds.map((id) => this.collaborationRepo.findById(id)));
    const titleById = new Map(
      collaborations.filter((c): c is NonNullable<typeof c> => c !== null).map((c) => [c.id as string, c.title]),
    );

    const designers = await enrichDesigners([userId], this.profileRepo, this.userRepo);
    const invitee = designers.get(userId) ?? UNKNOWN_DESIGNER;

    return {
      items: page.items.map((row) => toDto(row, titleById.get(row.collaborationId.toString()) ?? 'Unknown project', invitee)),
      nextCursor: page.nextCursor,
      hasMore: page.hasMore,
    };
  }

  async listCollaborationInvitations(
    userId: string,
    collaborationId: string,
    status: InvitationStatus | undefined,
  ): Promise<InvitationDto[]> {
    const collaboration = await this.requireCollaboration(collaborationId);
    await this.assertCanManage(collaborationId, collaboration.ownerId.toString(), userId);

    const invitations = await this.invitationRepo.listByCollaboration(collaborationId, status);
    const designers = await enrichDesigners(
      invitations.map((invitation) => invitation.inviteeId.toString()),
      this.profileRepo,
      this.userRepo,
    );

    return invitations.map((invitation) =>
      toDto(invitation, collaboration.title, designers.get(invitation.inviteeId.toString()) ?? UNKNOWN_DESIGNER),
    );
  }

  // ------------------------------------------------------------- helpers

  private async assertCanManage(collaborationId: string, ownerId: string, userId: string): Promise<void> {
    await assertCanManageCollaboration(
      this.memberRepo,
      collaborationId,
      ownerId,
      userId,
      'Only the project owner or a co-owner can manage invitations',
    );
  }

  private async requirePendingInvitation(
    invitationId: string,
    userId: string,
    action: string,
  ): Promise<CollaborationInvitationDocument> {
    const invitation = await this.requireInvitation(invitationId);
    if (invitation.inviteeId.toString() !== userId) {
      throw ApiError.forbidden(`You can only ${action} your own invitations`);
    }
    if (invitation.status !== 'pending') {
      throw ApiError.badRequest(`This invitation is no longer pending`);
    }
    return invitation;
  }

  private async requireInvitation(invitationId: string): Promise<CollaborationInvitationDocument> {
    const invitation = await this.invitationRepo.findById(invitationId);
    if (!invitation) {
      throw ApiError.notFound('Invitation not found');
    }
    return invitation;
  }

  private async requireCollaboration(collaborationId: string) {
    const collaboration = await this.collaborationRepo.findById(collaborationId);
    if (!collaboration) {
      throw ApiError.notFound('Collaboration not found');
    }
    return collaboration;
  }
}

export const collaborationInvitationService = new CollaborationInvitationService();
