import { Schema, model, type HydratedDocument, type Types } from 'mongoose';
import type { NotificationCategory, NotificationPriority, NotificationType } from '@models/notification.model';

/**
 * The read-model the frontend actually queries. One row per
 * `(recipientId, groupKey)` — repeated similar events (e.g. five likes on the
 * same portfolio project) bump `count`/`sampleActorIds` on the same row
 * instead of piling up as separate feed entries ("8 designers liked your
 * portfolio" instead of 8 rows). Non-groupable events (a single job-status
 * change, a direct message) get a `groupKey` unique to that one event, so
 * they never merge with anything and behave like an ungrouped notification.
 */
export interface INotificationGroup {
  recipientId: Types.ObjectId;
  groupKey: string;
  category: NotificationCategory;
  type: NotificationType;
  priority: NotificationPriority;
  count: number;
  /** Most recent few actors, newest first — enough to render "Aria, Beau + 6 others". */
  sampleActorIds: Types.ObjectId[];
  title: string;
  body: string;
  link: string | null;
  metadata: Record<string, unknown>;
  isRead: boolean;
  readAt: Date | null;
  isArchived: boolean;
  archivedAt: Date | null;
  lastEventAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const notificationGroupSchema = new Schema<INotificationGroup>(
  {
    recipientId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    groupKey: { type: String, required: true, maxlength: 200 },
    category: {
      type: String,
      enum: [
        'auth',
        'feed',
        'portfolio',
        'jobs',
        'talentmatch',
        'recruiter',
        'peers',
        'messaging',
        'trendpulse',
        'mentor',
        'admin',
      ],
      required: true,
    },
    type: { type: String, required: true },
    priority: { type: String, enum: ['low', 'normal', 'high', 'urgent'], default: 'normal' },
    count: { type: Number, default: 1, min: 1 },
    sampleActorIds: { type: [Schema.Types.ObjectId], ref: 'User', default: [] },
    title: { type: String, required: true, maxlength: 200 },
    body: { type: String, required: true, maxlength: 500 },
    link: { type: String, default: null },
    metadata: { type: Schema.Types.Mixed, default: {} },
    isRead: { type: Boolean, default: false },
    readAt: { type: Date, default: null },
    isArchived: { type: Boolean, default: false },
    archivedAt: { type: Date, default: null },
    lastEventAt: { type: Date, required: true },
  },
  { timestamps: true },
);

// Idempotent upsert target — "find the bucket this event folds into."
notificationGroupSchema.index({ recipientId: 1, groupKey: 1 }, { unique: true });
// Notification Center feed — cursor pagination on (lastEventAt, _id).
notificationGroupSchema.index({ recipientId: 1, isArchived: 1, lastEventAt: -1, _id: -1 });
// Unread badge count — cheap indexed count query.
notificationGroupSchema.index({ recipientId: 1, isRead: 1, isArchived: 1 });
// Category filter tab.
notificationGroupSchema.index({ recipientId: 1, category: 1, lastEventAt: -1 });
// "Search notifications."
notificationGroupSchema.index({ title: 'text', body: 'text' });

export type NotificationGroupDocument = HydratedDocument<INotificationGroup>;
export const NotificationGroupModel = model<INotificationGroup>('NotificationGroup', notificationGroupSchema);
