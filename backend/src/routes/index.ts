import { Router } from 'express';
import healthRoutes from '@routes/health.routes';
import authRoutes from '@routes/auth.routes';
import profileRoutes from '@routes/profile.routes';
import portfolioRoutes, { mediaByIdRouter } from '@routes/portfolio.routes';
import jobRoutes from '@routes/job.routes';
import { recommendationByIdRouter } from '@routes/job-recommendation.routes';
import trendRoutes from '@routes/trend.routes';
import mentorRoutes from '@routes/mentor.routes';
import postRoutes from '@routes/post.routes';
import commentRoutes from '@routes/comment.routes';
import followRoutes from '@routes/follow.routes';
import bookmarkRoutes from '@routes/bookmark.routes';
import reportRoutes from '@routes/report.routes';
import { applicationByIdRouter } from '@routes/job-application.routes';
import recruiterRoutes from '@routes/recruiter.routes';
import collaborationRoutes from '@routes/collaboration.routes';
import { invitationByIdRouter } from '@routes/collaboration-invitation.routes';
import { taskByIdRouter, taskCommentByIdRouter, taskAttachmentByIdRouter } from '@routes/task.routes';
import conversationRoutes from '@routes/conversation.routes';
import { messageByIdRouter } from '@routes/message.routes';
import notificationRoutes from '@routes/notification.routes';
import searchRoutes from '@routes/search.routes';
import analyticsRoutes from '@routes/analytics.routes';
import adminRoutes from '@routes/admin.routes';

/**
 * Aggregates every module's route file under the API prefix mounted in app.ts.
 * Future modules (feed, messaging, ...) each add one line here as they're
 * built — this file is never a place for route logic itself.
 */
const router = Router();

router.use(healthRoutes);
router.use('/auth', authRoutes);
router.use('/profiles', profileRoutes);
router.use('/portfolio-projects', portfolioRoutes);
router.use('/portfolio-media', mediaByIdRouter);
router.use('/jobs', jobRoutes);
router.use('/job-recommendations', recommendationByIdRouter);
router.use('/trends', trendRoutes);
router.use('/mentor', mentorRoutes);
router.use('/posts', postRoutes);
router.use('/comments', commentRoutes);
router.use('/follows', followRoutes);
router.use('/bookmarks', bookmarkRoutes);
router.use('/reports', reportRoutes);
router.use('/applications', applicationByIdRouter);
router.use('/recruiter', recruiterRoutes);
router.use('/collaborations', collaborationRoutes);
router.use('/invitations', invitationByIdRouter);
router.use('/tasks', taskByIdRouter);
router.use('/task-comments', taskCommentByIdRouter);
router.use('/task-attachments', taskAttachmentByIdRouter);
router.use('/conversations', conversationRoutes);
router.use('/messages', messageByIdRouter);
router.use('/notifications', notificationRoutes);
router.use('/search', searchRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/admin', adminRoutes);

export default router;
