import type { Request, Response } from 'express';
import { profileService } from '@services/profile.service';
import { ApiResponse } from '@utils/ApiResponse';
import { ApiError } from '@utils/ApiError';
import type {
  CreateProfileDto,
  SearchProfilesQueryDto,
  UpdateProfileDto,
} from '@validators/profile.dto';

function requireUserId(req: Request): string {
  if (!req.user) {
    throw ApiError.unauthorized('Authentication required');
  }
  return req.user.id;
}

export async function createProfile(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const dto = req.validated?.body as CreateProfileDto;
  const profile = await profileService.createProfile(userId, dto);
  ApiResponse.created(res, profile, 'Profile created');
}

export async function getMyProfile(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const profile = await profileService.getMyProfile(userId);
  ApiResponse.ok(res, profile);
}

export async function getPublicProfileByUsername(req: Request, res: Response): Promise<void> {
  const { username } = req.validated?.params as { username: string };
  const profile = await profileService.getPublicProfile({ username });
  ApiResponse.ok(res, profile);
}

export async function getPublicProfileById(req: Request, res: Response): Promise<void> {
  const { userId } = req.validated?.params as { userId: string };
  const profile = await profileService.getPublicProfile({ userId });
  ApiResponse.ok(res, profile);
}

export async function updateProfile(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const dto = req.validated?.body as UpdateProfileDto;
  const profile = await profileService.updateProfile(userId, dto);
  ApiResponse.ok(res, profile, 'Profile updated');
}

export async function deleteProfile(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  await profileService.deleteProfile(userId);
  ApiResponse.noContent(res);
}

export async function uploadPhoto(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  if (!req.file) {
    throw ApiError.badRequest('No file was uploaded');
  }
  const result = await profileService.uploadPhoto(userId, req.file);
  ApiResponse.ok(res, result, 'Profile photo updated');
}

export async function uploadCover(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  if (!req.file) {
    throw ApiError.badRequest('No file was uploaded');
  }
  const result = await profileService.uploadCover(userId, req.file);
  ApiResponse.ok(res, result, 'Cover image updated');
}

export async function searchProfiles(req: Request, res: Response): Promise<void> {
  const query = req.validated?.query as SearchProfilesQueryDto;
  const result = await profileService.searchProfiles(query, query);
  ApiResponse.ok(res, result);
}
