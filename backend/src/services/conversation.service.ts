import { Types } from 'mongoose';
import type { ConversationDocument } from '@models/conversation.model';
import type { ConversationMemberDocument } from '@models/conversation-member.model';
import type { MessageAttachmentType } from '@models/message-attachment.model';
import type { IConversationRepository } from '@interfaces/conversation-repository.interface';
import type {
  IConversationMemberRepository,
  CreateConversationMemberInput,
} from '@interfaces/conversation-member-repository.interface';
import type { IMessageRepository } from '@interfaces/message-repository.interface';
import type { IMessageAttachmentRepository } from '@interfaces/message-attachment-repository.interface';
import type { IMessageReactionRepository } from '@interfaces/message-reaction-repository.interface';
import type { IMessageReadStatusRepository } from '@interfaces/message-read-status-repository.interface';
import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type { ICloudinaryService } from '@interfaces/cloudinary-service.interface';
import type { IRealtimeEmitter } from '@interfaces/realtime-emitter.interface';
import { conversationRepository } from '@repositories/conversation.repository';
import { conversationMemberRepository } from '@repositories/conversation-member.repository';
import { messageRepository } from '@repositories/message.repository';
import { messageAttachmentRepository } from '@repositories/message-attachment.repository';
import { messageReactionRepository } from '@repositories/message-reaction.repository';
import { messageReadStatusRepository } from '@repositories/message-read-status.repository';
import { profileRepository } from '@repositories/profile.repository';
import { userRepository } from '@repositories/user.repository';
import { cloudinaryService } from '@services/cloudinary.service';
import { socketEmitter } from '@socket/emitter';
import { enrichDesigners, UNKNOWN_DESIGNER, type DesignerSummary } from '@services/designer-summary';
import { requireActiveMembership, assertGroupManager, assertGroupOwner } from '@services/messaging/permissions';
import { notificationHooks } from '@services/notifications/notification-hooks';
import {
  toConversationDto,
  toAttachmentDto,
  type ConversationDto,
  type AttachmentDto,
} from '@services/messaging/dto';
import { buildDirectKey } from '@models/conversation.model';
import { SERVER_EVENTS } from '@socket/events';
import { ApiError } from '@utils/ApiError';

const MAX_GROUP_MEMBERS = 100;

export interface CreateGroupInput {
  title: string;
  memberIds: string[];
  collaborationId?: string;
}

export interface UpdateGroupInput {
  title?: string;
}

export interface MemberFlagsInput {
  isPinned?: boolean;
  isArchived?: boolean;
  isMuted?: boolean;
}

export class ConversationService {
  constructor(
    private readonly conversationRepo: IConversationRepository = conversationRepository,
    private readonly memberRepo: IConversationMemberRepository = conversationMemberRepository,
    private readonly messageRepo: IMessageRepository = messageRepository,
    private readonly attachmentRepo: IMessageAttachmentRepository = messageAttachmentRepository,
    private readonly reactionRepo: IMessageReactionRepository = messageReactionRepository,
    private readonly readStatusRepo: IMessageReadStatusRepository = messageReadStatusRepository,
    private readonly profileRepo: IProfileRepository = profileRepository,
    private readonly userRepo: IUserRepository = userRepository,
    private readonly cloudinary: ICloudinaryService = cloudinaryService,
    private readonly emitter: IRealtimeEmitter = socketEmitter,
  ) {}

  // ------------------------------------------------------------ create

  async createDirect(userId: string, otherUserId: string): Promise<ConversationDto> {
    if (userId === otherUserId) {
      throw ApiError.badRequest('You cannot start a conversation with yourself');
    }
    const other = await this.userRepo.findById(otherUserId);
    if (!other) {
      throw ApiError.notFound('User not found');
    }

    const directKey = buildDirectKey(userId, otherUserId);
    const existing = await this.conversationRepo.findByDirectKey(directKey);
    if (existing) {
      return this.buildOne(existing, userId);
    }

    const conversation = await this.conversationRepo.create({
      type: 'direct',
      createdBy: new Types.ObjectId(userId),
      directKey,
    });
    await this.memberRepo.createMany([
      { conversationId: conversation._id, userId: new Types.ObjectId(userId), role: 'member' },
      { conversationId: conversation._id, userId: new Types.ObjectId(otherUserId), role: 'member' },
    ]);
    await this.conversationRepo.incrementMembersCount(conversation.id as string, 2);

    const created = await this.reload(conversation.id as string);
    const dto = await this.buildOne(created, userId);
    this.emitter.emitToUsers([userId, otherUserId], SERVER_EVENTS.CONVERSATION_CREATED, dto);
    return dto;
  }

