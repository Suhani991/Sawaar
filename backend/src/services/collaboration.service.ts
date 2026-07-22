import { Types } from 'mongoose';
import type {
  CollaborationDocument,
  CollaborationStatus,
  CollaborationVisibility,
  IReferenceImage,
  ITimeline,
  ProjectType,
} from '@models/collaboration.model';
import type { CollaborationRole } from '@models/collaboration-member.model';
import type {
  CreateCollaborationInput,
  ICollaborationRepository,
  PublicCollaborationFilters,
  UpdateCollaborationInput,
} from '@interfaces/collaboration-repository.interface';
import type { ICollaborationMemberRepository } from '@interfaces/collaboration-member-repository.interface';
import type { ICloudinaryService } from '@interfaces/cloudinary-service.interface';
import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import { collaborationRepository } from '@repositories/collaboration.repository';
import { collaborationMemberRepository } from '@repositories/collaboration-member.repository';
import { profileRepository } from '@repositories/profile.repository';
import { userRepository } from '@repositories/user.repository';
import { cloudinaryService } from '@services/cloudinary.service';
import { assertCanManageCollaboration } from '@services/collaboration/permissions';
import { toCollaborationDto as toDto, type CollaborationDto } from '@services/collaboration/dto';
import { enrichDesigners, UNKNOWN_DESIGNER, type DesignerSummary } from '@services/designer-summary';
import { assertOwnership } from '@services/validation.service';
import { assertValidMediaFile } from '@utils/media-validation';
import { normalizePagination } from '@utils/pagination';
import { ApiError } from '@utils/ApiError';
import { env } from '@config/env';
import { emitAppEvent } from '@events/app-events';
import type { PaginatedResult, PaginationQuery } from '@sawaar/shared';

export type { CollaborationDto } from '@services/collaboration/dto';

export interface CreateCollaborationDto {
  title: string;
  description: string;
  requiredSkills?: string[];
  category: string;
  projectType?: ProjectType;
  timeline?: Partial<ITimeline>;
  expectedDeliverables?: string[];
  visibility?: CollaborationVisibility;
  maxTeamSize?: number;
}

export type UpdateCollaborationDto = Partial<CreateCollaborationDto>;

export interface MemberDto {
  id: string;
  designer: DesignerSummary;
  role: CollaborationRole;
  customRoleLabel: string | null;
  joinedAt: Date;
}

export interface ListPublicCollaborationsQuery {
  q?: string;
  skill?: string;
  category?: string;
  projectType?: ProjectType;
  sort?: 'newest' | 'popular';
  hasOpenPositions?: boolean;
  startingAfter?: Date;
}

/**
 * Collaboration project CRUD + lifecycle (archive/complete/leave) + the
 * membership-role permission checks every mutation relies on. Invitations
 * live in `collaboration-invitation.service.ts`, tasks in `task.service.ts` —
 * split the same way Job/JobApplication/TalentMatch are split, not merged
 * into one oversized service.
 */
export class CollaborationService {
  constructor(
    private readonly collaborationRepo: ICollaborationRepository = collaborationRepository,
    private readonly memberRepo: ICollaborationMemberRepository = collaborationMemberRepository,
    private readonly cloudinary: ICloudinaryService = cloudinaryService,
    private readonly profileRepo: IProfileRepository = profileRepository,
    private readonly userRepo: IUserRepository = userRepository,
  ) {}

