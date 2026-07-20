import type { MediaType } from '@models/portfolio-media.model';
import type { AttachmentType } from '@models/task-attachment.model';
import { ApiError } from '@utils/ApiError';

export interface UploadedFileLike {
  mimetype: string;
  size: number;
}

export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const ALLOWED_VIDEO_MIME_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'] as const;
/** Job application resumes — a distinct, narrower allowlist from portfolio media (Sprint 10). */
export const ALLOWED_RESUME_MIME_TYPES = ['application/pdf'] as const;
/** Task attachments (Sprint 11) — broader than portfolio media/resumes: reference images, videos, and documents. */
export const ALLOWED_DOCUMENT_MIME_TYPES = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'] as const;

export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
export const MAX_VIDEO_SIZE_BYTES = 100 * 1024 * 1024; // 100MB
export const MAX_RESUME_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
export const MAX_ATTACHMENT_SIZE_BYTES = 25 * 1024 * 1024; // 25MB
export const MAX_MEDIA_FILES_PER_UPLOAD = 10;
export const MAX_ATTACHMENTS_PER_UPLOAD = 5;

/**
 * Single source of truth for "what kind of file is this" — reused by the
 * multer fileFilter (rejects before the request body is even fully read) and
 * by the service layer (decides upload target, size ceiling, and initial
 * aiStatus). Never duplicate this mapping elsewhere.
 */
export function getMediaTypeFromMime(mimetype: string): MediaType | null {
  if ((ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(mimetype)) {
    return 'image';
  }
  if ((ALLOWED_VIDEO_MIME_TYPES as readonly string[]).includes(mimetype)) {
    return 'video';
  }
  return null;
}

export function isAllowedMimeType(mimetype: string): boolean {
  return getMediaTypeFromMime(mimetype) !== null;
}

export function getMaxSizeForType(type: MediaType): number {
  return type === 'image' ? MAX_IMAGE_SIZE_BYTES : MAX_VIDEO_SIZE_BYTES;
}

/**
 * Shared by ProfileService (photo/cover) and PortfolioMediaService (project
 * media) so the type/size check exists in exactly one place. Throws a 400
 * ApiError — safe to call directly from a service without a try/catch.
 */
export function assertValidMediaFile(file: UploadedFileLike): MediaType {
  const type = getMediaTypeFromMime(file.mimetype);
  if (!type) {
    const allowed = [...ALLOWED_IMAGE_MIME_TYPES, ...ALLOWED_VIDEO_MIME_TYPES].join(', ');
    throw ApiError.badRequest(`Unsupported file type "${file.mimetype}". Allowed: ${allowed}`);
  }

  const maxSize = getMaxSizeForType(type);
  if (file.size > maxSize) {
    throw ApiError.badRequest(
      `File exceeds the maximum size of ${Math.round(maxSize / (1024 * 1024))}MB for ${type}s`,
    );
  }

  return type;
}

/** For endpoints that only ever accept images (profile photo/cover). */
export function assertValidImageFile(file: UploadedFileLike): void {
  const type = assertValidMediaFile(file);
  if (type !== 'image') {
    throw ApiError.badRequest('Only image files are allowed here (JPEG, PNG, or WEBP)');
  }
}

/** For job application resumes — a single-purpose check, kept separate from `assertValidMediaFile` since a resume isn't "media" (no image/video AI lifecycle). */
export function assertValidResumeFile(file: UploadedFileLike): void {
  if (!(ALLOWED_RESUME_MIME_TYPES as readonly string[]).includes(file.mimetype)) {
    throw ApiError.badRequest(`Unsupported file type "${file.mimetype}". Allowed: application/pdf`);
  }
  if (file.size > MAX_RESUME_SIZE_BYTES) {
    throw ApiError.badRequest(
      `Resume exceeds the maximum size of ${Math.round(MAX_RESUME_SIZE_BYTES / (1024 * 1024))}MB`,
    );
  }
}

/**
 * Task attachments accept image/video/document — broader than portfolio
 * media (images/video only) and resumes (PDF only). Returns the Cloudinary
 * resource type ('raw' for documents) the service should upload as.
 */
export function assertValidAttachmentFile(file: UploadedFileLike): AttachmentType {
  const mediaType = getMediaTypeFromMime(file.mimetype);
  const isDocument = (ALLOWED_DOCUMENT_MIME_TYPES as readonly string[]).includes(file.mimetype);

  if (!mediaType && !isDocument) {
    const allowed = [...ALLOWED_IMAGE_MIME_TYPES, ...ALLOWED_VIDEO_MIME_TYPES, ...ALLOWED_DOCUMENT_MIME_TYPES].join(
      ', ',
    );
    throw ApiError.badRequest(`Unsupported file type "${file.mimetype}". Allowed: ${allowed}`);
  }

  if (file.size > MAX_ATTACHMENT_SIZE_BYTES) {
    throw ApiError.badRequest(
      `Attachment exceeds the maximum size of ${Math.round(MAX_ATTACHMENT_SIZE_BYTES / (1024 * 1024))}MB`,
    );
  }

  return mediaType ?? 'raw';
}

/**
 * Reverses getMediaTypeFromMime for the one place that needs it: a manual
 * AI-analysis retry, which only has Cloudinary's stored `format` (e.g. "jpg")
 * to work with, not the original upload's mimetype.
 */
export function formatToImageMimeType(format: string | null): string {
  const normalized = format === 'jpg' ? 'jpeg' : (format ?? 'jpeg');
  return `image/${normalized}`;
}