  async createGroup(userId: string, input: CreateGroupInput): Promise<ConversationDto> {
    const memberIds = Array.from(new Set(input.memberIds.filter((id) => id !== userId)));
    if (memberIds.length === 0) {
      throw ApiError.badRequest('A group needs at least one other member');
    }
    if (memberIds.length + 1 > MAX_GROUP_MEMBERS) {
      throw ApiError.badRequest(`A group can have at most ${MAX_GROUP_MEMBERS} members`);
    }
    const users = await this.userRepo.findByIds(memberIds);
    if (users.length !== memberIds.length) {
      throw ApiError.badRequest('One or more members do not exist');
    }

    const conversation = await this.conversationRepo.create({
      type: 'group',
      createdBy: new Types.ObjectId(userId),
      ownerId: new Types.ObjectId(userId),
      title: input.title.trim(),
      collaborationId: input.collaborationId ? new Types.ObjectId(input.collaborationId) : null,
    });

    const memberDocs: CreateConversationMemberInput[] = [
      { conversationId: conversation._id, userId: new Types.ObjectId(userId), role: 'owner' },
      ...memberIds.map((id) => ({
        conversationId: conversation._id,
        userId: new Types.ObjectId(id),
        role: 'member' as const,
      })),
    ];
    await this.memberRepo.createMany(memberDocs);
    await this.conversationRepo.incrementMembersCount(conversation.id as string, memberDocs.length);

    const created = await this.reload(conversation.id as string);
    const dto = await this.buildOne(created, userId);

    this.emitter.emitToUsers([userId, ...memberIds], SERVER_EVENTS.CONVERSATION_CREATED, dto);
    notificationHooks.onGroupInvite({ conversationId: conversation.id as string, actorId: userId, addedUserIds: memberIds });
    return dto;
  }

  // ------------------------------------------------------------ read

  async listMyConversations(userId: string, includeArchived: boolean): Promise<ConversationDto[]> {
    const memberships = await this.memberRepo.listByUser(userId, { includeArchived });
    const conversationIds = memberships.map((m) => m.conversationId.toString());
    const conversations = await this.conversationRepo.listByIds(conversationIds);
    const dtos = await this.assembleConversationDtos(conversations, userId);
    return this.sortForList(dtos);
  }

  async getConversation(userId: string, conversationId: string): Promise<ConversationDto> {
    await requireActiveMembership(this.memberRepo, conversationId, userId);
    const conversation = await this.reload(conversationId);
    return this.buildOne(conversation, userId);
  }

  async searchConversations(userId: string, q: string): Promise<ConversationDto[]> {
    const term = q.trim().toLowerCase();
    if (!term) {
      return [];
    }
    const all = await this.listMyConversations(userId, true);
    return all.filter((conversation) => {
      if (conversation.title.toLowerCase().includes(term)) {
        return true;
      }
      return conversation.participants.some(
        (participant) =>
          participant.displayName.toLowerCase().includes(term) ||
          participant.username.toLowerCase().includes(term),
      );
    });
  }

  async searchSharedFiles(
    userId: string,
    conversationId: string,
    type: MessageAttachmentType | undefined,
    limit: number,
  ): Promise<AttachmentDto[]> {
    await requireActiveMembership(this.memberRepo, conversationId, userId);
    const attachments = await this.attachmentRepo.listByConversation(conversationId, type, limit);
    return attachments.map(toAttachmentDto);
  }

  // ------------------------------------------------------------ group management

  async updateGroup(userId: string, conversationId: string, input: UpdateGroupInput): Promise<ConversationDto> {
    const { conversation, membership } = await this.requireGroup(userId, conversationId);
    assertGroupManager(membership);
    if (input.title !== undefined) {
      await this.conversationRepo.updateById(conversationId, { title: input.title.trim() });
    }
    const updated = await this.reload(conversationId);
    const dto = await this.buildOne(updated, userId);
    this.broadcastConversationUpdated(conversation, dto);
    return dto;
  }

