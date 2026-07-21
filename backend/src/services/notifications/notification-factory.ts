import type { NotificationCategory, NotificationPriority, NotificationType } from '@models/notification.model';

/**
 * Turns one resolved domain event into the pieces `NotificationService` needs:
 * a `groupKey` (which bucket this folds into — omit `count` from it, that's
 * the point of grouping), a `summary(count)` function (so the group's title
 * refreshes to "8 designers liked..." after the increment, not before), and
 * routing metadata (category/type/priority/link).
 *
 * One function per event, not a single mega-switch — each is a pure function
 * of its own resolved payload (already carrying display names, resolved by
 * `notification-listeners.ts`), independently testable, and a new event type
 * is additive (one more export) rather than a growing conditional.
 */
export interface NotificationSummary {
  title: string;
  body: string;
}

export interface NotificationIntent {
  category: NotificationCategory;
  type: NotificationType;
  priority: NotificationPriority;
  groupKey: string;
  link: string | null;
  metadata: Record<string, unknown>;
  summary: (count: number) => NotificationSummary;
}

function plural(count: number, noun: string): string {
  return count === 1 ? noun : `${noun}s`;
}

// ---- Auth ----
export function welcomeIntent(): NotificationIntent {
  return {
    category: 'auth',
    type: 'welcome',
    priority: 'normal',
    groupKey: 'auth:welcome',
    link: '/profile/me',
    metadata: {},
    summary: () => ({
      title: 'Welcome to SAWAAR',
      body: 'Your atelier awaits — build your portfolio and start connecting with designers and recruiters.',
    }),
  };
}

export function passwordChangedIntent(): NotificationIntent {
  return {
    category: 'auth',
    type: 'password_changed',
    priority: 'high',
    groupKey: `auth:password_changed:${Date.now()}`,
    link: null,
    metadata: {},
    summary: () => ({
      title: 'Password changed',
      body: 'Your password was just changed. If this wasn’t you, secure your account immediately.',
    }),
  };
}

export function emailVerifiedIntent(): NotificationIntent {
  return {
    category: 'auth',
    type: 'email_verified',
    priority: 'low',
    groupKey: 'auth:email_verified',
    link: '/profile/me',
    metadata: {},
    summary: () => ({ title: 'Email verified', body: 'Your email address has been verified.' }),
  };
}

// ---- Community Feed ----
export function likeReceivedIntent(actorName: string, targetType: 'post' | 'project', targetId: string): NotificationIntent {
  const link = targetType === 'project' ? `/portfolio/${targetId}` : '/feed';
  return {
    category: 'feed',
    type: 'like_received',
    priority: 'low',
    groupKey: `feed:like:${targetType}:${targetId}`,
    link,
    metadata: { targetType, targetId },
    summary: (count) =>
      count <= 1
        ? { title: 'New like', body: `${actorName} liked your ${targetType === 'project' ? 'portfolio project' : 'post'}.` }
        : {
            title: 'New likes',
            body: `${actorName} and ${count - 1} other ${plural(count - 1, 'designer')} liked your ${
              targetType === 'project' ? 'portfolio project' : 'post'
            }.`,
          },
  };
}

export function commentReceivedIntent(actorName: string, postId: string, commentId: string): NotificationIntent {
  return {
    category: 'feed',
    type: 'comment_received',
    priority: 'normal',
    groupKey: `feed:comment:${postId}`,
    link: '/feed',
    metadata: { postId, commentId },
    summary: (count) =>
      count <= 1
        ? { title: 'New comment', body: `${actorName} commented on your post.` }
        : {
            title: 'New comments',
            body: `${actorName} and ${count - 1} other ${plural(count - 1, 'designer')} commented on your post.`,
          },
  };
}

export function replyReceivedIntent(actorName: string, postId: string, commentId: string): NotificationIntent {
  return {
    category: 'feed',
    type: 'reply_received',
    priority: 'normal',
    groupKey: `feed:reply:${commentId}`,
    link: '/feed',
    metadata: { postId, commentId },
    summary: (count) =>
      count <= 1
        ? { title: 'New reply', body: `${actorName} replied to your comment.` }
        : {
            title: 'New replies',
            body: `${actorName} and ${count - 1} other ${plural(count - 1, 'designer')} replied to your comment.`,
          },
  };
}

