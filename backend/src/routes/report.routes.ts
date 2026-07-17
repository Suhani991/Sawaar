import { Router } from 'express';
import { asyncHandler } from '@utils/asyncHandler';
import { validateRequest } from '@middleware/validateRequest';
import { authGuard } from '@middleware/authGuard';
import { engagementRateLimiter } from '@middleware/rateLimiter';
import { createReportSchema } from '@validators/report.dto';
import * as reportController from '@controllers/report.controller';

const router = Router();

router.post(
  '/',
  authGuard,
  engagementRateLimiter,
  validateRequest(createReportSchema, 'body'),
  asyncHandler(reportController.createReport),
);

export default router;
