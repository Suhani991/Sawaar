import { Router } from 'express';
import healthRoutes from '@routes/health.routes';
import authRoutes from '@routes/auth.routes';

/**
 * Aggregates every module's route file under the API prefix mounted in app.ts.
 * Future modules (profiles, portfolios, jobs, ...) each add one line here
 * as they're built — this file is never a place for route logic itself.
 */
const router = Router();

router.use(healthRoutes);
router.use('/auth', authRoutes);

export default router;