export function mentionedIntent(
  actorName: string,
  contextType: 'post' | 'comment',
  contextId: string,
): NotificationIntent {
  return {
    category: 'feed',
    type: 'mentioned_in_post',
    priority: 'normal',
    groupKey: `feed:mention:${contextType}:${contextId}`,
    link: '/feed',
    metadata: { contextType, contextId },
    summary: () => ({
      title: 'You were mentioned',
      body: `${actorName} mentioned you in a ${contextType === 'comment' ? 'comment' : 'post'}.`,
    }),
  };
}

export function newFollowerIntent(actorName: string): NotificationIntent {
  return {
    category: 'feed',
    type: 'new_follower',
    priority: 'normal',
    groupKey: 'feed:new_follower',
    link: '/profile/me',
    metadata: {},
    summary: (count) =>
      count <= 1
        ? { title: 'New follower', body: `${actorName} started following you.` }
        : {
            title: 'New followers',
            body: `${actorName} and ${count - 1} other ${plural(count - 1, 'designer')} started following you.`,
          },
  };
}

export function bookmarkMilestoneIntent(targetType: string, targetId: string, count: number): NotificationIntent {
  return {
    category: 'feed',
    type: 'bookmark_milestone',
    priority: 'low',
    groupKey: `feed:bookmark_milestone:${targetType}:${targetId}:${count}`,
    link: targetType === 'project' ? `/portfolio/${targetId}` : '/feed',
    metadata: { targetType, targetId, count },
    summary: () => ({
      title: 'Bookmark milestone',
      body: `Your ${targetType} was just bookmarked by ${count} designers.`,
    }),
  };
}

// ---- Portfolio ----
export function aiAnalysisCompletedIntent(projectId: string, mediaId: string): NotificationIntent {
  return {
    category: 'portfolio',
    type: 'ai_analysis_completed',
    priority: 'normal',
    groupKey: `portfolio:ai_analysis:${mediaId}`,
    link: `/portfolio/${projectId}`,
    metadata: { projectId, mediaId },
    summary: () => ({
      title: 'AI analysis ready',
      body: 'StyleSense finished analyzing your latest upload — view the results.',
    }),
  };
}

// ---- Jobs ----
export function jobPostedIntent(jobId: string, jobTitle: string): NotificationIntent {
  return {
    category: 'jobs',
    type: 'job_posted',
    priority: 'normal',
    groupKey: `jobs:job_posted:${jobId}`,
    link: `/jobs/browse/${jobId}`,
    metadata: { jobId },
    summary: () => ({ title: 'New job posted', body: `A recruiter you follow just posted "${jobTitle}".` }),
  };
}

export function applicationSubmittedIntent(
  applicantName: string,
  jobId: string,
  jobTitle: string,
  applicationId: string,
): NotificationIntent {
  return {
    category: 'jobs',
    type: 'application_submitted',
    priority: 'normal',
    groupKey: `jobs:application_submitted:${jobId}`,
    link: `/jobs/${jobId}/applicants`,
    metadata: { jobId, applicationId },
    summary: (count) =>
      count <= 1
        ? { title: 'New applicant', body: `${applicantName} applied to "${jobTitle}".` }
        : {
            title: 'New applicants',
            body: `${applicantName} and ${count - 1} other ${plural(count - 1, 'designer')} applied to "${jobTitle}".`,
          },
  };
}

const STATUS_COPY: Record<string, { type: NotificationType; title: string; body: (jobTitle: string) => string }> = {
  interview_scheduled: {
    type: 'interview_scheduled',
    title: 'Interview scheduled',
    body: (jobTitle) => `You've been invited to interview for "${jobTitle}".`,
  },
  offer_extended: {
    type: 'offer_extended',
    title: 'Offer extended',
    body: (jobTitle) => `You've received an offer for "${jobTitle}".`,
  },
  rejected: {
    type: 'application_rejected',
    title: 'Application update',
    body: (jobTitle) => `Your application for "${jobTitle}" was not selected this time.`,
  },
};

