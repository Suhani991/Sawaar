import { Readable } from 'node:stream';
import { cloudinary, isCloudinaryConfigured, missingCloudinaryVars } from '@config/cloudinary';
import { ApiError } from '@utils/ApiError';
import { logger } from '@utils/logger';
import type {
  CloudinaryResourceType,
  CloudinaryUploadResult,
  ICloudinaryService,
} from '@interfaces/cloudinary-service.interface';

/**
 * Fails fast with an actionable message when the credentials are absent.
 *
 * Without this the SDK throws its own `"Must supply api_key"`, which reaches
 * the client as an opaque 500 (or, in production, a bare "Internal server
 * error") — telling neither the user nor the operator what to actually do.
 * 503 rather than 500: the request is well-formed and the code is fine, it's
 * a dependency that isn't wired up yet, and it becomes valid the moment the
 * env vars are set.
 */
function assertConfigured(): void {
  if (isCloudinaryConfigured()) return;

  logger.error('Cloudinary is not configured — media upload rejected', {
    missing: missingCloudinaryVars(),
  });
  throw ApiError.serviceUnavailable(
    'Image uploads are not available right now — the media service is not configured. Please contact support.',
  );
}

/**
 * Cloudinary's SDK reports every failure as a generic Error whose `message`
 * is safe-ish but implementation-flavoured ("Must supply api_key", "Invalid
 * cloud_name", …). Those are useful in the log and useless to a user, so the
 * two audiences are split: full detail to the logger, a plain-language
 * sentence to the client.
 */
function toUploadError(error: unknown, context: Record<string, unknown>): ApiError {
  const message = error instanceof Error ? error.message : String(error);
  logger.error('Cloudinary operation failed', { ...context, error: message });

  // An auth/config rejection is an operator problem, not a user one — same
  // 503 treatment as a missing credential, since retrying the same upload
  // won't help until someone fixes the configuration.
  if (/api_key|api_secret|cloud_name|Invalid Signature|401|Unknown API key/i.test(message)) {
    return ApiError.serviceUnavailable(
      'Image uploads are not available right now — the media service is misconfigured. Please contact support.',
    );
  }

  if (/timeout|ETIMEDOUT|ECONNRESET|ENOTFOUND|socket hang up/i.test(message)) {
    return ApiError.serviceUnavailable(
      'The image service did not respond in time. Please try uploading again in a moment.',
    );
  }

  // File-shaped rejections (corrupt image, unsupported by Cloudinary itself)
  // are genuinely the caller's problem, so 400 with the reason surfaced.
  if (/File size too large|Invalid image file|unsupported|corrupt/i.test(message)) {
    return ApiError.badRequest(`That file could not be processed: ${message}`);
  }

  return ApiError.internal('The image could not be uploaded. Please try again.');
}

function streamUpload(
  buffer: Buffer,
  folder: string,
  resourceType: CloudinaryResourceType,
): Promise<CloudinaryUploadResult> {
  assertConfigured();

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder, resource_type: resourceType },
      (error, result) => {
        if (error || !result) {
          reject(toUploadError(error ?? new Error('Cloudinary upload returned no result'), { folder, resourceType }));
          return;
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          width: result.width,
          height: result.height,
          duration: result.duration,
          bytes: result.bytes,
          format: result.format,
        });
      },
    );

    uploadStream.on('error', (error: unknown) => {
      reject(toUploadError(error, { folder, resourceType }));
    });

    Readable.from(buffer).pipe(uploadStream);
  });
}

/**
 * Uploads go server→Cloudinary via the SDK (which holds the API secret) —
 * the client only ever talks to our API over multipart/form-data, never
 * directly to Cloudinary. This is a stricter variant of the "signed upload"
 * requirement in docs/BACKEND_SPEC.md § 6: the secret never leaves the
 * server at all, and every file is validated (utils/media-validation.ts)
 * before Cloudinary ever sees it.
 */
export class CloudinaryService implements ICloudinaryService {
  async uploadImage(buffer: Buffer, folder: string): Promise<CloudinaryUploadResult> {
    return streamUpload(buffer, folder, 'image');
  }

  async uploadVideo(buffer: Buffer, folder: string): Promise<CloudinaryUploadResult> {
    return streamUpload(buffer, folder, 'video');
  }

  async uploadRaw(buffer: Buffer, folder: string): Promise<CloudinaryUploadResult> {
    return streamUpload(buffer, folder, 'raw');
  }

  /**
   * Deliberately swallows its errors. Every caller invokes this *after* a
   * replacement asset has already uploaded successfully (see
   * ProfileService.uploadPhoto) — letting a failed cleanup of the superseded
   * file reject would surface the new upload as a failure to the user even
   * though it worked and was already persisted. A leaked orphan asset is a
   * housekeeping concern; a false "upload failed" is a user-facing bug.
   */
  async deleteAsset(publicId: string, resourceType: CloudinaryResourceType): Promise<void> {
    if (!isCloudinaryConfigured()) return;

    try {
      await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
    } catch (error) {
      logger.error('Cloudinary asset cleanup failed — orphaned asset left in place', {
        publicId,
        resourceType,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  getVideoThumbnailUrl(publicId: string): string {
    return cloudinary.url(publicId, {
      resource_type: 'video',
      format: 'jpg',
      transformation: [{ width: 640, crop: 'limit' }],
    });
  }
}

export const cloudinaryService = new CloudinaryService();
