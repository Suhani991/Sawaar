import { Readable } from 'node:stream';
import { cloudinary } from '@config/cloudinary';
import type {
  CloudinaryResourceType,
  CloudinaryUploadResult,
  ICloudinaryService,
} from '@interfaces/cloudinary-service.interface';

function streamUpload(
  buffer: Buffer,
  folder: string,
  resourceType: CloudinaryResourceType,
): Promise<CloudinaryUploadResult> {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder, resource_type: resourceType },
      (error, result) => {
        if (error || !result) {
          reject(
            error instanceof Error ? error : new Error('Cloudinary upload returned no result'),
          );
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

  async deleteAsset(publicId: string, resourceType: CloudinaryResourceType): Promise<void> {
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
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
