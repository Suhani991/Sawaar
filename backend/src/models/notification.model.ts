import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

/**
 * The immutable raw event log — one row per trigger, written by
 * `NotificationService.notify()` before it upserts the read-model
 * `NotificationGroup` the frontend actually queries. Kept separate from the
 * group so re-grouping logic / audit history never has to mutate history,
 * only aggregate it (mirrors Messaging's Message/reaction split: referenced
 * collections, not embedded arrays).
 */
export type NotificationCategory =
  | 'auth'
  | 'feed'
  | 'portfolio'
  | 'jobs'
  | 'talentmatch'
  | 'recruiter'
  | 'peers'
  | 'messaging'
  | 'trendpulse'
  | 'mentor'
  | 'admin';

export type NotificationType =
  | 'welcome'
  | 'password_changed'
  | 'email_verified'
  | 'like_received'
  | 'comment_received'
  | 'reply_received'
  | 'mentioned_in_post'
  | 'new_follower'
  | 'bookmark_milestone'
  | 'portfolio_approved'
  | 'portfolio_viewed'
  | 'ai_analysis_completed'
  | 'job_posted'
  | 'application_submitted'
  | 'application_status_updated'
  | 'interview_scheduled'
  | 'offer_extended'
  | 'application_rejected'
  | 'new_recommended_job'
  | 'new_applicant'
  | 'high_match_candidate'
  | 'candidate_accepted_offer'
  | 'collaboration_invitation'
  | 'invitation_accepted'
  | 'task_assigned'
  | 'task_completed'
  | 'collaboration_completed'
  | 'new_message'
  | 'message_mention'
  | 'group_invitation'
  | 'trend_analysis_ready'
  | 'trend_score_improved'
  | 'portfolio_review_ready'
  | 'new_career_recommendations'
  | 'platform_announcement';

export type NotificationPriority = 'low' | 'normal' | 'high' | 'urgent';

export interface INotification {
  recipientId: Types.ObjectId;
  /** Who/what caused it — null for system/admin notifications. */
  actorId: Types.ObjectId | null;
  category: NotificationCategory;
  type: NotificationType;
  priority: NotificationPriority;
  /** The group this raw event was folded into. */
  groupId: Types.ObjectId;
  title: string;
  body: string;
  /** Deep link the frontend navigates to on click (e.g. /messages/:id). */
  link: string | null;
  /** Small bag of ids the factory attached (postId, jobId, conversationId, ...) — opaque to the service layer. */
  metadata: Record<string, unknown>;
  createdAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    recipientId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    actorId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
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
    groupId: { type: Schema.Types.ObjectId, ref: 'NotificationGroup', required: true },
    title: { type: String, required: true, maxlength: 200 },
    body: { type: String, required: true, maxlength: 500 },
    link: { type: String, default: null },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

// "My notification history" — cursor pagination on (createdAt, _id).
notificationSchema.index({ recipientId: 1, createdAt: -1, _id: -1 });
// "All raw events that were folded into this group" — group detail / audit.
notificationSchema.index({ groupId: 1, createdAt: -1 });

export type NotificationDocument = HydratedDocument<INotification>;
export const NotificationModel = model<INotification>('Notification', notificationSchema);
