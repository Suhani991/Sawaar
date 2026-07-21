import {
  NotificationDeliveryModel,
  type NotificationDeliveryDocument,
  type NotificationChannel,
  type NotificationDeliveryStatus,
} from '@models/notification-delivery.model';
import type {
  CreateDeliveryInput,
  INotificationDeliveryRepository,
} from '@interfaces/notification-delivery-repository.interface';

export class NotificationDeliveryRepository implements INotificationDeliveryRepository {
  async create(input: CreateDeliveryInput): Promise<NotificationDeliveryDocument> {
    return NotificationDeliveryModel.create(input);
  }

  async markStatus(
    notificationId: string,
    channel: NotificationChannel,
    status: NotificationDeliveryStatus,
  ): Promise<void> {
    await NotificationDeliveryModel.updateOne(
      { notificationId, channel },
      { $set: { status, deliveredAt: status === 'delivered' ? new Date() : null } },
    );
  }
}

export const notificationDeliveryRepository = new NotificationDeliveryRepository();
