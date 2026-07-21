import { onAppEvent } from '@events/app-events';
import { notificationService } from '@services/notification.service';
import { profileRepository } from '@repositories/profile.repository';
import { conversationRepository } from '@repositories/conversation.repository';
import * as factory from '@services/notifications/notification-factory';

/**
 * The one place every domain event becomes a notification. Registered once at
 * server startup (`initNotificationListeners()`, called from server.ts next
 * to `initSocket`). Each handler: resolves the human-readable bits the
 * emitting service didn't have to look up itself (actor display name), builds
 * a `NotificationIntent` via the factory, and calls `notificationService.notify()`
 * once per recipient. A broken handler here never affects the emitting
 * request — `onAppEvent` already wraps every handler in a catch.
 */
async function displayName(userId: string): Promise<string> {
  const profile = await profileRepository.findByUserId(userId);
  return profile?.displayName ?? 'Someone';
}

export function initNotificationListeners(): void {
  onAppEvent('auth.welcome', async ({ userId }) => {
    await notificationService.notify(userId, null, factory.welcomeIntent());
  });
  onAppEvent('auth.password_changed', async ({ userId }) => {
    await notificationService.notify(userId, null, factory.passwordChangedIntent());
  });
  onAppEvent('auth.email_verified', async ({ userId }) => {
    await notificationService.notify(userId, null, factory.emailVerifiedIntent());
  });

  onAppEvent('feed.like_received', async ({ recipientId, actorId, targetType, targetId }) => {
    const name = await displayName(actorId);
    await notificationService.notify(recipientId, actorId, factory.likeReceivedIntent(name, targetType, targetId));
  });
  onAppEvent('feed.comment_received', async ({ recipientId, actorId, postId, commentId }) => {
    const name = await displayName(actorId);
    await notificationService.notify(recipientId, actorId, factory.commentReceivedIntent(name, postId, commentId));
  });
  onAppEvent('feed.reply_received', async ({ recipientId, actorId, postId, commentId }) => {
    const name = await displayName(actorId);
    await notificationService.notify(recipientId, actorId, factory.replyReceivedIntent(name, postId, commentId));
  });
  onAppEvent('feed.mentioned', async ({ recipientIds, actorId, contextType, contextId }) => {
    const name = await displayName(actorId);
    const intent = factory.mentionedIntent(name, contextType, contextId);
    await Promise.all(recipientIds.map((recipientId) => notificationService.notify(recipientId, actorId, intent)));
  });
  onAppEvent('feed.new_follower', async ({ recipientId, actorId }) => {
    const name = await displayName(actorId);
    await notificationService.notify(recipientId, actorId, factory.newFollowerIntent(name));
  });
  onAppEvent('feed.bookmark_milestone', async ({ recipientId, targetType, targetId, count }) => {
    await notificationService.notify(recipientId, null, factory.bookmarkMilestoneIntent(targetType, targetId, count));
  });

  onAppEvent('portfolio.ai_analysis_completed', async ({ userId, projectId, mediaId }) => {
    await notificationService.notify(userId, null, factory.aiAnalysisCompletedIntent(projectId, mediaId));
  });

  onAppEvent('jobs.job_posted', async ({ recipientIds, jobId, jobTitle }) => {
    const intent = factory.jobPostedIntent(jobId, jobTitle);
    await Promise.all(recipientIds.map((recipientId) => notificationService.notify(recipientId, null, intent)));
  });
  onAppEvent('jobs.application_submitted', async ({ recruiterId, applicantId, jobId, jobTitle, applicationId }) => {
    const name = await displayName(applicantId);
    await notificationService.notify(
      recruiterId,
      applicantId,
      factory.applicationSubmittedIntent(name, jobId, jobTitle, applicationId),
    );
  });
  onAppEvent('jobs.application_status_updated', async ({ designerId, jobId, jobTitle, applicationId, status }) => {
    await notificationService.notify(
      designerId,
      null,
      factory.applicationStatusUpdatedIntent(jobId, jobTitle, applicationId, status),
    );
  });

  onAppEvent('talentmatch.new_recommended_job', async ({ designerId, jobId, jobTitle, score }) => {
    await notificationService.notify(designerId, null, factory.newRecommendedJobIntent(jobId, jobTitle, score));
  });

  onAppEvent('recruiter.high_match_candidate', async ({ recruiterId, jobId, jobTitle, designerId, score }) => {
    await notificationService.notify(
      recruiterId,
      null,
      factory.highMatchCandidateIntent(jobId, jobTitle, designerId, score),
    );
  });
  onAppEvent('recruiter.candidate_accepted_offer', async ({ recruiterId, jobId, jobTitle, applicationId }) => {
    await notificationService.notify(
      recruiterId,
      null,
      factory.candidateAcceptedOfferIntent(jobId, jobTitle, applicationId),
    );
  });

  onAppEvent('peers.invitation_sent', async ({ inviteeId, inviterId, collaborationId, collaborationTitle }) => {
    const name = await displayName(inviterId);
    await notificationService.notify(
      inviteeId,
      inviterId,
      factory.collaborationInvitationIntent(name, collaborationId, collaborationTitle),
    );
  });
  onAppEvent('peers.invitation_accepted', async ({ inviterId, inviteeId, collaborationId, collaborationTitle }) => {
    const name = await displayName(inviteeId);
    await notificationService.notify(
      inviterId,
      inviteeId,
      factory.invitationAcceptedIntent(name, collaborationId, collaborationTitle),
    );
  });
  onAppEvent('peers.task_assigned', async ({ assigneeId, actorId, taskId, taskTitle, collaborationId }) => {
    await notificationService.notify(assigneeId, actorId, factory.taskAssignedIntent(taskId, taskTitle, collaborationId));
  });
  onAppEvent('peers.task_completed', async ({ recipientIds, actorId, taskId, taskTitle, collaborationId }) => {
    const name = await displayName(actorId);
    const intent = factory.taskCompletedIntent(name, taskId, taskTitle, collaborationId);
    await Promise.all(recipientIds.map((recipientId) => notificationService.notify(recipientId, actorId, intent)));
  });
  onAppEvent('peers.collaboration_completed', async ({ recipientIds, collaborationId, collaborationTitle }) => {
    const intent = factory.collaborationCompletedIntent(collaborationId, collaborationTitle);
    await Promise.all(recipientIds.map((recipientId) => notificationService.notify(recipientId, null, intent)));
  });

  onAppEvent('messaging.new_message', async ({ recipientIds, senderId, conversationId, preview, isGroup }) => {
    const name = await displayName(senderId);
    const intent = factory.newMessageIntent(name, conversationId, preview, isGroup);
    await Promise.all(recipientIds.map((recipientId) => notificationService.notify(recipientId, senderId, intent)));
  });
  onAppEvent('messaging.mention', async ({ recipientIds, senderId, conversationId, messageId }) => {
    const name = await displayName(senderId);
    const intent = factory.messageMentionIntent(name, conversationId, messageId);
    await Promise.all(recipientIds.map((recipientId) => notificationService.notify(recipientId, senderId, intent)));
  });
  onAppEvent('messaging.group_invite', async ({ recipientIds, actorId, conversationId }) => {
    const [name, conversation] = await Promise.all([
      displayName(actorId),
      conversationRepository.findById(conversationId),
    ]);
    const intent = factory.groupInviteIntent(name, conversationId, conversation?.title ?? 'a group');
    await Promise.all(recipientIds.map((recipientId) => notificationService.notify(recipientId, actorId, intent)));
  });

  onAppEvent('trendpulse.analysis_ready', async ({ userId, scoreId }) => {
    await notificationService.notify(userId, null, factory.trendAnalysisReadyIntent(scoreId));
  });
  onAppEvent('trendpulse.score_improved', async ({ userId, newScore, delta }) => {
    await notificationService.notify(userId, null, factory.trendScoreImprovedIntent(newScore, delta));
  });

  onAppEvent('mentor.review_ready', async ({ userId, task }) => {
    await notificationService.notify(userId, null, factory.mentorReviewReadyIntent(task));
  });
  onAppEvent('mentor.career_recommendations', async ({ userId }) => {
    await notificationService.notify(userId, null, factory.careerRecommendationsIntent());
  });

  onAppEvent('admin.platform_announcement', async ({ recipientIds, title, body, link }) => {
    const intent = factory.platformAnnouncementIntent(title, body, link);
    await Promise.all(recipientIds.map((recipientId) => notificationService.notify(recipientId, null, intent)));
  });
}
