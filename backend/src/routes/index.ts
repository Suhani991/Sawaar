import { Router } from 'express';
import healthRoutes from '@routes/health.routes';
import authRoutes from '@routes/auth.routes';
import profileRoutes from '@routes/profile.routes';
import portfolioRoutes, { mediaByIdRouter } from '@routes/portfolio.routes';

/**
 * Aggregates every module's route file under the API prefix mounted in app.ts.
 * Future modules (jobs, feed, messaging, ...) each add one line here as
 * they're built — this file is never a place for route logic itself.
 */
const router = Router();

router.use(healthRoutes);
router.use('/auth', authRoutes);
router.use('/profiles', profileRoutes);
router.use('/portfolio-projects', portfolioRoutes);
router.use('/portfolio-media', mediaByIdRouter);

export default router;