  async createCollaboration(
    ownerId: string,
    dto: CreateCollaborationDto,
    moodBoardFile?: Express.Multer.File,
    referenceImageFiles: Express.Multer.File[] = [],
  ): Promise<CollaborationDto> {
    let moodBoardUrl: string | undefined;
    let moodBoardPublicId: string | undefined;
    if (moodBoardFile) {
      assertValidMediaFile(moodBoardFile);
      const result = await this.cloudinary.uploadImage(moodBoardFile.buffer, `sawaar/${env.NODE_ENV}/collaborations/${ownerId}`);
      moodBoardUrl = result.url;
      moodBoardPublicId = result.publicId;
    }

    const referenceImages: IReferenceImage[] = await Promise.all(
      referenceImageFiles.map(async (file) => {
        assertValidMediaFile(file);
        const result = await this.cloudinary.uploadImage(file.buffer, `sawaar/${env.NODE_ENV}/collaborations/${ownerId}`);
        return { url: result.url, publicId: result.publicId };
      }),
    );

    const input: CreateCollaborationInput = {
      ownerId,
      title: dto.title,
      description: dto.description,
      moodBoardUrl,
      moodBoardPublicId,
      referenceImages,
      requiredSkills: dto.requiredSkills,
      category: dto.category,
      projectType: dto.projectType,
      timeline: dto.timeline,
      expectedDeliverables: dto.expectedDeliverables,
      visibility: dto.visibility,
      maxTeamSize: dto.maxTeamSize,
    };

    const collaboration = await this.collaborationRepo.create(input);
    await this.memberRepo.create({
      collaborationId: collaboration._id,
      userId: new Types.ObjectId(ownerId),
      role: 'owner',
    });

    return toDto(collaboration, 'owner');
  }

  async getCollaboration(collaborationId: string, requestingUserId?: string): Promise<CollaborationDto> {
    const collaboration = await this.requireCollaboration(collaborationId);
    const myRole = await this.resolveViewerRole(collaboration, requestingUserId);

    if (collaboration.visibility === 'private' && myRole === null) {
      throw ApiError.notFound('Collaboration not found');
    }

    return toDto(collaboration, myRole);
  }

  async listMyCollaborations(userId: string, pagination: PaginationQuery): Promise<PaginatedResult<CollaborationDto>> {
    const normalized = normalizePagination(pagination);
    const ids = await this.memberRepo.listCollaborationIdsByUser(userId);
    const { items, totalItems } = await this.collaborationRepo.listByIds(ids, normalized);

    return {
      items: items.map((item) => toDto(item, item.ownerId.toString() === userId ? 'owner' : null)),
      page: normalized.page,
      limit: normalized.limit,
      totalItems,
      totalPages: Math.ceil(totalItems / normalized.limit),
    };
  }

  async listPublicCollaborations(
    query: ListPublicCollaborationsQuery,
    pagination: PaginationQuery,
  ): Promise<PaginatedResult<CollaborationDto>> {
    const normalized = normalizePagination(pagination);
    const filters: PublicCollaborationFilters = {
      q: query.q,
      skill: query.skill,
      category: query.category,
      projectType: query.projectType,
      hasOpenPositions: query.hasOpenPositions,
      startingAfter: query.startingAfter,
    };
    const { items, totalItems } = await this.collaborationRepo.listPublic(
      filters,
      query.sort ?? 'newest',
      normalized,
    );

    return {
      items: items.map((item) => toDto(item)),
      page: normalized.page,
      limit: normalized.limit,
      totalItems,
      totalPages: Math.ceil(totalItems / normalized.limit),
    };
  }

  async updateCollaboration(userId: string, collaborationId: string, dto: UpdateCollaborationDto): Promise<CollaborationDto> {
    const collaboration = await this.requireCollaboration(collaborationId);
    await this.assertCanManage(collaboration, userId);

    const update: UpdateCollaborationInput = { ...dto };
    const updated = await this.collaborationRepo.updateById(collaborationId, update);
    if (!updated) {
      throw ApiError.notFound('Collaboration not found');
    }
    return toDto(updated, await this.resolveViewerRole(updated, userId));
  }

  async completeCollaboration(userId: string, collaborationId: string): Promise<CollaborationDto> {
    const collaboration = await this.requireCollaboration(collaborationId);
    await this.assertCanManage(collaboration, userId);
    const result = await this.setStatus(collaborationId, 'completed', userId);

    const members = await this.memberRepo.listByCollaboration(collaborationId);
    const recipientIds = members.map((m) => m.userId.toString()).filter((id) => id !== userId);
    if (recipientIds.length > 0) {
      emitAppEvent('peers.collaboration_completed', {
        recipientIds,
        collaborationId,
        collaborationTitle: collaboration.title,
      });
    }

    return result;
  }

  async archiveCollaboration(userId: string, collaborationId: string): Promise<CollaborationDto> {
    const collaboration = await this.requireCollaboration(collaborationId);
    await this.assertCanManage(collaboration, userId);
    return this.setStatus(collaborationId, 'archived', userId);
  }

