import { Schema, model, type HydratedDocument, type Types } from 'mongoose';
import type { NotificationCategory } from '@models/notification.model';

/** One row per user — which categories they've muted, plus a realtime on/off switch. */
export interface INotificationPreference {
  userId: Types.ObjectId;
  mutedCategories: NotificationCategory[];
  realtimeEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const notificationPreferenceSchema = new Schema<INotificationPreference>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    mutedCategories: {
      type: [String],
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
      default: [],
    },
    realtimeEnabled: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export type NotificationPreferenceDocument = HydratedDocument<INotificationPreference>;
export const NotificationPreferenceModel = model<INotificationPreference>(
  'NotificationPreference',
  notificationPreferenceSchema,
);
