import multer, { type FileFilterCallback } from 'multer';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { ApiError } from '@utils/ApiError';
import {
  ALLOWED_DOCUMENT_MIME_TYPES,
  ALLOWED_IMAGE_MIME_TYPES,
  ALLOWED_RESUME_MIME_TYPES,
  ALLOWED_VIDEO_MIME_TYPES,
  MAX_ATTACHMENTS_PER_UPLOAD,
  MAX_ATTACHMENT_SIZE_BYTES,
  MAX_MEDIA_FILES_PER_UPLOAD,
  MAX_RESUME_SIZE_BYTES,
  MAX_VIDEO_SIZE_BYTES,
  isAllowedMimeType,
} from '@utils/media-validation';

function fileFilter(_req: Request, file: Express.Multer.File, callback: FileFilterCallback): void {
  if (!isAllowedMimeType(file.mimetype)) {
    const allowed = [...ALLOWED_IMAGE_MIME_TYPES, ...ALLOWED_VIDEO_MIME_TYPES].join(', ');
    callback(new Error(`Unsupported file type "${file.mimetype}". Allowed: ${allowed}`));
    return;
  }
  callback(null, true);
}

function resumeFileFilter(_req: Request, file: Express.Multer.File, callback: FileFilterCallback): void {
  if (!(ALLOWED_RESUME_MIME_TYPES as readonly string[]).includes(file.mimetype)) {
    callback(new Error(`Unsupported file type "${file.mimetype}". Allowed: application/pdf`));
    return;
  }
  callback(null, true);
}

const resumeUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_RESUME_SIZE_BYTES, files: 1 },
  fileFilter: resumeFileFilter,
});

const ALLOWED_ATTACHMENT_MIME_TYPES: readonly string[] = [
  ...ALLOWED_IMAGE_MIME_TYPES,
  ...ALLOWED_VIDEO_MIME_TYPES,
  ...ALLOWED_DOCUMENT_MIME_TYPES,
];

function attachmentFileFilter(_req: Request, file: Express.Multer.File, callback: FileFilterCallback): void {
  if (!ALLOWED_ATTACHMENT_MIME_TYPES.includes(file.mimetype)) {
    callback(new Error(`Unsupported file type "${file.mimetype}". Allowed: ${ALLOWED_ATTACHMENT_MIME_TYPES.join(', ')}`));
    return;
  }
  callback(null, true);
}

const attachmentUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_ATTACHMENT_SIZE_BYTES, files: MAX_ATTACHMENTS_PER_UPLOAD },
  fileFilter: attachmentFileFilter,
});

const baseUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    // Outer bound only — the tighter image-specific ceiling is enforced in
    // the service layer (see utils/media-validation.ts) since multer can't
    // apply a different fileSize limit per mimetype within one config.
    fileSize: MAX_VIDEO_SIZE_BYTES,
    files: MAX_MEDIA_FILES_PER_UPLOAD,
  },
  fileFilter,
});

/**
 * Wraps a multer middleware so its errors (unsupported type, file too large,
 * too many files) surface as a normal 400 ApiError through the centralized
 * error handler, instead of multer's own error shape reaching the client.
 */
function wrap(middleware: RequestHandler): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    middleware(req, res, (err: unknown) => {
      if (err) {
        const message = err instanceof Error ? err.message : 'File upload failed';
        next(ApiError.badRequest(message));
        return;
      }
      next();
    });
  };
}

/** Single image field named "file" — profile photo/cover uploads. */
export const uploadSingleImage = wrap(baseUpload.single('file'));

/** Multiple image/video files field named "files" — portfolio media upload. */
export const uploadPortfolioMedia = wrap(baseUpload.array('files', MAX_MEDIA_FILES_PER_UPLOAD));

/** Single image/video field named "file" — portfolio media replace. */
export const uploadSingleMedia = wrap(baseUpload.single('file'));

/** Single PDF field named "resume" — job application resume upload (Sprint 10). */
export const uploadResume = wrap(resumeUpload.single('resume'));

/** Multiple image/video/document files field named "files" — task attachment upload (Sprint 11). */
export const uploadTaskAttachments = wrap(attachmentUpload.array('files', MAX_ATTACHMENTS_PER_UPLOAD));

/** Multiple image/video/document files field named "files" — message attachment upload (Sprint 12). */
export const uploadMessageAttachments = wrap(attachmentUpload.array('files', MAX_ATTACHMENTS_PER_UPLOAD));

/** Collaboration create/update — an optional single "moodBoard" image plus up to 10 "referenceImages". */
export const uploadCollaborationMedia = wrap(
  baseUpload.fields([
    { name: 'moodBoard', maxCount: 1 },
    { name: 'referenceImages', maxCount: MAX_MEDIA_FILES_PER_UPLOAD },
  ]),
);