export function applicationStatusUpdatedIntent(
  jobId: string,
  jobTitle: string,
  applicationId: string,
  status: string,
): NotificationIntent {
  const copy = STATUS_COPY[status] ?? {
    type: 'application_status_updated' as NotificationType,
    title: 'Application update',
    body: (title: string) => `Your application for "${title}" was updated.`,
  };
  return {
    category: 'jobs',
    type: copy.type,
    priority: status === 'rejected' ? 'normal' : 'high',
    groupKey: `jobs:application_status:${applicationId}:${status}`,
    link: '/applications/mine',
    metadata: { jobId, applicationId, status },
    summary: () => ({ title: copy.title, body: copy.body(jobTitle) }),
  };
}

// ---- TalentMatch AI ----
export function newRecommendedJobIntent(jobId: string, jobTitle: string, score: number): NotificationIntent {
  return {
    category: 'talentmatch',
    type: 'new_recommended_job',
    priority: 'normal',
    groupKey: `talentmatch:recommended:${jobId}`,
    link: `/jobs/browse/${jobId}`,
    metadata: { jobId, score },
    summary: () => ({ title: 'New recommended job', body: `TalentMatch AI thinks "${jobTitle}" is a great fit for you.` }),
  };
}

// ---- Recruiter Dashboard ----
export function highMatchCandidateIntent(
  jobId: string,
  jobTitle: string,
  designerId: string,
  score: number,
): NotificationIntent {
  return {
    category: 'recruiter',
    type: 'high_match_candidate',
    priority: 'high',
    groupKey: `recruiter:high_match:${jobId}:${designerId}`,
    link: `/jobs/${jobId}/candidates`,
    metadata: { jobId, designerId, score },
    summary: () => ({
      title: 'High-match candidate',
      body: `A ${score}% match candidate is available for "${jobTitle}".`,
    }),
  };
}

export function candidateAcceptedOfferIntent(jobId: string, jobTitle: string, applicationId: string): NotificationIntent {
  return {
    category: 'recruiter',
    type: 'candidate_accepted_offer',
    priority: 'high',
    groupKey: `recruiter:accepted:${applicationId}`,
    link: `/jobs/${jobId}/applicants`,
    metadata: { jobId, applicationId },
    summary: () => ({ title: 'Offer accepted', body: `A candidate accepted your offer for "${jobTitle}".` }),
  };
}

// ---- Peers / Collaboration ----
export function collaborationInvitationIntent(
  inviterName: string,
  collaborationId: string,
  collaborationTitle: string,
): NotificationIntent {
  return {
    category: 'peers',
    type: 'collaboration_invitation',
    priority: 'normal',
    groupKey: `peers:invitation:${collaborationId}:${inviterName}`,
    link: '/collaborations/my-invitations',
    metadata: { collaborationId },
    summary: () => ({
      title: 'Collaboration invitation',
      body: `${inviterName} invited you to join "${collaborationTitle}".`,
    }),
  };
}

export function invitationAcceptedIntent(
  inviteeName: string,
  collaborationId: string,
  collaborationTitle: string,
): NotificationIntent {
  return {
    category: 'peers',
    type: 'invitation_accepted',
    priority: 'normal',
    groupKey: `peers:invitation_accepted:${collaborationId}`,
    link: `/collaborations/${collaborationId}`,
    metadata: { collaborationId },
    summary: (count) =>
      count <= 1
        ? { title: 'Invitation accepted', body: `${inviteeName} accepted your invitation to "${collaborationTitle}".` }
        : {
            title: 'Invitations accepted',
            body: `${inviteeName} and ${count - 1} other ${plural(count - 1, 'designer')} accepted your invitation to "${collaborationTitle}".`,
          },
  };
}

export function taskAssignedIntent(taskId: string, taskTitle: string, collaborationId: string): NotificationIntent {
  return {
    category: 'peers',
    type: 'task_assigned',
    priority: 'normal',
    groupKey: `peers:task_assigned:${taskId}`,
    link: `/collaborations/${collaborationId}`,
    metadata: { taskId, collaborationId },
    summary: () => ({ title: 'Task assigned', body: `You were assigned the task "${taskTitle}".` }),
  };
}

export function taskCompletedIntent(
  actorName: string,
  taskId: string,
  taskTitle: string,
  collaborationId: string,
): NotificationIntent {
  return {
    category: 'peers',
    type: 'task_completed',
    priority: 'normal',
    groupKey: `peers:task_completed:${taskId}`,
    link: `/collaborations/${collaborationId}`,
    metadata: { taskId, collaborationId },
    summary: () => ({ title: 'Task completed', body: `${actorName} marked "${taskTitle}" as completed.` }),
  };
}