  async addMembers(userId: string, conversationId: string, memberIds: string[]): Promise<ConversationDto> {
    const { conversation, membership } = await this.requireGroup(userId, conversationId);
    assertGroupManager(membership);

    const toAdd: string[] = [];
    for (const id of Array.from(new Set(memberIds))) {
      const existing = await this.memberRepo.findByConversationAndUser(conversationId, id);
      if (existing && !existing.leftAt) {
        continue; // already an active member
      }
      if (existing) {
        // Re-activate a member who previously left the group.
        existing.leftAt = null;
        existing.role = 'member';
        await existing.save();
      } else {
        await this.memberRepo.create({
          conversationId: conversation._id,
          userId: new Types.ObjectId(id),
          role: 'member',
        });
      }
      toAdd.push(id);
    }
    if (toAdd.length === 0) {
      throw ApiError.badRequest('All of those users are already members');
    }
    await this.conversationRepo.incrementMembersCount(conversationId, toAdd.length);

    const updated = await this.reload(conversationId);
    const dto = await this.buildOne(updated, userId);
    this.emitter.emitToUsers(toAdd, SERVER_EVENTS.CONVERSATION_CREATED, dto);
    this.broadcastConversationUpdated(conversation, dto);
    notificationHooks.onGroupInvite({ conversationId, actorId: userId, addedUserIds: toAdd });
    return dto;
  }

  async removeMember(userId: string, conversationId: string, targetUserId: string): Promise<ConversationDto> {
    const { conversation, membership } = await this.requireGroup(userId, conversationId);
    assertGroupManager(membership);

    const target = await this.memberRepo.findByConversationAndUser(conversationId, targetUserId);
    if (!target || target.leftAt) {
      throw ApiError.notFound('That user is not a member');
    }
    if (target.role === 'owner') {
      throw ApiError.badRequest('The group owner cannot be removed');
    }
    await this.memberRepo.setLeft(target.id as string);
    await this.conversationRepo.incrementMembersCount(conversationId, -1);

    const updated = await this.reload(conversationId);
    const dto = await this.buildOne(updated, userId);
    this.broadcastConversationUpdated(conversation, dto);
    this.emitter.emitToUser(targetUserId, SERVER_EVENTS.CONVERSATION_UPDATED, { conversationId, removed: true });
    return dto;
  }

  async leaveConversation(userId: string, conversationId: string): Promise<void> {
    const membership = await requireActiveMembership(this.memberRepo, conversationId, userId);
    const conversation = await this.reload(conversationId);
    if (conversation.type === 'direct') {
      throw ApiError.badRequest('Direct conversations cannot be left — delete it instead');
    }

    if (membership.role === 'owner') {
      // Auto-transfer to another active member so the group is never orphaned.
      const members = await this.memberRepo.listByConversation(conversationId);
      const heir = members.find((m) => m.userId.toString() !== userId);
      if (heir) {
        await this.memberRepo.updateRole(heir.id as string, 'owner');
        await this.conversationRepo.updateById(conversationId, { ownerId: heir.userId });
      }
    }

    await this.memberRepo.setLeft(membership.id as string);
    await this.conversationRepo.incrementMembersCount(conversationId, -1);
    this.broadcastConversationUpdated(conversation, { conversationId, memberLeft: userId });
  }

  async transferOwnership(userId: string, conversationId: string, targetUserId: string): Promise<ConversationDto> {
    const { conversation, membership } = await this.requireGroup(userId, conversationId);
    assertGroupOwner(membership);

    const target = await this.memberRepo.findByConversationAndUser(conversationId, targetUserId);
    if (!target || target.leftAt) {
      throw ApiError.notFound('That user is not a member');
    }
    await this.memberRepo.updateRole(target.id as string, 'owner');
    await this.memberRepo.updateRole(membership.id as string, 'admin');
    await this.conversationRepo.updateById(conversationId, { ownerId: target.userId });

    const updated = await this.reload(conversationId);
    const dto = await this.buildOne(updated, userId);
    this.broadcastConversationUpdated(conversation, dto);
    return dto;
  }

  // ------------------------------------------------------------ per-user flags

  async setFlags(userId: string, conversationId: string, flags: MemberFlagsInput): Promise<ConversationDto> {
    const membership = await requireActiveMembership(this.memberRepo, conversationId, userId);
    await this.memberRepo.updateFlags(membership.id as string, flags);
    const conversation = await this.reload(conversationId);
    return this.buildOne(conversation, userId);
  }

  // ------------------------------------------------------------ delete

