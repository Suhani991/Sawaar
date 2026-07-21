import type { Types } from 'mongoose';
import type { NotificationDeliveryDocument, NotificationChannel, NotificationDeliveryStatus } from '@models/notification-delivery.model';

export interface CreateDeliveryInput {
  notificationId: Types.ObjectId;
  recipientId: Types.ObjectId;
  channel: NotificationChannel;
  status: NotificationDeliveryStatus;
}

export interface INotificationDeliveryRepository {
  create(input: CreateDeliveryInput): Promise<NotificationDeliveryDocument>;
  markStatus(notificationId: string, channel: NotificationChannel, status: NotificationDeliveryStatus): Promise<void>;
}
