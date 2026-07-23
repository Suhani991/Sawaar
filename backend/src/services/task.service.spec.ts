import { describe, it, expect, vi } from 'vitest';
import { Types } from 'mongoose';
import { TaskService } from '@services/task.service';
import type { ITaskRepository } from '@interfaces/task-repository.interface';
import type { ITaskCommentRepository } from '@interfaces/task-comment-repository.interface';
import type { ITaskAttachmentRepository } from '@interfaces/task-attachment-repository.interface';
import type { ICollaborationRepository } from '@interfaces/collaboration-repository.interface';
import type { ICollaborationMemberRepository } from '@interfaces/collaboration-member-repository.interface';
import type { ICloudinaryService } from '@interfaces/cloudinary-service.interface';
import type { TaskDocument } from '@models/task.model';
import type { TaskCommentDocument } from '@models/task-comment.model';
import type { TaskAttachmentDocument } from '@models/task-attachment.model';
import type { CollaborationDocument } from '@models/collaboration.model';
import type { CollaborationMemberDocument } from '@models/collaboration-member.model';

function createMockTaskRepo(overrides: Partial<ITaskRepository> = {}): ITaskRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    updateById: vi.fn(),
    deleteById: vi.fn(),
    setStatus: vi.fn(),
    incrementCount: vi.fn(),
    listByCollaboration: vi.fn().mockResolvedValue([]),
    ...overrides,
  };
}

function createMockCommentRepo(overrides: Partial<ITaskCommentRepository> = {}): ITaskCommentRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    deleteById: vi.fn(),
    listByTask: vi.fn().mockResolvedValue([]),
    ...overrides,
  };
}

function createMockAttachmentRepo(overrides: Partial<ITaskAttachmentRepository> = {}): ITaskAttachmentRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    deleteById: vi.fn(),
    listByTask: vi.fn().mockResolvedValue([]),
    ...overrides,
  };
}

function createMockCollaborationRepo(
  overrides: Partial<ICollaborationRepository> = {},
): ICollaborationRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    updateById: vi.fn(),
    deleteById: vi.fn(),
    setStatus: vi.fn(),
    incrementCount: vi.fn(),
    listByOwner: vi.fn(),
    listByIds: vi.fn(),
    listPublic: vi.fn(),
    getTopRequiredSkills: vi.fn().mockResolvedValue([]),
    recommendForSkills: vi.fn().mockResolvedValue([]),
    setModerationStatus: vi.fn().mockResolvedValue(undefined),
    countAll: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
}

function createMockMemberRepo(
  overrides: Partial<ICollaborationMemberRepository> = {},
): ICollaborationMemberRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    findByCollaborationAndUser: vi.fn().mockResolvedValue(null),
    updateRole: vi.fn(),
    deleteById: vi.fn(),
    listByCollaboration: vi.fn().mockResolvedValue([]),
    listCollaborationIdsByUser: vi.fn().mockResolvedValue([]),
    countByCollaboration: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
}

function createMockCloudinary(overrides: Partial<ICloudinaryService> = {}): ICloudinaryService {
  return {
    uploadImage: vi.fn().mockResolvedValue({ url: 'https://cdn/img.jpg', publicId: 'img-1', bytes: 100, format: 'jpg' }),
    uploadVideo: vi.fn().mockResolvedValue({ url: 'https://cdn/vid.mp4', publicId: 'vid-1', bytes: 100, format: 'mp4' }),
    uploadRaw: vi.fn().mockResolvedValue({ url: 'https://cdn/doc.pdf', publicId: 'doc-1', bytes: 100, format: 'pdf' }),
    deleteAsset: vi.fn(),
    getVideoThumbnailUrl: vi.fn(),
    ...overrides,
  };
}

const OWNER_ID = new Types.ObjectId().toString();
const MEMBER_ID = new Types.ObjectId().toString();
const OUTSIDER_ID = new Types.ObjectId().toString();
const COLLAB_ID = new Types.ObjectId().toString();
const TASK_ID = new Types.ObjectId().toString();

function makeCollaboration(overrides: Partial<CollaborationDocument> = {}): CollaborationDocument {
  return {
    id: COLLAB_ID,
    _id: new Types.ObjectId(COLLAB_ID),
    ownerId: new Types.ObjectId(OWNER_ID),
    ...overrides,
  } as CollaborationDocument;
}

function makeMember(overrides: Partial<CollaborationMemberDocument> = {}): CollaborationMemberDocument {
  return {
    id: new Types.ObjectId().toString(),
    collaborationId: new Types.ObjectId(COLLAB_ID),
    userId: new Types.ObjectId(MEMBER_ID),
    role: 'designer',
    ...overrides,
  } as CollaborationMemberDocument;
}

