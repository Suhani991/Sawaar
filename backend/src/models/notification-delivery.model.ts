import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/**
 * Per-channel delivery attempt for one raw `Notification`. Today the only
 * channel is `socket` (realtime push over the user's personal room); the
 * union already includes `push` so a future mobile/web-push integration is a
 * new channel value + a new dispatcher branch, not a schema migration.
 */
export type NotificationChannel = 'socket' | 'push';
export type NotificationDeliveryStatus = 'pending' | 'delivered' | 'failed' | 'skipped';

export interface INotificationDelivery {
  notificationId: Types.ObjectId;
  recipientId: Types.ObjectId;
  channel: NotificationChannel;
  status: NotificationDeliveryStatus;
  deliveredAt: Date | null;
  createdAt: Date;
}

const notificationDeliverySchema = new Schema<INotificationDelivery>(
  {
    notificationId: { type: Schema.Types.ObjectId, ref: 'Notification', required: true },
    recipientId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    channel: { type: String, enum: ['socket', 'push'], required: true },
    status: { type: String, enum: ['pending', 'delivered', 'failed', 'skipped'], default: 'pending' },
    deliveredAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

notificationDeliverySchema.index({ notificationId: 1, channel: 1 }, { unique: true });
// "Redeliver anything this user missed while offline" — not needed today (groups are
// durable and REST-fetched on reconnect) but indexed so a future push-retry job is a
// query away, not a migration.
notificationDeliverySchema.index({ recipientId: 1, status: 1, createdAt: -1 });

export type NotificationDeliveryDocument = HydratedDocument<INotificationDelivery>;
export const NotificationDeliveryModel = model<INotificationDelivery>(
  'NotificationDelivery',
  notificationDeliverySchema,
);
