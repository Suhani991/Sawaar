import { NotificationGroupModel, type NotificationGroupDocument } from '@models/notification-group.model';
import type {
  GroupSummaryUpdate,
  INotificationGroupRepository,
  IncrementGroupInput,
  ListGroupsFilter,
} from '@interfaces/notification-group-repository.interface';
import { cursorFilterDesc, type CursorPayload } from '@utils/cursor-pagination';

const MAX_SAMPLE_ACTORS = 3;

export class NotificationGroupRepository implements INotificationGroupRepository {
  async incrementAndTouch(input: IncrementGroupInput): Promise<NotificationGroupDocument> {
    const now = new Date();
    const doc = await NotificationGroupModel.findOneAndUpdate(
      { recipientId: input.recipientId, groupKey: input.groupKey },
      {
        $inc: { count: 1 },
        $set: {
          category: input.category,
          type: input.type,
          priority: input.priority,
          isRead: false,
          readAt: null,
          isArchived: false,
          archivedAt: null,
          lastEventAt: now,
        },
        ...(input.actorId
          ? { $push: { sampleActorIds: { $each: [input.actorId], $position: 0, $slice: MAX_SAMPLE_ACTORS } } }
          : {}),
        $setOnInsert: {
          // title/body are placeholders — the service immediately calls updateSummary()
          // once it knows the post-increment count, so these never render as-is.
          title: 'Notification',
          body: '',
          link: null,
          metadata: {},
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    return doc;
  }

  async updateSummary(id: string, update: GroupSummaryUpdate): Promise<NotificationGroupDocument | null> {
    return NotificationGroupModel.findByIdAndUpdate(id, { $set: update }, { new: true });
  }

  async findById(id: string): Promise<NotificationGroupDocument | null> {
    return NotificationGroupModel.findById(id);
  }

  async listForRecipient(
    recipientId: string,
    filter: ListGroupsFilter,
    cursor: CursorPayload | null,
    fetchLimit: number,
  ): Promise<NotificationGroupDocument[]> {
    const query: Record<string, unknown> = {
      recipientId,
      isArchived: filter.isArchived ?? false,
      ...cursorFilterDesc(cursor, 'lastEventAt', (v) => new Date(v)),
    };
    if (filter.category) {
      query.category = filter.category;
    }
    if (typeof filter.isRead === 'boolean') {
      query.isRead = filter.isRead;
    }
    return NotificationGroupModel.find(query).sort({ lastEventAt: -1, _id: -1 }).limit(fetchLimit);
  }

  async search(
    recipientId: string,
    query: string,
    cursor: CursorPayload | null,
    fetchLimit: number,
  ): Promise<NotificationGroupDocument[]> {
    const filter = {
      recipientId,
      $text: { $search: query },
      ...cursorFilterDesc(cursor, 'lastEventAt', (v) => new Date(v)),
    };
    return NotificationGroupModel.find(filter).sort({ lastEventAt: -1, _id: -1 }).limit(fetchLimit);
  }

  async countUnread(recipientId: string): Promise<number> {
    return NotificationGroupModel.countDocuments({ recipientId, isRead: false, isArchived: false });
  }

  async markRead(recipientId: string, id: string): Promise<NotificationGroupDocument | null> {
    return NotificationGroupModel.findOneAndUpdate(
      { _id: id, recipientId },
      { $set: { isRead: true, readAt: new Date() } },
      { new: true },
    );
  }

  async markAllRead(recipientId: string): Promise<number> {
    const result = await NotificationGroupModel.updateMany(
      { recipientId, isRead: false },
      { $set: { isRead: true, readAt: new Date() } },
    );
    return result.modifiedCount;
  }

  async setArchived(recipientId: string, id: string, isArchived: boolean): Promise<NotificationGroupDocument | null> {
    return NotificationGroupModel.findOneAndUpdate(
      { _id: id, recipientId },
      { $set: { isArchived, archivedAt: isArchived ? new Date() : null } },
      { new: true },
    );
  }

  async deleteForRecipient(recipientId: string, id: string): Promise<NotificationGroupDocument | null> {
    return NotificationGroupModel.findOneAndDelete({ _id: id, recipientId });
  }
}

export const notificationGroupRepository = new NotificationGroupRepository();
