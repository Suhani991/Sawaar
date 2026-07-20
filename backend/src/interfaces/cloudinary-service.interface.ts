export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
  width?: number;
  height?: number;
  duration?: number;
  bytes: number;
  format: string;
}

/** `raw` added in Sprint 10 for non-media assets (resumes) — Cloudinary's own term for "not image/video". */
export type CloudinaryResourceType = 'image' | 'video' | 'raw';

/**
 * Abstraction over the Cloudinary SDK — mirrors the IEmailService pattern
 * from Epic 1. Services depend on this interface, never on the `cloudinary`
 * package directly, so PortfolioMediaService/ProfileService are unit-testable
 * without real Cloudinary credentials.
 */
export interface ICloudinaryService {
  uploadImage(buffer: Buffer, folder: string): Promise<CloudinaryUploadResult>;
  uploadVideo(buffer: Buffer, folder: string): Promise<CloudinaryUploadResult>;
  /** Non-media files (resumes) — stored as Cloudinary `raw` resources. */
  uploadRaw(buffer: Buffer, folder: string): Promise<CloudinaryUploadResult>;
  deleteAsset(publicId: string, resourceType: CloudinaryResourceType): Promise<void>;
  getVideoThumbnailUrl(publicId: string): string;
}
