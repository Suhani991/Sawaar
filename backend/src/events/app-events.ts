import { EventEmitter } from 'node:events';
import { logger } from '@utils/logger';

/**
 * Platform-wide event bus. Every existing module (auth, feed, jobs,
 * collaboration, ...) emits a fire-and-forget domain event here instead of
 * importing the Notification module directly — the same decoupling role
 * `services/notifications/notification-hooks.ts` already played for
 * messaging alone, generalized so ten more modules can plug in without any
 * of them knowing the notification system exists. Swapping this for Redis
 * pub/sub later is a listener-registration change (see
 * `services/notifications/notification-listeners.ts`), not a rewrite.
 *
 * Payloads intentionally carry only ids/plain facts the emitting service
 * already has in scope — no display names. Enrichment (actor display name,
 * etc.) happens once, centrally, in the notification listeners, so the ten
 * emitting services never need a profile-repository dependency just to fire
 * a notification.
 */
export interface AppEventPayloadMap {
  'auth.welcome': { userId: string };
  'auth.password_changed': { userId: string };
  'auth.email_verified': { userId: string };

  'feed.like_received': { recipientId: string; actorId: string; targetType: 'post' | 'project'; targetId: string };
  'feed.comment_received': { recipientId: string; actorId: string; postId: string; commentId: string };
  'feed.reply_received': { recipientId: string; actorId: string; postId: string; commentId: string };
  'feed.mentioned': { recipientIds: string[]; actorId: string; contextType: 'post' | 'comment'; contextId: string };
  'feed.new_follower': { recipientId: string; actorId: string };
  'feed.bookmark_milestone': {
    recipientId: string;
    targetType: 'post' | 'project' | 'job';
    targetId: string;
    count: number;
  };

  'portfolio.ai_analysis_completed': { userId: string; projectId: string; mediaId: string };

  'jobs.job_posted': { recipientIds: string[]; recruiterId: string; jobId: string; jobTitle: string };
  'jobs.application_submitted': {
    recruiterId: string;
    applicantId: string;
    jobId: string;
    jobTitle: string;
    applicationId: string;
  };
  'jobs.application_status_updated': {
    designerId: string;
    jobId: string;
    jobTitle: string;
    applicationId: string;
    status: 'interview_scheduled' | 'offer_extended' | 'accepted' | 'rejected' | string;
  };

  'talentmatch.new_recommended_job': { designerId: string; jobId: string; jobTitle: string; score: number };

  'recruiter.high_match_candidate': {
    recruiterId: string;
    jobId: string;
    jobTitle: string;
    designerId: string;
    score: number;
  };
  'recruiter.candidate_accepted_offer': {
    recruiterId: string;
    jobId: string;
    jobTitle: string;
    applicationId: string;
  };

  'peers.invitation_sent': { inviteeId: string; inviterId: string; collaborationId: string; collaborationTitle: string };
  'peers.invitation_accepted': {
    inviterId: string;
    inviteeId: string;
    collaborationId: string;
    collaborationTitle: string;
  };
  'peers.task_assigned': {
    assigneeId: string;
    actorId: string;
    taskId: string;
    taskTitle: string;
    collaborationId: string;
  };
  'peers.task_completed': {
    recipientIds: string[];
    actorId: string;
    taskId: string;
    taskTitle: string;
    collaborationId: string;
  };
  'peers.collaboration_completed': { recipientIds: string[]; collaborationId: string; collaborationTitle: string };

  'messaging.new_message': {
    recipientIds: string[];
    senderId: string;
    conversationId: string;
    preview: string;
    isGroup: boolean;
  };
  'messaging.mention': { recipientIds: string[]; senderId: string; conversationId: string; messageId: string };
  'messaging.group_invite': { recipientIds: string[]; actorId: string; conversationId: string };

  'trendpulse.analysis_ready': { userId: string; scoreId: string };
  'trendpulse.score_improved': { userId: string; newScore: number; delta: number };

  'mentor.review_ready': { userId: string; task: string };
  'mentor.career_recommendations': { userId: string };

  'admin.platform_announcement': { recipientIds: string[]; title: string; body: string; link: string | null };
}

export type AppEventName = keyof AppEventPayloadMap;

class AppEventBus extends EventEmitter {}

export const appEvents = new AppEventBus();
appEvents.setMaxListeners(50);

/**
 * Emit a domain event. Always fire-and-forget from the caller's perspective —
 * a broken/slow notification listener must never affect the request that
 * triggered it, so this only logs on failure, never throws.
 */
export function emitAppEvent<K extends AppEventName>(name: K, payload: AppEventPayloadMap[K]): void {
  try {
    appEvents.emit(name, payload);
  } catch (err) {
    logger.error('Failed to emit app event', { name, error: (err as Error).message });
  }
}

/** Typed `on` for the notification listeners module — the only consumer of raw events. */
export function onAppEvent<K extends AppEventName>(
  name: K,
  handler: (payload: AppEventPayloadMap[K]) => void | Promise<void>,
): void {
  appEvents.on(name, (payload: AppEventPayloadMap[K]) => {
    void Promise.resolve(handler(payload)).catch((err: unknown) => {
      logger.error('Notification listener failed', { name, error: (err as Error).message });
    });
  });
}
