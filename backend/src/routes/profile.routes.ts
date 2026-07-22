import { Router } from 'express';
import { asyncHandler } from '@utils/asyncHandler';
import { validateRequest } from '@middleware/validateRequest';
import { authGuard } from '@middleware/authGuard';
import { optionalAuth } from '@middleware/optionalAuth';
import { permissionGuard } from '@middleware/permissionGuard';
import { uploadSingleImage } from '@middleware/upload';
import { uploadRateLimiter } from '@middleware/rateLimiter';
import {
  createProfileSchema,
  searchProfilesQuerySchema,
  updateProfileSchema,
  userIdParamSchema,
  usernameParamSchema,
} from '@validators/profile.dto';
import * as profileController from '@controllers/profile.controller';

const router = Router();

// --- /me routes must be registered before the generic /:userId catch-all ---

router.post(
  '/me',
  authGuard,
  validateRequest(createProfileSchema, 'body'),
  asyncHandler(profileController.createProfile),
);

router.get('/me', authGuard, asyncHandler(profileController.getMyProfile));

router.patch(
  '/me',
  authGuard,
  permissionGuard('profile:edit:own'),
  validateRequest(updateProfileSchema, 'body'),
  asyncHandler(profileController.updateProfile),
);

router.delete('/me', authGuard, asyncHandler(profileController.deleteProfile));

router.post(
  '/me/photo',
  authGuard,
  uploadRateLimiter,
  uploadSingleImage,
  asyncHandler(profileController.uploadPhoto),
);

router.post(
  '/me/cover',
  authGuard,
  uploadRateLimiter,
  uploadSingleImage,
  asyncHandler(profileController.uploadCover),
);

// --- Search must also come before /:userId ---

router.get(
  '/search',
  validateRequest(searchProfilesQuerySchema, 'query'),
  asyncHandler(profileController.searchProfiles),
);

router.get(
  '/username/:username',
  optionalAuth,
  validateRequest(usernameParamSchema, 'params'),
  asyncHandler(profileController.getPublicProfileByUsername),
);

router.get(
  '/:userId',
  optionalAuth,
  validateRequest(userIdParamSchema, 'params'),
  asyncHandler(profileController.getPublicProfileById),
);

export default router;
