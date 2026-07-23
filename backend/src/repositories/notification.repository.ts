import { NotificationModel, type NotificationDocument } from '@models/notification.model';
import type { CreateNotificationInput, INotificationRepository } from '@interfaces/notification-repository.interface';
import { cursorFilterDesc, type CursorPayload } from '@utils/cursor-pagination';

export class NotificationRepository implements INotificationRepository {
  async create(input: CreateNotificationInput): Promise<NotificationDocument> {
    return NotificationModel.create(input);
  }

  async findById(id: string): Promise<NotificationDocument | null> {
    return NotificationModel.findById(id);
  }

  async listByGroup(groupId: string, cursor: CursorPayload | null, fetchLimit: number): Promise<NotificationDocument[]> {
    const query = {
      groupId,
      ...cursorFilterDesc(cursor, 'createdAt', (v) => new Date(v)),
    };
    return NotificationModel.find(query).sort({ createdAt: -1, _id: -1 }).limit(fetchLimit);
  }

  async deleteByGroup(groupId: string): Promise<void> {
    await NotificationModel.deleteMany({ groupId });
  }

  async countAll(): Promise<number> {
    return NotificationModel.countDocuments({});
  }
}

export const notificationRepository = new NotificationRepository();