  async deleteConversation(userId: string, conversationId: string): Promise<void> {
    const membership = await requireActiveMembership(this.memberRepo, conversationId, userId);
    const conversation = await this.reload(conversationId);
    if (conversation.type === 'group') {
      assertGroupOwner(membership, 'Only the group owner can delete the group');
    }

    const attachments = await this.attachmentRepo.listAllByConversation(conversationId);
    await Promise.all(
      attachments.map((attachment) => this.cloudinary.deleteAsset(attachment.publicId, attachment.type)),
    );

    await Promise.all([
      this.attachmentRepo.deleteByConversation(conversationId),
      this.reactionRepo.deleteByConversation(conversationId),
      this.messageRepo.deleteByConversation(conversationId),
      this.readStatusRepo.deleteByConversation(conversationId),
    ]);

    const members = await this.memberRepo.listByConversation(conversationId);
    const memberIds = members.map((m) => m.userId.toString());
    await this.memberRepo.deleteByConversation(conversationId);
    await this.conversationRepo.deleteById(conversationId);

    this.emitter.emitToUsers(memberIds, SERVER_EVENTS.CONVERSATION_UPDATED, { conversationId, deleted: true });
  }

  // ------------------------------------------------------------ helpers

  private async requireGroup(
    userId: string,
    conversationId: string,
  ): Promise<{ conversation: ConversationDocument; membership: ConversationMemberDocument }> {
    const membership = await requireActiveMembership(this.memberRepo, conversationId, userId);
    const conversation = await this.reload(conversationId);
    if (conversation.type !== 'group') {
      throw ApiError.badRequest('This action is only valid for group conversations');
    }
    return { conversation, membership };
  }

  private async reload(conversationId: string): Promise<ConversationDocument> {
    const conversation = await this.conversationRepo.findById(conversationId);
    if (!conversation) {
      throw ApiError.notFound('Conversation not found');
    }
    return conversation;
  }

  private broadcastConversationUpdated(conversation: ConversationDocument, payload: unknown): void {
    this.emitter.emitToConversation(conversation.id as string, SERVER_EVENTS.CONVERSATION_UPDATED, payload);
  }

  private async buildOne(conversation: ConversationDocument, userId: string): Promise<ConversationDto> {
    const [dto] = await this.assembleConversationDtos([conversation], userId);
    if (!dto) {
      throw ApiError.notFound('Conversation not found');
    }
    return dto;
  }

  /** Batch-hydrates conversations into DTOs — participants + unread in bounded queries. */
  private async assembleConversationDtos(
    conversations: ConversationDocument[],
    currentUserId: string,
  ): Promise<ConversationDto[]> {
    if (conversations.length === 0) {
      return [];
    }
    const conversationIds = conversations.map((c) => c.id as string);
    const [allMembers, readStatuses] = await Promise.all([
      this.memberRepo.listByConversationIds(conversationIds),
      this.readStatusRepo.listByUserAndConversations(currentUserId, conversationIds),
    ]);

    const membersByConversation = new Map<string, ConversationMemberDocument[]>();
    for (const member of allMembers) {
      const key = member.conversationId.toString();
      membersByConversation.set(key, [...(membersByConversation.get(key) ?? []), member]);
    }
    const lastReadByConversation = new Map<string, Date | null>();
    for (const status of readStatuses) {
      lastReadByConversation.set(status.conversationId.toString(), status.lastReadAt);
    }

    const participantIds = Array.from(new Set(allMembers.map((m) => m.userId.toString())));
    const participants = await enrichDesigners(participantIds, this.profileRepo, this.userRepo);

    const unreadCounts = await Promise.all(
      conversations.map((conversation) =>
        this.messageRepo.countSince(
          conversation.id as string,
          lastReadByConversation.get(conversation.id as string) ?? null,
          currentUserId,
        ),
      ),
    );

    const result: ConversationDto[] = [];
    conversations.forEach((conversation, index) => {
      const members = membersByConversation.get(conversation.id as string) ?? [];
      const myMembership = members.find((m) => m.userId.toString() === currentUserId);
      if (!myMembership) {
        return; // not an active member — skip (defensive)
      }
      const participantSummaries: DesignerSummary[] = members.map(
        (member) => participants.get(member.userId.toString()) ?? { ...UNKNOWN_DESIGNER, userId: member.userId.toString() },
      );
      result.push(
        toConversationDto(conversation, {
          membership: myMembership,
          participants: participantSummaries,
          currentUserId,
          unreadCount: unreadCounts[index],
        }),
      );
    });
    return result;
  }

  private sortForList(dtos: ConversationDto[]): ConversationDto[] {
    return [...dtos].sort((a, b) => {
      if (a.isPinned !== b.isPinned) {
        return a.isPinned ? -1 : 1;
      }
      const aTime = a.lastMessageAt?.getTime() ?? 0;
      const bTime = b.lastMessageAt?.getTime() ?? 0;
      return bTime - aTime;
    });
  }
}

export const conversationService = new ConversationService();