  async deleteCollaboration(userId: string, collaborationId: string): Promise<void> {
    const collaboration = await this.requireCollaboration(collaborationId);
    assertOwnership(collaboration.ownerId, userId, 'Only the project owner can delete this collaboration');

    if (collaboration.moodBoardPublicId) {
      await this.cloudinary.deleteAsset(collaboration.moodBoardPublicId, 'image');
    }
    await Promise.all(
      collaboration.referenceImages.map((image) => this.cloudinary.deleteAsset(image.publicId, 'image')),
    );

    await this.collaborationRepo.deleteById(collaborationId);
  }

  async leaveCollaboration(userId: string, collaborationId: string): Promise<void> {
    const collaboration = await this.requireCollaboration(collaborationId);
    if (collaboration.ownerId.toString() === userId) {
      throw ApiError.badRequest('The project owner cannot leave — delete the project or transfer ownership instead');
    }

    const membership = await this.memberRepo.findByCollaborationAndUser(collaborationId, userId);
    if (!membership) {
      throw ApiError.notFound('You are not a member of this collaboration');
    }

    await this.memberRepo.deleteById(membership.id as string);
    await this.collaborationRepo.incrementCount(collaborationId, 'membersCount', -1);
  }

  async listMembers(collaborationId: string, requestingUserId?: string): Promise<MemberDto[]> {
    const collaboration = await this.requireCollaboration(collaborationId);
    const myRole = await this.resolveViewerRole(collaboration, requestingUserId);
    if (collaboration.visibility === 'private' && myRole === null) {
      throw ApiError.notFound('Collaboration not found');
    }

    const members = await this.memberRepo.listByCollaboration(collaborationId);
    const designers = await enrichDesigners(
      members.map((member) => member.userId.toString()),
      this.profileRepo,
      this.userRepo,
    );

    return members.map((member) => ({
      id: member.id as string,
      designer: designers.get(member.userId.toString()) ?? UNKNOWN_DESIGNER,
      role: member.role,
      customRoleLabel: member.customRoleLabel,
      joinedAt: member.joinedAt,
    }));
  }

  async removeMember(actorId: string, collaborationId: string, memberId: string): Promise<void> {
    const collaboration = await this.requireCollaboration(collaborationId);
    await this.assertCanManage(collaboration, actorId);

    const membership = await this.memberRepo.findById(memberId);
    if (!membership || membership.collaborationId.toString() !== collaborationId) {
      throw ApiError.notFound('Member not found');
    }
    if (membership.userId.toString() === collaboration.ownerId.toString()) {
      throw ApiError.badRequest('The project owner cannot be removed');
    }

    await this.memberRepo.deleteById(memberId);
    await this.collaborationRepo.incrementCount(collaborationId, 'membersCount', -1);
  }

  // ------------------------------------------------------------- helpers

  private async setStatus(
    collaborationId: string,
    status: CollaborationStatus,
    userId: string,
  ): Promise<CollaborationDto> {
    const updated = await this.collaborationRepo.setStatus(collaborationId, status);
    if (!updated) {
      throw ApiError.notFound('Collaboration not found');
    }
    return toDto(updated, await this.resolveViewerRole(updated, userId));
  }

  /** Owner or co_owner only — every mutating action except delete (owner-only) and leave (member-only). */
  private async assertCanManage(collaboration: CollaborationDocument, userId: string): Promise<void> {
    await assertCanManageCollaboration(
      this.memberRepo,
      collaboration.id as string,
      collaboration.ownerId.toString(),
      userId,
    );
  }

  private async resolveViewerRole(
    collaboration: CollaborationDocument,
    userId?: string,
  ): Promise<CollaborationRole | null> {
    if (!userId) {
      return null;
    }
    if (collaboration.ownerId.toString() === userId) {
      return 'owner';
    }
    const membership = await this.memberRepo.findByCollaborationAndUser(collaboration.id as string, userId);
    return membership?.role ?? null;
  }

  private async requireCollaboration(collaborationId: string): Promise<CollaborationDocument> {
    const collaboration = await this.collaborationRepo.findById(collaborationId);
    if (!collaboration) {
      throw ApiError.notFound('Collaboration not found');
    }
    return collaboration;
  }
}

export const collaborationService = new CollaborationService();