function makeTask(overrides: Partial<TaskDocument> = {}): TaskDocument {
  return {
    id: TASK_ID,
    _id: new Types.ObjectId(TASK_ID),
    collaborationId: new Types.ObjectId(COLLAB_ID),
    title: 'Sketch the bodice',
    description: null,
    assignedMemberId: null,
    createdBy: new Types.ObjectId(OWNER_ID),
    priority: 'medium',
    dueDate: null,
    status: 'todo',
    commentsCount: 0,
    attachmentsCount: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as TaskDocument;
}

function makeComment(overrides: Partial<TaskCommentDocument> = {}): TaskCommentDocument {
  return {
    id: new Types.ObjectId().toString(),
    taskId: new Types.ObjectId(TASK_ID),
    authorId: new Types.ObjectId(MEMBER_ID),
    text: 'Looks great',
    createdAt: new Date(),
    ...overrides,
  } as TaskCommentDocument;
}

function makeAttachment(overrides: Partial<TaskAttachmentDocument> = {}): TaskAttachmentDocument {
  return {
    id: new Types.ObjectId().toString(),
    taskId: new Types.ObjectId(TASK_ID),
    uploadedBy: new Types.ObjectId(MEMBER_ID),
    type: 'image',
    url: 'https://cdn/img.jpg',
    publicId: 'img-1',
    filename: 'sketch.jpg',
    bytes: 100,
    createdAt: new Date(),
    ...overrides,
  } as TaskAttachmentDocument;
}

function buildService(opts: {
  taskRepo?: ITaskRepository;
  commentRepo?: ITaskCommentRepository;
  attachmentRepo?: ITaskAttachmentRepository;
  collaborationRepo?: ICollaborationRepository;
  memberRepo?: ICollaborationMemberRepository;
  cloudinary?: ICloudinaryService;
} = {}) {
  return new TaskService(
    opts.taskRepo ?? createMockTaskRepo({ findById: vi.fn().mockResolvedValue(makeTask()) }),
    opts.commentRepo ?? createMockCommentRepo(),
    opts.attachmentRepo ?? createMockAttachmentRepo(),
    opts.collaborationRepo ?? createMockCollaborationRepo({ findById: vi.fn().mockResolvedValue(makeCollaboration()) }),
    opts.memberRepo ?? createMockMemberRepo({ findByCollaborationAndUser: vi.fn().mockResolvedValue(makeMember()) }),
    opts.cloudinary ?? createMockCloudinary(),
  );
}

describe('TaskService.createTask', () => {
  it('creates a task when the caller is a project member', async () => {
    const taskRepo = createMockTaskRepo({
      create: vi.fn().mockResolvedValue(makeTask({ title: 'Sketch the bodice' })),
    });
    const service = buildService({ taskRepo });

    const dto = await service.createTask(MEMBER_ID, COLLAB_ID, { title: 'Sketch the bodice' });

    expect(taskRepo.create).toHaveBeenCalledWith(expect.objectContaining({ title: 'Sketch the bodice' }));
    expect(dto.status).toBe('todo');
  });

  it('rejects a non-member creating a task', async () => {
    const memberRepo = createMockMemberRepo({ findByCollaborationAndUser: vi.fn().mockResolvedValue(null) });
    const service = buildService({ memberRepo });

    await expect(service.createTask(OUTSIDER_ID, COLLAB_ID, { title: 'X' })).rejects.toMatchObject({
      statusCode: 404,
    });
  });

  it('rejects assigning a task to a non-member', async () => {
    const memberRepo = createMockMemberRepo({
      findByCollaborationAndUser: vi.fn().mockImplementation(async (_collabId: string, userId: string) =>
        userId === MEMBER_ID ? makeMember() : null,
      ),
    });
    const service = buildService({ memberRepo });

    await expect(
      service.createTask(MEMBER_ID, COLLAB_ID, { title: 'X', assignedMemberId: OUTSIDER_ID }),
    ).rejects.toMatchObject({ statusCode: 400 });
  });
});

describe('TaskService.updateTaskStatus', () => {
  it('moves the task to a new column', async () => {
    const taskRepo = createMockTaskRepo({
      findById: vi.fn().mockResolvedValue(makeTask()),
      setStatus: vi.fn().mockResolvedValue(makeTask({ status: 'in_progress' })),
    });
    const service = buildService({ taskRepo });

    const dto = await service.updateTaskStatus(MEMBER_ID, TASK_ID, 'in_progress');
    expect(dto.status).toBe('in_progress');
  });
});

describe('TaskService.deleteTask', () => {
  it('allows the task creator to delete it', async () => {
    const taskRepo = createMockTaskRepo({ findById: vi.fn().mockResolvedValue(makeTask({ createdBy: new Types.ObjectId(MEMBER_ID) })) });
    const service = buildService({ taskRepo });

    await service.deleteTask(MEMBER_ID, TASK_ID);
    expect(taskRepo.deleteById).toHaveBeenCalledWith(TASK_ID);
  });

  it('allows a project manager to delete someone else\'s task', async () => {
    const taskRepo = createMockTaskRepo({ findById: vi.fn().mockResolvedValue(makeTask({ createdBy: new Types.ObjectId(MEMBER_ID) })) });
    const service = buildService({ taskRepo });

    await service.deleteTask(OWNER_ID, TASK_ID);
    expect(taskRepo.deleteById).toHaveBeenCalledWith(TASK_ID);
  });

  it('rejects a plain member deleting someone else\'s task', async () => {
    const otherMemberId = new Types.ObjectId().toString();
    const taskRepo = createMockTaskRepo({ findById: vi.fn().mockResolvedValue(makeTask({ createdBy: new Types.ObjectId(MEMBER_ID) })) });
    const memberRepo = createMockMemberRepo({
      findByCollaborationAndUser: vi.fn().mockResolvedValue(makeMember({ userId: new Types.ObjectId(otherMemberId) })),
    });
    const service = buildService({ taskRepo, memberRepo });

    await expect(service.deleteTask(otherMemberId, TASK_ID)).rejects.toMatchObject({ statusCode: 403 });
  });

  it('deletes comments and attachments (including their Cloudinary assets) when deleting a task', async () => {
    const taskRepo = createMockTaskRepo({ findById: vi.fn().mockResolvedValue(makeTask({ createdBy: new Types.ObjectId(MEMBER_ID) })) });
    const commentRepo = createMockCommentRepo({ listByTask: vi.fn().mockResolvedValue([makeComment()]) });
    const attachmentRepo = createMockAttachmentRepo({ listByTask: vi.fn().mockResolvedValue([makeAttachment()]) });
    const cloudinary = createMockCloudinary();
    const service = buildService({ taskRepo, commentRepo, attachmentRepo, cloudinary });

    await service.deleteTask(MEMBER_ID, TASK_ID);

    expect(commentRepo.deleteById).toHaveBeenCalled();
    expect(cloudinary.deleteAsset).toHaveBeenCalledWith('img-1', 'image');
    expect(attachmentRepo.deleteById).toHaveBeenCalled();
  });
});

describe('TaskService comments', () => {
  it('adds a comment and increments the task counter', async () => {
    const taskRepo = createMockTaskRepo({ findById: vi.fn().mockResolvedValue(makeTask()) });
    const commentRepo = createMockCommentRepo({
      create: vi.fn().mockImplementation(async (input) => makeComment(input as never)),
    });
    const service = buildService({ taskRepo, commentRepo });

    await service.addComment(MEMBER_ID, TASK_ID, 'Looks great');

    expect(taskRepo.incrementCount).toHaveBeenCalledWith(TASK_ID, 'commentsCount', 1);
  });

  it('allows the comment author to delete their own comment', async () => {
    const comment = makeComment({ authorId: new Types.ObjectId(MEMBER_ID) });
    const commentRepo = createMockCommentRepo({ findById: vi.fn().mockResolvedValue(comment) });
    const service = buildService({ commentRepo });

    await service.deleteComment(MEMBER_ID, comment.id as string);
    expect(commentRepo.deleteById).toHaveBeenCalledWith(comment.id);
  });

  it('rejects a non-author, non-manager deleting a comment', async () => {
    const otherMemberId = new Types.ObjectId().toString();
    const comment = makeComment({ authorId: new Types.ObjectId(MEMBER_ID) });
    const commentRepo = createMockCommentRepo({ findById: vi.fn().mockResolvedValue(comment) });
    const memberRepo = createMockMemberRepo({
      findByCollaborationAndUser: vi.fn().mockResolvedValue(makeMember({ userId: new Types.ObjectId(otherMemberId) })),
    });
    const service = buildService({ commentRepo, memberRepo });

    await expect(service.deleteComment(otherMemberId, comment.id as string)).rejects.toMatchObject({
      statusCode: 403,
    });
  });
});

describe('TaskService attachments', () => {
  it('uploads attachments via cloudinary based on file type and increments the counter', async () => {
    const attachmentRepo = createMockAttachmentRepo({
      create: vi.fn().mockImplementation(async (input) => makeAttachment(input as never)),
    });
    const cloudinary = createMockCloudinary();
    const service = buildService({ attachmentRepo, cloudinary });
    const file = { mimetype: 'image/jpeg', size: 1000, buffer: Buffer.from('x'), originalname: 'sketch.jpg' } as Express.Multer.File;

    const dtos = await service.addAttachments(MEMBER_ID, TASK_ID, [file]);

    expect(cloudinary.uploadImage).toHaveBeenCalled();
    expect(dtos).toHaveLength(1);
  });

  it('rejects an unsupported attachment file type', async () => {
    const service = buildService();
    const file = { mimetype: 'application/zip', size: 1000, buffer: Buffer.from('x'), originalname: 'archive.zip' } as Express.Multer.File;

    await expect(service.addAttachments(MEMBER_ID, TASK_ID, [file])).rejects.toMatchObject({ statusCode: 400 });
  });

  it('allows the uploader to delete their own attachment', async () => {
    const attachment = makeAttachment({ uploadedBy: new Types.ObjectId(MEMBER_ID) });
    const attachmentRepo = createMockAttachmentRepo({ findById: vi.fn().mockResolvedValue(attachment) });
    const cloudinary = createMockCloudinary();
    const service = buildService({ attachmentRepo, cloudinary });

    await service.deleteAttachment(MEMBER_ID, attachment.id as string);

    expect(cloudinary.deleteAsset).toHaveBeenCalledWith('img-1', 'image');
    expect(attachmentRepo.deleteById).toHaveBeenCalledWith(attachment.id);
  });
});