export function collaborationCompletedIntent(collaborationId: string, collaborationTitle: string): NotificationIntent {
  return {
    category: 'peers',
    type: 'collaboration_completed',
    priority: 'normal',
    groupKey: `peers:collaboration_completed:${collaborationId}`,
    link: `/collaborations/${collaborationId}`,
    metadata: { collaborationId },
    summary: () => ({ title: 'Collaboration completed', body: `"${collaborationTitle}" has been marked completed.` }),
  };
}

// ---- Messaging ----
export function newMessageIntent(
  senderName: string,
  conversationId: string,
  preview: string,
  isGroup: boolean,
): NotificationIntent {
  return {
    category: 'messaging',
    type: 'new_message',
    priority: 'normal',
    groupKey: `messaging:conversation:${conversationId}`,
    link: `/messages/${conversationId}`,
    metadata: { conversationId },
    summary: () => ({
      title: isGroup ? `New message from ${senderName}` : senderName,
      body: preview,
    }),
  };
}

export function messageMentionIntent(senderName: string, conversationId: string, messageId: string): NotificationIntent {
  return {
    category: 'messaging',
    type: 'message_mention',
    priority: 'high',
    groupKey: `messaging:mention:${messageId}`,
    link: `/messages/${conversationId}`,
    metadata: { conversationId, messageId },
    summary: () => ({ title: 'You were mentioned', body: `${senderName} mentioned you in a message.` }),
  };
}

export function groupInviteIntent(actorName: string, conversationId: string, groupTitle: string): NotificationIntent {
  return {
    category: 'messaging',
    type: 'group_invitation',
    priority: 'normal',
    groupKey: `messaging:group_invite:${conversationId}:${Date.now()}`,
    link: `/messages/${conversationId}`,
    metadata: { conversationId },
    summary: () => ({ title: 'Added to a group', body: `${actorName} added you to "${groupTitle}".` }),
  };
}

// ---- TrendPulse AI ----
export function trendAnalysisReadyIntent(scoreId: string): NotificationIntent {
  return {
    category: 'trendpulse',
    type: 'trend_analysis_ready',
    priority: 'normal',
    groupKey: `trendpulse:ready:${scoreId}`,
    link: '/trends',
    metadata: { scoreId },
    summary: () => ({ title: 'Trend analysis ready', body: 'Your TrendPulse portfolio analysis is ready to view.' }),
  };
}

export function trendScoreImprovedIntent(newScore: number, delta: number): NotificationIntent {
  return {
    category: 'trendpulse',
    type: 'trend_score_improved',
    priority: 'normal',
    groupKey: `trendpulse:improved:${Date.now()}`,
    link: '/trends',
    metadata: { newScore, delta },
    summary: () => ({
      title: 'Trend score improved',
      body: `Your trend score rose by ${delta} points to ${newScore}.`,
    }),
  };
}

// ---- Style Mentor AI ----
export function mentorReviewReadyIntent(task: string): NotificationIntent {
  return {
    category: 'mentor',
    type: 'portfolio_review_ready',
    priority: 'normal',
    groupKey: `mentor:review:${task}:${Date.now()}`,
    link: '/mentor',
    metadata: { task },
    summary: () => ({ title: 'Portfolio review ready', body: 'Style Mentor finished reviewing your portfolio.' }),
  };
}

export function careerRecommendationsIntent(): NotificationIntent {
  return {
    category: 'mentor',
    type: 'new_career_recommendations',
    priority: 'normal',
    groupKey: `mentor:career:${Date.now()}`,
    link: '/mentor',
    metadata: {},
    summary: () => ({
      title: 'New career recommendations',
      body: 'Style Mentor has new career recommendations for you.',
    }),
  };
}

// ---- Admin ----
export function platformAnnouncementIntent(title: string, body: string, link: string | null): NotificationIntent {
  return {
    category: 'admin',
    type: 'platform_announcement',
    priority: 'urgent',
    groupKey: `admin:announcement:${title}:${Date.now()}`,
    link,
    metadata: {},
    summary: () => ({ title, body }),
  };
}
